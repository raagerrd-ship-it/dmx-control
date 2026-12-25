/* Linux-anropen i main.c på Windows: samma semantik (EINTR, EAGAIN vid SO_RCVTIMEO), sockeln = TCP på localhost, UART = logg på stdout */
#pragma once
#define WIN32_LEAN_AND_MEAN
#include <winsock2.h>
#include <windows.h>
#include <stdint.h>
#include <stdio.h>
#include <stdlib.h>
#include <string.h>
#include <errno.h>
#include <time.h>
#define _Atomic volatile
#define memory_order_acquire 0
#define memory_order_release 0
#define atomic_load(p) (MemoryBarrier(), *(p))
#define atomic_load_explicit(p,o) (MemoryBarrier(), *(p))
#define atomic_store(p,v) (*(p) = (v), MemoryBarrier())
#define atomic_fetch_add_explicit(p,v,o) InterlockedExchangeAdd((volatile LONG*)(p),(v))
#define atomic_thread_fence(o) MemoryBarrier()
typedef volatile LONG sig_atomic_t_; typedef long ssize_t; typedef int sigset_t_;
#define sig_atomic_t long
#define CLOCK_MONOTONIC 1
static double now_ms(void){ LARGE_INTEGER c,f; QueryPerformanceCounter(&c); QueryPerformanceFrequency(&f); return c.QuadPart*1000.0/f.QuadPart; }
static int clock_gettime(int k, struct timespec*t){ double m=now_ms(); t->tv_sec=(time_t)(m/1000); t->tv_nsec=(long)((m-t->tv_sec*1000.0)*1e6); return 0; }
static int clock_nanosleep(int k,int fl,const struct timespec*t,void*r){ return 0; }
typedef CRITICAL_SECTION* pthread_mutex_t; typedef CONDITION_VARIABLE pthread_cond_t; typedef HANDLE pthread_t; typedef int pthread_condattr_t;
static CRITICAL_SECTION g_cs; 
#define PTHREAD_MUTEX_INITIALIZER 0
#define PTHREAD_COND_INITIALIZER {0}
#define pthread_mutex_lock(m) EnterCriticalSection(&g_cs)
#define pthread_mutex_unlock(m) LeaveCriticalSection(&g_cs)
#define pthread_cond_signal(c) WakeConditionVariable(c)
#define pthread_condattr_init(a) 0
#define pthread_condattr_setclock(a,c) 0
#define pthread_condattr_destroy(a) 0
#define pthread_cond_init(c,a) InitializeConditionVariable(c)
static int pthread_cond_timedwait(pthread_cond_t*c,pthread_mutex_t*m,struct timespec*t){ double d=t->tv_sec*1000.0+t->tv_nsec/1e6-now_ms(); return SleepConditionVariableCS(c,&g_cs,d>0?(DWORD)(d+0.5):0)?0:ETIMEDOUT; }
struct sched_param{int sched_priority;};
#define SCHED_FIFO 1
#define pthread_self() 0
#define pthread_setschedparam(a,b,c) 0
#define pthread_join(t,r) WaitForSingleObject(t,INFINITE)
static int pthread_create(pthread_t*t,void*a,void*(*f)(void*),void*x){ *t=CreateThread(0,0,(LPTHREAD_START_ROUTINE)f,x,0,0); return *t?0:1; }
#define mlockall(f) 0
#define MCL_CURRENT 1
#define MCL_FUTURE 2
#define SIGINT 2
#define SIGPIPE 13
#define SIGTERM 15
#define SIG_IGN 0
struct sigaction{ void(*sa_handler)(int); int sa_mask; int sa_flags; };
#define sigemptyset(m) 0
static void(*g_term)(int); static volatile LONG g_pend;
static DWORD WINAPI stdin_t(void*x){ if(getchar()=='T'){ printf("%.0f TERM\n",now_ms()); fflush(stdout); g_term(15); InterlockedExchange(&g_pend,1);} return 0; }
static int sigaction(int s,struct sigaction*a,void*o){ if(s==SIGTERM){ WSADATA w; WSAStartup(0x202,&w); InitializeCriticalSection(&g_cs); g_term=a->sa_handler; CreateThread(0,0,stdin_t,0,0,0);} return 0; }
struct sockaddr_un{ int sun_family; char sun_path[108]; };
#define AF_UNIX 1
#define SOCK_CLOEXEC 0
struct timeval_{int x;};
static long g_to_ms; 
static int x_setsockopt(int fd,int l,int o,const void*v,int n){ const struct timeval*t=v; g_to_ms=t->tv_sec*1000+t->tv_usec/1000; return 0; }
static int x_socket(int a,int b,int c){ return (int)socket(AF_INET,SOCK_STREAM,0); }
static int x_bind(int s,void*a,int n){ struct sockaddr_in i={0}; i.sin_family=AF_INET; i.sin_port=htons((u_short)atoi(getenv("PORT"))); i.sin_addr.s_addr=htonl(INADDR_LOOPBACK); return bind(s,(struct sockaddr*)&i,sizeof i); }
/* 1 = data, 0 = tid ute, -1 = signal */
static int vanta(int s,long ms){ double t0=now_ms(); for(;;){ fd_set r; struct timeval t={0,10000}; if(InterlockedExchange(&g_pend,0)) return -1; FD_ZERO(&r); FD_SET((SOCKET)s,&r); if(select(0,&r,0,0,&t)>0) return 1; if(ms&&now_ms()-t0>=ms) return 0; } }
static int x_accept(int s,void*a,void*b){ if(vanta(s,0)<0){errno=EINTR;return -1;} g_to_ms=0; return (int)accept(s,0,0); }
static ssize_t x_read(int s,void*b,size_t n){ int v=vanta(s,g_to_ms); if(v<0){errno=EINTR;return -1;} if(!v){errno=EAGAIN;return -1;} return recv(s,b,(int)n,0); }
/* UART: en rad per ändring: kanaler i ramen, rökkanalen (64), lampan (1) och hur många kanaler som inte är noll */
static int g_f=-1,g_l=-1,g_n=-1,g_t=-1;
static ssize_t x_write(int fd,const uint8_t*b,size_t n){ int f=n>64?b[64]:-1,l=b[1],t=0; size_t i; for(i=1;i<n;i++) t+=b[i]!=0; if(f!=g_f||l!=g_l||(int)n!=g_n||t!=g_t){ g_f=f;g_l=l;g_n=(int)n;g_t=t; printf("%.0f slots=%d rok=%d lampa=%d tanda=%d\n",now_ms(),(int)n-1,f,l,t); fflush(stdout);} Sleep((DWORD)(n*44/1000)); return (ssize_t)n; }
static int x_open(const char*p,int f){ return 99999; }
static int x_close(int f){ if(f!=99999) closesocket(f); return 0; }
#define setsockopt x_setsockopt
#define socket x_socket
#define bind(s,a,n) x_bind(s,a,n)
#define accept x_accept
#define read x_read
#define write x_write
#define open x_open
#define close x_close
#define unlink(p) 0
#define chmod(p,m) 0
#define O_RDWR 0
#define O_NOCTTY 0
#define O_CLOEXEC 0
struct termios2{ int c_cflag,c_iflag,c_oflag,c_lflag,c_ispeed,c_ospeed; };
enum{CBAUD=1,CSIZE=2,PARENB=4,CRTSCTS=8,BOTHER=16,CS8=32,CSTOPB=64,CLOCAL=128,CREAD=256,TCGETS2=0,TCSETS2=0,TIOCSBRK=0,TIOCCBRK=0,TCSBRK=0,TIOCSERGETLSR=0,TIOCSER_TEMT=0,TIMER_ABSTIME=1};
#define ioctl(a,b,c) ((void)(c),0)
