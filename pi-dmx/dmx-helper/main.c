/*
 * dmx-helper — DMX-512 output sidecar for Raspberry Pi Zero 2 W.
 *
 * Owns the PL011 UART (/dev/ttyAMA0) and the microsecond timing required
 * to generate DMX break + MAB. Receives 512-byte universe frames from
 * the Node engine over a Unix DGRAM socket at /run/dmx.sock.
 *
 * Two threads:
 *   - main:   Unix socket receive, updates shared universe buffer.
 *   - tx:     SCHED_FIFO, sends each new frame, at most 200 per second, else repeats at 125 Hz.
 *
 * Design notes:
 *   - Break generated via ioctl(TIOCSBRK) + clock_nanosleep + TIOCCBRK,
 *     the same technique as OLA's UartDmxThread.
 *   - Baud rate 250000 8N2 set via termios2 + BOTHER (250k is not a
 *     standard termios speed).
 *   - MAX485 DE/RE tied HIGH in hardware; no GPIO toggling here.
 *   - Trigger-driven: main thread signals the tx thread via a condvar
 *     when a new frame arrives, so we push it out immediately after the
 *     current frame finishes, at least 5 ms after the previous one started.
 *   - Refresh continues autonomously even if Node stops sending (DMX
 *     spec requires continuous refresh to keep fixtures responsive).
 *   - An engine that is gone (socket closed) or silent for ENGINE_SILENT_MS
 *     means blackout: zeros on all 512 slots. Otherwise the last frame, fog
 *     channel included, would be repeated forever. Zeros are also sent at
 *     start and before exit.
 */

#define _GNU_SOURCE
#include <errno.h>
#include <fcntl.h>
#include <pthread.h>
#include <sched.h>
#include <signal.h>
#include <stdatomic.h>
#include <stdint.h>
#include <stdio.h>
#include <stdlib.h>
#include <string.h>
#include <sys/ioctl.h>
#include <sys/mman.h>
#include <sys/socket.h>
#include <sys/stat.h>
#include <sys/time.h>
#include <sys/un.h>
/* <termios.h> krockar med <asm/termbits.h> pa nyare headers; tcdrain ersatt med ioctl(TCSBRK,1) */
#include <time.h>
#include <unistd.h>

/* termios2 lives in asm-generic, not the libc <termios.h> */
#include <asm/termbits.h>

#define UART_DEV        "/dev/ttyAMA0"
#define SOCK_PATH       "/run/dmx.sock"
#define DMX_MAX_SLOTS   512
#define DMX_MIN_SLOTS   24        /* spec-recommended minimum */
#define BREAK_US        100
#define MAB_US          12
#define MBB_US          50        /* mark-between-breaks (post-frame idle) */
#define REFRESH_HZ_CAP  200       /* safe upper bound for typical fixtures: at least 5 ms from break to break */
#define REPEAT_US       8000      /* no new frame: the last one is repeated 8 ms after its break (125 Hz) */
#define DRAIN_POLLS     40        /* 2 ms late, then tcdrain */
#define BYTE_US         44        /* 1 start + 8 data + 2 stop @ 250k */
/* The engine sends at least every 20 ms, also without audio (index.ts fallback).
 * Longest measured event-loop stall on the box: 215 ms. */
#define ENGINE_SILENT_MS 1000

static volatile sig_atomic_t g_running = 1;

/* Shared universe. Two buffers + atomic slot-count + atomic active index. */
static uint8_t  g_universe[2][DMX_MAX_SLOTS];
static _Atomic int g_slots[2] = { DMX_MAX_SLOTS, DMX_MAX_SLOTS };   /* zeros on every channel until the engine sends */
static _Atomic int g_active_idx = 0;
/* Seqlock: skyddar mot en TORN READ när skrivaren hinner flippa TVÅ gånger under
 * tx-trådens memcpy (då landar den andra skrivningen i just den buffert läsaren
 * kopierar). Udda = skrivning pågår; läsaren gör om kopian om seq ändrats. */
static _Atomic unsigned g_seq = 0;

/* Trigger from main thread → tx thread when new frame arrives */
static pthread_mutex_t g_trigger_mtx = PTHREAD_MUTEX_INITIALIZER;
static pthread_cond_t  g_trigger_cv  = PTHREAD_COND_INITIALIZER;
static _Atomic int     g_trigger_pending = 0;

static void on_signal(int sig) { (void)sig; g_running = 0; }

/* ── UART setup ───────────────────────────────────────────────────────── */

