"""Ordnad deploy av pi-dmx/engine/dist/*.js till Pi-DMX (samma stege som lotus deploy-dist-files.py, 2026-09-21).
Sanningen (pi-dmx.md): motorn kor FORBYGGD dist ur /opt/audio-dmx-engine som tjansten audio-dmx-engine; ingen git/tsc pa boxen,
dist ags inte av pi -> sudo cp. Steg: md5-diff per fil, upp till /tmp, node --check, backup <fil>.bak-<ts>, sudo cp, valfria
drop-in-rader (--env NAMN=VARDE ... -> /etc/systemd/system/audio-dmx-engine.service.d/<--conf>.conf), daemon-reload, EN omstart,
vanta pa tjansten. Inga hemligheter i repot:
  PI_PASS=... [PI_HOST=192.168.4.1] python tools/deploy-dist.py [--dry] [--no-restart] [--conf evidens] [--env DMX_TEMPO_EVIDENCE=1 ...] [--remove /sokvag|glob ...] [fil ...]
--remove (2026-09-23): filer pa Pi:n som inte langre finns i bygget flyttas till <fil>.bak-<ts> (aldrig rm); ladan.py bar listan.
Utan filargument: alla dist/*.js (toppniva) + dist/effects/*.js som skiljer sig. Bygg forst: npx tsc -p . (i pi-dmx/engine)."""
import hashlib, os, sys, time, paramiko
HOST = os.environ.get('PI_HOST', '192.168.4.1'); PW = os.environ.get('PI_PASS'); KEY = os.environ.get('PI_KEY')   # PI_KEY (10-16): nyckel + sudo -n, inget losenord
if not PW and not KEY: sys.exit('PI_PASS eller PI_KEY saknas')
args = sys.argv[1:]
DRY = '--dry' in args; NORESTART = '--no-restart' in args
CONF = args[args.index('--conf') + 1] if '--conf' in args else None
ENVS = [args[i + 1] for i, a in enumerate(args) if a == '--env']
# --affinity '0 1 2' (2026-11-08, ägaren: 'när vi är i ladan att den får använda en kärna till'): motorns kärnor i samma drop-in.
# CPUAffinity slås ihop i systemd -> en tom rad först nollställer enhetens 'CPUAffinity=1 2'. Kärna 3 = dmx-helper (realtid), aldrig.
AFFINITY = args[args.index('--affinity') + 1] if '--affinity' in args else None
if AFFINITY and '3' in AFFINITY.split(): sys.exit('--affinity: karna 3 ar dmx-helpers realtidskarna')
# --remove <sokvag|glob> (2026-09-23, rensningen): filer pa Pi:n som inte langre finns i bygget. Flyttas till
# <fil>.bak-<ts>, aldrig rm - samma angerbarhet som kopieringens backup. Glob expanderas av sh pa Pi:n.
REMOVES = [args[i + 1] for i, a in enumerate(args) if a == '--remove']
files_arg = [a for i, a in enumerate(args) if not a.startswith('--') and (i == 0 or args[i - 1] not in ('--conf', '--env', '--remove', '--affinity'))]
EXPLICIT_FILES = bool(files_arg)   # filargument = bara dessa dist-filer; public/index.html foljer bara med i full deploy
HERE = os.path.dirname(os.path.abspath(__file__)); LOCAL = os.path.normpath(os.path.join(HERE, '..', 'dist'))
REMOTE = '/opt/audio-dmx-engine/dist'
# GEMENSAM ANALYSATOR (2026-09-24): vagra INNAN nagot rors pa Pi:n om analysatorn/inspelaren skiljer sig fran den gemensamma
# (md5-manifestet src/ANALYSER_SHARED.md5, och lotus-kopian om den ar utcheckad bredvid). Se analyser_shared.py.
sys.path.insert(0, HERE); import analyser_shared
analyser_shared.check(os.path.normpath(os.path.join(HERE, '..', 'src')), os.path.normpath(os.path.join(HERE, '..', '..', '..', '..', 'lotus-light-link', 'pi', 'src', 'audio-analyser')), LOCAL, {'recorder.ts': 'recorder/recorder.js'})
if not files_arg:
    # alla toppniva-js + underkatalogerna effects/ och heartbeat/ (2026-09-23: heartbeat/ ar ny - se mkdir -p nedan)
    files_arg = [f for f in os.listdir(LOCAL) if f.endswith('.js')]
    for sub in ('effects', 'heartbeat', 'recorder', 'kedjan'):   # kedjan/ (ritningen steg 5-6, 11-30): motorn, input, skalen och output
        if os.path.isdir(os.path.join(LOCAL, sub)): files_arg += [sub + '/' + f for f in os.listdir(os.path.join(LOCAL, sub)) if f.endswith('.js')]
