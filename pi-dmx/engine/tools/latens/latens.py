"""LATENSMÄTNINGEN I LADAN: hur lång tid tar ljudet från line in tills DMX går ut, vilken del tar tiden och vad köar.
  python tools/latens/latens.py kolla      läser boxen, ändrar inget
  python tools/latens/latens.py kor        lägger in mätraderna i det bygge som ligger på boxen, mäter 4 + 4 min musik och sparar råljudet och ramarna, går tillbaka, skriver tabell och bild
  python tools/latens/latens.py tillbaka   om något avbröts: exakt de filer som låg där
  python tools/latens/latens.py hamta      hämtar och räknar om det som ligger i boxens /tmp
Två omstarter av motorn (svart några sekunder). dmx-hjälparen rörs inte. Resultatet hamnar i .arena/latens/<tid>/ under motorns mapp."""
import os, subprocess, sys, time
import paramiko
HAR = os.path.dirname(os.path.abspath(__file__)); E = os.path.normpath(os.path.join(HAR, '..', '..')); DIST = '/opt/audio-dmx-engine/dist'; FILER = ('audio.js', 'dmx.js', 'index.js')
cmd = sys.argv[1] if len(sys.argv) > 1 else ''
if cmd not in ('kolla', 'kor', 'tillbaka', 'hamta'): sys.exit(__doc__)
sys.argv = sys.argv[:1]; sys.path.insert(0, os.path.dirname(HAR)); import ladan
try: sys.stdout.reconfigure(encoding='utf-8', line_buffering=True)
except AttributeError: pass
if not ladan.KEY: sys.exit('nyckeln id_pidmx saknas')
host = next((h for h in ladan.HOSTS if ladan.reachable(h, None) is not None), None) or sys.exit('boxen svarar inte')
def anslut():
    c = paramiko.SSHClient(); c.set_missing_host_key_policy(paramiko.AutoAddPolicy()); c.connect(host, username='pi', key_filename=ladan.KEY, timeout=15, look_for_keys=False, allow_agent=False); return c
def run(k, tid=60):
    for forsok in range(3):       # hotspoten kan tappa: ny anslutning per kommando
        try: c = anslut(); break
        except Exception as x:
            if forsok == 2: raise
            print('  ny anslutning:', x); time.sleep(5)
    try: _, o, _ = c.exec_command(k + ' 2>&1', timeout=tid); ut = o.read().decode('utf-8', 'replace'); return o.channel.recv_exit_status(), ut.strip()
    finally: c.close()
def lagg(par):
    c = anslut(); sf = c.open_sftp()
    for lokal, fjarr in par:
        with sf.open(fjarr, 'wb') as f: f.write(open(lokal, 'rb').read() if lokal.endswith('.js') and 'latens.js' not in lokal else open(lokal, 'rb').read().replace(b'\r\n', b'\n'))
    c.close()
def hamta(par):
    c = anslut(); sf = c.open_sftp()
    for fjarr, lokal in par:
        try: sf.get(fjarr, lokal)
        except OSError as x: print('  saknas:', fjarr, x); os.path.exists(lokal) and os.path.getsize(lokal) == 0 and os.remove(lokal)
    c.close()
def box(vad): return run(f'sudo -n sh /tmp/latens-box.sh {vad}')
def lage():
    for k in ('systemctl is-active audio-dmx-engine dmx-helper', 'systemctl show audio-dmx-engine -p NRestarts,ActiveEnterTimestamp', 'free -m | sed -n 2p', 'df -m /tmp | tail -1', 'curl -s localhost/api/debug/verbose',
              'cat /proc/asound/card*/pcm*c/sub0/status', 'grep -hE "^CONFIG_(HZ|FTRACE_SYSCALLS|SCHED_INFO)=" /boot/config-$(uname -r)', 'which python3', 'sudo -n sh /tmp/latens-box.sh lage'): print('$', k); print('  ' + run(k)[1].replace('\n', '\n  '))
