"""Körs på boxen som root bredvid motorn (kärna 0, låg prioritet) medan mätbygget mäter. Bara läsning.
  python3 sampla.py <sekunder> <ut.jsonl> <spår.txt>
Tio gånger i sekunden: ljudkortets läge (/proc/asound), väntan på kärna (schedstat), kärnornas last och wifi.
Under hela tiden: dmx-hjälparens systemanrop (ftrace, egen instans) visar när ramen går ut på UART:en. Hjälparen ändras inte."""
import glob, json, os, random, subprocess, sys, time
SEK, UT, SPAR = float(sys.argv[1]), sys.argv[2], sys.argv[3]
os.nice(10)
try: os.sched_setaffinity(0, {0})
except OSError: pass
ms = lambda: time.monotonic_ns() / 1e6
def las(p):
    try:
        with open(p) as f: return f.read()
    except OSError: return ''
def pid(namn):
    r = subprocess.run(['pgrep', '-x', namn], capture_output=True, text=True).stdout.split(); return int(r[0]) if r else 0
motor = int(subprocess.run(['systemctl', 'show', '-p', 'MainPID', '--value', 'audio-dmx-engine'], capture_output=True, text=True).stdout or 0)
hj = pid('dmx-helper')
TR = '/sys/kernel/tracing'; I = TR + '/instances/latens'
def skriv(p, v):
    with open(I + '/' + p, 'w') as f: f.write(str(v))
def spar_pa():
    if not hj or not os.path.isdir(TR + '/events/syscalls'): return False
    try:
        os.mkdir(I); skriv('trace_clock', 'mono'); skriv('per_cpu/cpu3/buffer_size_kb', 8192)
        tr = [int(t) for t in os.listdir(f'/proc/{hj}/task')]
        sand = next(t for t in tr if t != hj)       # bara ramens break (0x5427) och hela lästa ramar: ryms i minnet för hela mätningen
        for e, vad in (('sys_enter_ioctl', f'common_pid == {sand} && cmd == 0x5427'), ('sys_exit_read', f'common_pid == {hj} && ret >= 24')):
            skriv(f'events/syscalls/{e}/filter', vad); skriv(f'events/syscalls/{e}/enable', 1)
        return True
    except OSError as x: print('ftrace gick inte:', x); return False
def spar_av(spara):
    if not os.path.isdir(I): return
    try:
        skriv('tracing_on', 0)
        for e in ('sys_enter_ioctl', 'sys_exit_read'): skriv(f'events/syscalls/{e}/enable', 0)
        if spara:
            with open(I + '/trace') as f, open(SPAR, 'w') as g:
                for rad in f:
                    if not rad.startswith('#'): g.write(rad)
    finally: os.rmdir(I)
def lage(first=False):
    for p in glob.glob('/proc/asound/card*/pcm*c/sub0/status'):
        t0 = ms(); s = las(p); t1 = ms()
        if 'RUNNING' in s:
            d = dict(l.split(':', 1) for l in s.splitlines() if ':' in l); d = {k.strip(): v.strip() for k, v in d.items()}
            return [t0, t1, int(d['hw_ptr']), int(d['appl_ptr']), d['trigger_time'], int(d['owner_pid'])]
start = time.monotonic(); spar = spar_klar = False; ut = open(UT, 'w')
if os.path.isdir(I): spar_av(False)      # rest från en avbruten mätning
try:
    while (nu := time.monotonic() - start) < SEK:
        a = lage(); are = a[5] if a else 0
        v = {}
        for namn, p in (('motor', motor), ('arecord', are), ('hjalpare', hj)):
            x = 0
            for t in glob.glob(f'/proc/{p}/task/{p if namn == "motor" else "*"}/schedstat') if p else []:
                q = las(t).split(); x += int(q[1]) / 1e6 if len(q) > 1 else 0
            v[namn] = round(x, 3)
        cpu = [[int(x) for x in r.split()[1:8]] for r in las('/proc/stat').splitlines()[1:5]]
        wifi = [int(r.split()[1]) + int(r.split()[9]) for r in las('/proc/net/dev').splitlines() if 'wlan' in r]
        ut.write(json.dumps({'t': ms(), 'ljud': a, 'vantat': v, 'cpu': cpu, 'wifi': wifi}) + '\n')
        if not spar and nu > 5: spar = True; spar_klar = not spar_pa(); t_spar = nu
        if spar and not spar_klar and nu > SEK - 5: spar_klar = True; skriv('tracing_on', 0)
        time.sleep(0.08 + random.random() * 0.04)      # slumpad takt: ljudperioden får inte synka med mätningen
finally: ut.close(); spar_av(True)
print('sampla klar')