# GEMENSAM ANALYSATOR (2026-09-24): vagra INNAN nagot rors pa Pi:n om analysatorn/inspelaren skiljer sig fran den
# gemensamma (md5-manifestet i src/, och lotus-kopian om den ar utcheckad bredvid). Se analyser_shared.py.
sys.path.insert(0, HERE); import analyser_shared
analyser_shared.check(os.path.join(HERE, '..', 'src'), os.path.join(HERE, '..', '..', '..', '..', 'lotus-light-link', 'pi', 'src', 'audio-analyser'), LOCAL)
# GEMENSAM KEDJA (ritningen steg 14, 2026-11-30): samma spärr för kedjans delade filer (motor.ts, dirigent.ts, effektram.ts; manifestet
# src/kedjan/KEDJAN_SHARED.md5, och lotus-kopian om den är utcheckad bredvid). Se kedjan_shared.py.
import kedjan_shared
kedjan_shared.check(os.path.join(HERE, '..', 'src', 'kedjan'), os.path.join(HERE, '..', '..', '..', '..', 'lotus-light-link', 'pi', 'src', 'kedjan'), os.path.join(LOCAL, 'kedjan'))
c = paramiko.SSHClient(); c.set_missing_host_key_policy(paramiko.AutoAddPolicy())
if KEY: c.connect(HOST, username='pi', key_filename=KEY, timeout=15, look_for_keys=False, allow_agent=False)
else: c.connect(HOST, username='pi', password=PW, timeout=15, look_for_keys=False, allow_agent=False)
def run(cmd, t=300):
    i, o, e = c.exec_command(cmd, timeout=t); rc = o.channel.recv_exit_status(); return rc, o.read().decode('utf-8', 'replace'), e.read().decode('utf-8', 'replace')
def sudo(cmd, t=300): return run(f"sudo -n sh -c '{cmd}' 2>/dev/null", t) if KEY else run(f"echo {PW} | sudo -S sh -c '{cmd}' 2>/dev/null", t)
files = {f: open(os.path.join(LOCAL, f), 'rb').read().replace(b'\r\n', b'\n') for f in files_arg}
rc, out, _ = run(f"cd {REMOTE} && md5sum {' '.join(files_arg)} 2>/dev/null"); remote = {l.split()[1]: l.split()[0] for l in out.splitlines() if len(l.split()) == 2}
todo = [f for f, d in files.items() if remote.get(f) != hashlib.md5(d).hexdigest()]
print(f"{len(files)} filer, skiljer/saknas pa Pi:n: {todo or 'inga'}")
if REMOVES: print(f"tas bort (flyttas till .bak): {len(REMOVES)} monster: " + ' '.join(REMOVES))
if DRY: sys.exit(0)
ts = time.strftime('%Y%m%d-%H%M'); sf = c.open_sftp()
for f in todo:
    tmp = '/tmp/chk/' + f.replace('/', '__')
    run("mkdir -p /tmp/chk && [ -f /tmp/chk/package.json ] || echo '{\"type\":\"module\"}' > /tmp/chk/package.json")   # ESM: node --check kraver type module
    with sf.open(tmp, 'wb') as fh: fh.write(files[f])
    rc, out, err = run(f"node --check {tmp}")
    if rc: sys.exit(f"node --check {f} misslyckades: {err[:300]}")
    # mkdir -p (2026-09-23, lotus-laxa): ny underkatalog pa Pi:n -> cp foll tyst och index.js pekade pa saknad modul. Avbryt vid fel.
    rc, out, _ = sudo(f"mkdir -p $(dirname {REMOTE}/{f}) && ([ -f {REMOTE}/{f} ] && cp {REMOTE}/{f} {REMOTE}/{f}.bak-{ts}; true) && cp {tmp} {REMOTE}/{f} && chmod 644 {REMOTE}/{f} && ls -la {REMOTE}/{f}")
    if rc or not out.strip(): sys.exit(f"cp {f} misslyckades pa Pi:n - aterstall fran .bak-{ts}")
    print(out.strip())