static int uart_open(const char *dev) {
    int fd = open(dev, O_RDWR | O_NOCTTY | O_CLOEXEC);
    if (fd < 0) { perror("open uart"); return -1; }

    struct termios2 t;
    if (ioctl(fd, TCGETS2, &t) < 0) { perror("TCGETS2"); close(fd); return -1; }

    /* raw, 8N2 */
    t.c_cflag &= ~(CBAUD | CSIZE | PARENB | CRTSCTS);
    t.c_cflag |= BOTHER | CS8 | CSTOPB | CLOCAL | CREAD;
    t.c_iflag = 0;
    t.c_oflag = 0;
    t.c_lflag = 0;
    t.c_ispeed = 250000;
    t.c_ospeed = 250000;

    if (ioctl(fd, TCSETS2, &t) < 0) { perror("TCSETS2"); close(fd); return -1; }
    return fd;
}

/* ── Timing helpers ───────────────────────────────────────────────────── */

static void sleep_ns(long ns) {
    struct timespec ts = { .tv_sec = 0, .tv_nsec = ns };
    clock_nanosleep(CLOCK_MONOTONIC, 0, &ts, NULL);
}

static void ts_add_ns(struct timespec *t, long ns) {
    t->tv_nsec += ns;
    while (t->tv_nsec >= 1000000000L) { t->tv_nsec -= 1000000000L; t->tv_sec++; }
}

/* ── DMX TX thread ────────────────────────────────────────────────────── */

static int set_rt_priority(int prio) {
    struct sched_param p = { .sched_priority = prio };
    /* pthread-funktioner returnerar felkoden, de sätter INTE errno. */
    int rc = pthread_setschedparam(pthread_self(), SCHED_FIFO, &p);
    if (rc != 0) {
        fprintf(stderr, "warn: SCHED_FIFO failed (%s) — running at normal prio\n",
                strerror(rc));
        return -1;
    }
    return 0;
}

/* Wait until the last stop bit has left the UART. tcdrain does the same but looks once per kernel tick (4 ms):
 * a 3 ms frame took 8 ms (measured 2026-12-25). Sleep through the bytes, then ask the UART every 50 us. A break
 * before the UART is empty would cut the frame, so the time alone is never trusted. */
static void drain(int fd, const struct timespec *start, int frame_bytes) {
    struct timespec t = *start;
    ts_add_ns(&t, frame_bytes * BYTE_US * 1000L);
    clock_nanosleep(CLOCK_MONOTONIC, TIMER_ABSTIME, &t, NULL);
    for (int i = 0; i < DRAIN_POLLS; i++) {
        int lsr = 0;
        if (ioctl(fd, TIOCSERGETLSR, &lsr) < 0) break;
        if (lsr & TIOCSER_TEMT) return;
        sleep_ns(50 * 1000L);
    }
    ioctl(fd, TCSBRK, 1);  /* == tcdrain(fd): UART late or not answering */
}

/* One DMX frame: break + MAB + data + drain. */
static void send_frame(int fd, const uint8_t *frame, int frame_bytes) {
    ioctl(fd, TIOCSBRK, 0);
    sleep_ns(BREAK_US * 1000L);
    ioctl(fd, TIOCCBRK, 0);
    sleep_ns(MAB_US * 1000L);
    /* Loopa write:en — en kort/EINTR-write skulle annars skicka en trunkerad
     * DMX-ram; skriv tills alla bytes gått ut. */
    ssize_t off = 0;
    struct timespec start;
    clock_gettime(CLOCK_MONOTONIC, &start);
    while (off < frame_bytes) {
        ssize_t w = write(fd, frame + off, (size_t)(frame_bytes - off));
        if (w < 0) { if (errno == EINTR) continue; perror("write"); break; }
        off += w;
    }
    drain(fd, &start, frame_bytes);
}