def tillbaka():
    for _ in range(4):
        try: rc, ut = box('ut')
        except Exception as x: rc, ut = 1, str(x)
        print(ut)
        if rc == 0: return True
        time.sleep(10)
    print('GICK INTE TILLBAKA. Kör: python tools/latens/latens.py tillbaka'); return False
def rakna(ut):
    hamta([('/tmp/latens.bin', os.path.join(ut, 'latens.bin')), ('/tmp/latens-sampla.jsonl', os.path.join(ut, 'sampla.jsonl')), ('/tmp/latens-spar.txt', os.path.join(ut, 'spar.txt')), ('/tmp/latens.bin.ljud', os.path.join(ut, 'latens.bin.ljud')), ('/tmp/latens.bin.ramar', os.path.join(ut, 'latens.bin.ramar'))])
    subprocess.run([sys.executable, os.path.join(HAR, 'analys.py'), ut]); print('resultatet:', ut)
print('boxen:', host); lagg([(os.path.join(HAR, 'box.sh'), '/tmp/latens-box.sh')]); UT = os.path.join(E, '.arena', 'latens', time.strftime('%Y%m%d-%H%M'))
if cmd == 'kolla': lage()
elif cmd == 'tillbaka': ok = tillbaka(); time.sleep(4); lage(); sys.exit(0 if ok else 1)
elif cmd == 'hamta': os.makedirs(UT, exist_ok=True); rakna(UT)
else:
    if 'INNE' in box('lage')[1]: sys.exit('mätraderna ligger redan inne: kör tillbaka först')
    fore, ny = os.path.join(UT, 'fore'), os.path.join(UT, 'ny'); os.makedirs(fore)
    hamta([(f'{DIST}/{f}', os.path.join(fore, f)) for f in FILER])
    if subprocess.run(['node', os.path.join(HAR, 'lappa.mjs'), fore, ny]).returncode: sys.exit('lappningen gick inte, boxen är orörd')
    if any(subprocess.run(['node', '--check', os.path.join(ny, f)]).returncode for f in FILER + ('latens.js',)): sys.exit('fel i de lappade filerna, boxen är orörd')
    run('rm -rf /tmp/latens-ny; mkdir -p /tmp/latens-ny; sudo -n rm -f /tmp/latens.bin /tmp/latens.bin.ljud /tmp/latens.bin.ramar /tmp/latens-sampla.jsonl /tmp/latens-spar.txt')
    lagg([(os.path.join(ny, f), f'/tmp/latens-ny/{f}') for f in FILER + ('latens.js',)] + [(os.path.join(HAR, 'sampla.py'), '/tmp/latens-sampla.py')])
    klar = False
    try:
        rc, ut = box('in'); print(ut)
        if rc: raise RuntimeError('lades inte in')
        time.sleep(5); rc, ut = run('systemctl is-active audio-dmx-engine')
        if ut != 'active': raise RuntimeError('motorn startade inte: ' + run('journalctl -u audio-dmx-engine -n 15 --no-pager')[1])
        run("sudo -n sh -c 'nohup python3 /tmp/latens-sampla.py 480 /tmp/latens-sampla.jsonl /tmp/latens-spar.txt > /tmp/latens-sampla.log 2>&1 < /dev/null &'")
        print('mäter: knappt 4 min uppstart (räknas inte) + 4 min. Musiken ska spela hela tiden.', time.strftime('%H:%M:%S'))
        slut = time.time() + 640
        while time.time() < slut:
            time.sleep(20)
            try: _, j = run("sudo -n journalctl -u audio-dmx-engine --since '12 min ago' --no-pager | grep -F '[latens]' | tail -1; tail -1 /tmp/latens-sampla.log; systemctl show audio-dmx-engine -p NRestarts")
            except Exception as x: print('  når inte boxen:', x); continue
            if '[latens] klar' in j and 'sampla klar' in j: klar = True; break
            if '[latens] FEL' in j: print(j); break
        print('mätningen klar' if klar else 'mätningen blev INTE klar, går tillbaka ändå')
    except BaseException as x: print('AVBRUTET:', repr(x))
    ok = tillbaka(); time.sleep(4); lage()
    if klar: rakna(UT)
    sys.exit(0 if ok and klar else 1)