# UPPVARMNINGSKLIPPET (2026-09-27): ../warmup/warmup.wav -> /opt/audio-dmx-engine/warmup/ nar md5 skiljer (se src/warmup.ts).
wl = os.path.normpath(os.path.join(HERE, '..', 'warmup', 'warmup.wav'))
if os.path.exists(wl):
    wd = open(wl, 'rb').read(); rc, out, _ = run("md5sum /opt/audio-dmx-engine/warmup/warmup.wav 2>/dev/null")
    if out.split()[:1] != [hashlib.md5(wd).hexdigest()]:
        with sf.open('/tmp/warmup.wav', 'wb') as fh: fh.write(wd)
        rc, out, _ = sudo("mkdir -p /opt/audio-dmx-engine/warmup && cp /tmp/warmup.wav /opt/audio-dmx-engine/warmup/warmup.wav && chmod 644 /opt/audio-dmx-engine/warmup/warmup.wav && echo ok")
        print(f"warmup.wav -> Pi:n ({len(wd)//1000} kB): {out.strip() or 'FEL'}"); todo.append('warmup/warmup.wav')
    else: print("warmup.wav oforandrad pa Pi:n")
# SETUP-UI:T (2026-09-27): deploy-dist.py kopierade bara dist/*.js; public/index.html nadde Pi:n enbart via install.sh (rsync, kraver
# git pa boxen). Nu foljer public/index.html med i en full deploy (utan filargument) nar md5 skiljer -> /opt/audio-dmx-engine/public/.
# Statisk fil som fastify laser fran disk per anrop: ingen omstart behovs, sa den raknas inte in i `todo`.
pl = os.path.normpath(os.path.join(HERE, '..', 'public', 'index.html'))
if os.path.exists(pl) and not EXPLICIT_FILES:
    pd = open(pl, 'rb').read().replace(b'\r\n', b'\n'); rc, out, _ = run("md5sum /opt/audio-dmx-engine/public/index.html 2>/dev/null")
    if out.split()[:1] != [hashlib.md5(pd).hexdigest()]:
        with sf.open('/tmp/index.html', 'wb') as fh: fh.write(pd)
        rc, out, _ = sudo(f"mkdir -p /opt/audio-dmx-engine/public && ([ -f /opt/audio-dmx-engine/public/index.html ] && cp /opt/audio-dmx-engine/public/index.html /opt/audio-dmx-engine/public/index.html.bak-{ts}; true) && cp /tmp/index.html /opt/audio-dmx-engine/public/index.html && chmod 644 /opt/audio-dmx-engine/public/index.html && echo ok")
        print(f"public/index.html -> Pi:n ({len(pd)//1000} kB, ingen omstart kravs): {out.strip() or 'FEL'}")
    else: print("public/index.html oforandrad pa Pi:n")
removed = []
for pat in REMOVES:
    # [ -e ] fangar bade fil och katalog; en glob utan traff lamnas orord (mv far aldrig se monstret).
    rc, out, _ = sudo(f'for f in {pat}; do [ -e "$f" ] && mv "$f" "$f.bak-{ts}" && echo "$f"; done; true')
    got = [l for l in out.split() if l]; removed += got
    print(f"borttaget -> .bak-{ts}: {got or 'inget'}   ({pat})")
if ENVS or AFFINITY:
    name = CONF or 'deploy'
    body = '[Service]\\n# ' + ts + ' via deploy-dist.py\\n' + ''.join(f'Environment={e}\\n' for e in ENVS) + (f'CPUAffinity=\\nCPUAffinity={AFFINITY}\\n' if AFFINITY else '')
    rc, out, _ = sudo(f"mkdir -p /etc/systemd/system/audio-dmx-engine.service.d && printf \"{body}\" > /etc/systemd/system/audio-dmx-engine.service.d/{name}.conf && cat /etc/systemd/system/audio-dmx-engine.service.d/{name}.conf && systemctl daemon-reload")
    print(out.strip())
if removed and not ENVS and not AFFINITY:   # 09-27: borttagna drop-ins maste laddas om, annars startar systemd med den gamla unit-bilden (env kvar)
    sudo('systemctl daemon-reload')
if not todo and not ENVS and not AFFINITY and not removed: sys.exit(0)
if NORESTART: print('ingen omstart begard'); sys.exit(0)
rc, out, _ = sudo("systemctl restart audio-dmx-engine")
for i in range(45):
    time.sleep(2); rc, out, _ = run("systemctl is-active audio-dmx-engine; journalctl -u audio-dmx-engine -n 3 --no-pager 2>/dev/null | tail -2")
    if out.startswith('active'): print(f"tjansten uppe efter {2*(i+1)} s\n{out.strip()}"); break
else: sys.exit('tjansten kom inte upp - aterstall fran .bak-' + ts)