static void *tx_thread(void *arg) {
    int fd = *(int *)arg;
    set_rt_priority(50);

    /* Max buffer size: start code + all 512 slots */
    uint8_t frame[1 + DMX_MAX_SLOTS];
    frame[0] = 0x00;  /* DMX null start code */

    const long min_period_ns = 1000000000L / REFRESH_HZ_CAP;
    struct timespec earliest, repeat;

    while (g_running) {
        /* Snapshot current universe + slot count via seqlock: gör om kopian om
         * skrivaren rörde bufferten under memcpy (odd seq eller ändrad seq). */
        int slots;
        unsigned s1, s2;
        do {
            s1 = atomic_load_explicit(&g_seq, memory_order_acquire);
            int idx = atomic_load(&g_active_idx);
            slots = atomic_load(&g_slots[idx]);
            if (slots < DMX_MIN_SLOTS) slots = DMX_MIN_SLOTS;
            if (slots > DMX_MAX_SLOTS) slots = DMX_MAX_SLOTS;
            memcpy(frame + 1, g_universe[idx], slots);
            atomic_thread_fence(memory_order_acquire);   /* the copy is done before seq is read again */
            s2 = atomic_load_explicit(&g_seq, memory_order_acquire);
            if (!(s1 & 1u) && s1 == s2) break;
            /* The writer runs at normal priority on this same core. Spinning here (SCHED_FIFO) keeps it from ever finishing:
             * measured 2026-12-25, 6 stops of 950 ms in 7 minutes, until the kernel's real-time limit let it in. */
            sleep_ns(20 * 1000L);
        } while (g_running);

        int frame_bytes = 1 + slots;
        clock_gettime(CLOCK_MONOTONIC, &earliest);
        repeat = earliest;
        ts_add_ns(&earliest, min_period_ns);
        ts_add_ns(&repeat, REPEAT_US * 1000L);
        send_frame(fd, frame, frame_bytes);
        sleep_ns(MBB_US * 1000L);

        /* A new frame goes out at once, but never sooner than min_period_ns after the last break. A frame that came
         * while the wire was busy waits here, and the newest one is copied above. 512 slots: ~22.7 ms, ~44 Hz. */
        clock_nanosleep(CLOCK_MONOTONIC, TIMER_ABSTIME, &earliest, NULL);

        pthread_mutex_lock(&g_trigger_mtx);
        while (g_running && !g_trigger_pending) {
            if (pthread_cond_timedwait(&g_trigger_cv, &g_trigger_mtx, &repeat)
                == ETIMEDOUT) break;
        }
        g_trigger_pending = 0;
        pthread_mutex_unlock(&g_trigger_mtx);
    }

    /* Last frames before exit: zeros, for fixtures that hold the last value. */
    memset(frame, 0, sizeof frame);
    for (int i = 0; i < 3; i++) send_frame(fd, frame, sizeof frame);
    return NULL;
}

/* ── Unix socket receive ──────────────────────────────────────────────── */

static int sock_open(const char *path) {
    int s = socket(AF_UNIX, SOCK_STREAM | SOCK_CLOEXEC, 0);
    if (s < 0) { perror("socket"); return -1; }

    unlink(path);
    struct sockaddr_un a = { .sun_family = AF_UNIX };
    strncpy(a.sun_path, path, sizeof(a.sun_path) - 1);
    if (bind(s, (struct sockaddr *)&a, sizeof(a)) < 0) {
        perror("bind"); close(s); return -1;
    }
    if (listen(s, 1) < 0) {
        perror("listen"); close(s); return -1;
    }
    chmod(path, 0666);
    return s;
}

static void handle_frame(const uint8_t *buf, int slots) {
    if (slots < DMX_MIN_SLOTS || slots > DMX_MAX_SLOTS) {
        fprintf(stderr, "bad slot count: %d (expected %d..%d)\n",
                slots, DMX_MIN_SLOTS, DMX_MAX_SLOTS);
        return;
    }
    /* Swap-in via double-buffer: write to the inactive slot, then flip.
     * Ramma in med seqlock (udda under skrivning) så en samtidig tx-läsare
     * gör om sin kopia om vi hann röra bufferten den läste. */
    atomic_fetch_add_explicit(&g_seq, 1u, memory_order_release);   /* → udda */
    atomic_thread_fence(memory_order_release);   /* odd is visible before the buffer changes */
    int inactive = atomic_load(&g_active_idx) ^ 1;
    memcpy(g_universe[inactive], buf, slots);
    atomic_store(&g_slots[inactive], slots);
    atomic_store(&g_active_idx, inactive);
    atomic_fetch_add_explicit(&g_seq, 1u, memory_order_release);   /* → jämn (klar) */

    pthread_mutex_lock(&g_trigger_mtx);
    g_trigger_pending = 1;
    pthread_cond_signal(&g_trigger_cv);
    pthread_mutex_unlock(&g_trigger_mtx);
}

/* Everything off, fog included. */
static void blackout(void) {
    static const uint8_t zeros[DMX_MAX_SLOTS];
    handle_frame(zeros, DMX_MAX_SLOTS);
}

/* Read exactly `n` bytes from `fd`, return 0 on success, -1 on EOF/err/stop.
 * Silence (SO_RCVTIMEO) blacks out once but keeps the position in the frame,
 * so an engine that comes back continues in sync. */
