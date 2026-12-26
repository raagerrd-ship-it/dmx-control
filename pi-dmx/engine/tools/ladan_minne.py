"""V8:S MINNESSTADARE AV PA BOXEN, och minnet loggat en hel kvall (2026-12-26). Kor fran engine. Utan kommando gor den ingenting.
  python tools/ladan_minne.py lage           bara lasning: flaggorna som kor, var de star, minnet nu
  python tools/ladan_minne.py kor            lagger till --no-memory-reducer i raden som startar motorn, startar om motorn
  python tools/ladan_minne.py backa          lagger tillbaka den sparade filen, startar om motorn
  python tools/ladan_minne.py logg [timmar]  loggar minnet var 10:e minut (standard 8 h, stannar sjalv), ror inte motorn
  python tools/ladan_minne.py hamta          hamtar loggen och skriver en tabell
  python tools/ladan_minne.py stoppa         stoppar loggningen i fortid
Loggen kostar en lasning av /api/perf (1-2 kB) och en rad pa kortet var 10:e minut, pa karna 0 med lagsta prioritet."""
import json, os, sys
cmd = sys.argv[1] if len(sys.argv) > 1 else ''
if cmd not in ('lage', 'kor', 'backa', 'logg', 'hamta', 'stoppa'): sys.exit(__doc__)
TIM = float(sys.argv[2]) if cmd == 'logg' and len(sys.argv) > 2 else 8.0
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__))); sys.argv = sys.argv[:1]
import ladan, paramiko
if not ladan.KEY: sys.exit('nyckeln id_pidmx saknas')
H = next((h for h in ladan.HOSTS if ladan.reachable(h, None) is not None), None)
if not H: sys.exit('boxen svarar inte (PI_HOST=<adress>)')
c = paramiko.SSHClient(); c.set_missing_host_key_policy(paramiko.AutoAddPolicy()); c.connect(H, username='pi', key_filename=ladan.KEY, timeout=15, look_for_keys=False, allow_agent=False)
BOX = r'''set -eu
U=audio-dmx-engine; D=/etc/systemd/system/$U.service.d; LOGG=/home/pi/minne.jsonl; BAK=/home/pi/minnesstadare-fore
# raden som galler ar den sista: drop-ins i bokstavsordning, annars enheten sjalv
fil() { F=/etc/systemd/system/$U.service; for f in "$D"/*.conf; do if grep -qE '^ExecStart=/' "$f" 2>/dev/null; then F=$f; fi; done; echo "$F"; }
lage() {
  P=$(systemctl show $U -p MainPID --value); echo "startraden star i: $(fil)"; echo "kor: $(tr '\0' ' ' < /proc/$P/cmdline)"
  grep -E '^Vm(RSS|HWM|Swap)' /proc/$P/status; systemctl show $U -p NRestarts,MemoryCurrent,ActiveEnterTimestamp; free -m | sed -n 2p; systemctl is-active minnelogg || true
}
omstart() { systemctl daemon-reload; systemctl restart $U; sleep 6; systemctl is-active $U; }
case "$1" in
lage) lage;;
kor)
  F=$(fil); if grep -qE '^ExecStart=/.*--no-memory-reducer' "$F"; then echo 'flaggan star redan dar, inget andrat'; lage; exit 0; fi
  [ -e $BAK ] && { echo "$BAK finns redan, kor backa forst"; exit 1; }
  N=$(sed -nE 's#^ExecStart=(/[^ ]+).*#\1#p' "$F" | tail -1); "$N" --no-memory-reducer -e 0   # kanner node igen flaggan? annars stopp har
  cp -p "$F" $BAK; echo "$F" > $BAK.var
  sed -i -E 's#^(ExecStart=/[^ ]+) #\1 --no-memory-reducer #' "$F"; grep -E '^ExecStart=/' "$F"; omstart; lage;;
backa)
  [ -e $BAK ] || { echo 'inget sparat, inget andrat'; exit 1; }
  cat $BAK > "$(cat $BAK.var)"; rm $BAK $BAK.var; omstart; lage;;
logg)
  systemctl stop minnelogg 2>/dev/null || true; [ -s $LOGG ] && mv $LOGG $LOGG.$(date +%m%d-%H%M)
  systemd-run --quiet --unit=minnelogg --collect -p RuntimeMaxSec=$2 -p Nice=19 -p CPUAffinity=0 -p IOSchedulingClass=idle sh -c '
    while :; do P=$(systemctl show audio-dmx-engine -p MainPID --value)
    M=$(awk "/^VmRSS/{r=\$2}/^VmHWM/{h=\$2}/^VmSwap/{s=\$2}END{printf \"\\\"rssKb\\\":%d,\\\"toppKb\\\":%d,\\\"swapKb\\\":%d\",r,h,s}" /proc/$P/status)
    V=$(curl -s -m 5 localhost/api/perf); [ -n "$V" ] || V=null
    echo "{\"tid\":\"$(date +%FT%T)\",\"pid\":$P,\"omstarter\":$(systemctl show audio-dmx-engine -p NRestarts --value),$M,\"ledigtKb\":$(awk "/^MemAvailable/{a=\$2}END{printf \"%d\",a}" /proc/meminfo),\"perf\":$V}" >> /home/pi/minne.jsonl
    sleep 600; done'
  sleep 2; systemctl is-active minnelogg; head -c 200 $LOGG; echo;;
stoppa) systemctl stop minnelogg; echo stoppad;;
esac
'''
sf = c.open_sftp()
def box(*a):
    with sf.open('/tmp/ladan_minne.sh', 'wb') as f: f.write(BOX.replace('\r\n', '\n').encode())
    _, o, _ = c.exec_command('sudo -n sh /tmp/ladan_minne.sh ' + ' '.join(a) + ' 2>&1; echo "slutkod $?"', timeout=60); print(o.read().decode('utf-8', 'replace'))
def tabell(rader):
    print(f"{'tid':19} {'RSS MB':>7} {'topp':>6} {'ledigt':>7} {'omst':>4}  {'heap MB':>9}  {'stora städn.':>12} {'värst ms':>8} {'loop värst':>10}"); sett = set()
    for r in rader:
        ms = [m for m in ((r['perf'] or {}).get('minutes') or []) if (r['pid'], m['startIso']) not in sett]; sett |= {(r['pid'], m['startIso']) for m in ms}
        g = [m['gc']['major'] for m in ms]; hp = [m['heapMb'] for m in ms if m.get('heapMb')]
        print(f"{r['tid']:19} {r['rssKb']/1024:7.0f} {r['toppKb']/1024:6.0f} {r['ledigtKb']/1024:7.0f} {r['omstarter']:4}  {(f'{min(hp):.0f}-{max(hp):.0f}' if hp else '-'):>9}  {sum(x['n'] for x in g):12} {max([x['max'] for x in g] or [0]):8.1f} {max([(m.get('loop') or {}).get('maxMs', 0) for m in ms] or [0]):10.1f}")
if cmd == 'hamta':
    ut = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', '.arena', 'minne.jsonl'); sf.get('/home/pi/minne.jsonl', ut)
    tabell([json.loads(l) for l in open(ut, encoding='utf-8') if l.strip()]); print(os.path.normpath(ut))
elif cmd == 'logg': box('logg', str(int(TIM * 3600)))
else: box(cmd)