static int read_exact(int fd, uint8_t *buf, size_t n, int *silent) {
    size_t got = 0;
    while (got < n) {
        ssize_t r = read(fd, buf + got, n - got);
        if (r < 0 && (errno == EAGAIN || errno == EWOULDBLOCK) && g_running) {
            if (!*silent) {
                *silent = 1;
                blackout();
                fprintf(stderr, "dmx-helper: engine silent for %d ms, blackout\n", ENGINE_SILENT_MS);
            }
            continue;
        }
        if (r <= 0) return -1;
        got += (size_t)r;
    }
    return 0;
}

/* ── main ─────────────────────────────────────────────────────────────── */

int main(void) {
    /* sigaction UTAN SA_RESTART (glibc:s signal() sätter SA_RESTART → blockande
     * accept()/read() startar om i stället för att returnera EINTR, så SIGTERM
     * aldrig når nedstängningen → systemd tvingas till SIGKILL vid varje deploy). */
    struct sigaction sa;
    memset(&sa, 0, sizeof sa);
    sa.sa_handler = on_signal;
    sigemptyset(&sa.sa_mask);
    sa.sa_flags = 0;
    sigaction(SIGINT,  &sa, NULL);
    sigaction(SIGTERM, &sa, NULL);
    struct sigaction sp;
    memset(&sp, 0, sizeof sp);
    sp.sa_handler = SIG_IGN;
    sigemptyset(&sp.sa_mask);
    sigaction(SIGPIPE, &sp, NULL);

    /* Condvar MÅSTE använda CLOCK_MONOTONIC — deadline till cond_timedwait seedas
     * med clock_gettime(CLOCK_MONOTONIC). Default (CLOCK_REALTIME) gjorde att
     * deadline alltid låg i det förflutna → timedwait returnerade direkt varje
     * varv → hela pacingen urkopplad, tx fri-rullade och pinnade CPU-kärnan. */
    pthread_condattr_t cattr;
    pthread_condattr_init(&cattr);
    pthread_condattr_setclock(&cattr, CLOCK_MONOTONIC);
    pthread_cond_init(&g_trigger_cv, &cattr);
    pthread_condattr_destroy(&cattr);

    mlockall(MCL_CURRENT | MCL_FUTURE);

    int uart = uart_open(UART_DEV);
    if (uart < 0) return 1;

    int sock = sock_open(SOCK_PATH);
    if (sock < 0) { close(uart); return 1; }

    pthread_t tx;
    if (pthread_create(&tx, NULL, tx_thread, &uart) != 0) {
        perror("pthread_create"); close(uart); close(sock); return 1;
    }

    fprintf(stderr, "dmx-helper: listening on %s, output on %s @ 250k 8N2, "
                    "variable-length frames, cap %d Hz\n",
            SOCK_PATH, UART_DEV, REFRESH_HZ_CAP);

    /* Accept one client at a time (the Node engine). Wire protocol per frame:
     *   [2 bytes LE: slot count N]  [N bytes: DMX slots 1..N]
     * where DMX_MIN_SLOTS <= N <= DMX_MAX_SLOTS. */
    uint8_t hdr[2];
    uint8_t payload[DMX_MAX_SLOTS];
    while (g_running) {
        int client = accept(sock, NULL, NULL);
        if (client < 0) {
            if (errno == EINTR) continue;
            perror("accept"); break;
        }
        fprintf(stderr, "dmx-helper: engine connected\n");
        struct timeval tv = { .tv_sec = ENGINE_SILENT_MS / 1000,
                              .tv_usec = (ENGINE_SILENT_MS % 1000) * 1000 };
        if (setsockopt(client, SOL_SOCKET, SO_RCVTIMEO, &tv, sizeof tv) < 0) perror("SO_RCVTIMEO");
        int silent = 0;

        while (g_running) {
            if (read_exact(client, hdr, 2, &silent) < 0) break;
            int slots = hdr[0] | (hdr[1] << 8);
            if (slots < DMX_MIN_SLOTS || slots > DMX_MAX_SLOTS) {
                fprintf(stderr, "protocol error: slots=%d, disconnecting\n", slots);
                break;
            }
            if (read_exact(client, payload, (size_t)slots, &silent) < 0) break;
            handle_frame(payload, slots);
            silent = 0;
        }
        close(client);
        blackout();
        fprintf(stderr, "dmx-helper: engine disconnected, blackout\n");
    }
    g_running = 0;   /* also when accept failed: otherwise the tx thread never exits */

    /* Wake tx thread so it can exit */
    pthread_mutex_lock(&g_trigger_mtx);
    pthread_cond_signal(&g_trigger_cv);
    pthread_mutex_unlock(&g_trigger_mtx);
    pthread_join(tx, NULL);

    close(sock);
    close(uart);
    unlink(SOCK_PATH);
    return 0;
}
