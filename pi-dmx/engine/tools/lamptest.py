r"""LAMPTEST FOR TRADLOS DMX (ladan 2026-11-30). Blinkar EN lampa i taget (vitt, DIM 255: 1 s pa, 0,5 s av), alla andra
slackta, forbi showen. Blinkar lampan gar signalen fram live; lyser den fast har mottagaren fastnat pa sista ramen; syns
inget ar det fel adress, fel kanal pa radion eller ingen signal. Agaren stegar lampans adress tills den blinkar.
  python tools\lamptest.py 1        blinka lampa 1 (adressen star i ladans config: 1, 8, 15, 22, 29, 36, 43, 50)
  python tools\lamptest.py 3 --fast lampa 3 lyser fast i stallet for att blinka
  python tools\lamptest.py av       stoppa, showen tillbaka
Slingan kor pa Pi:n (node /tmp/lamptest.js i bakgrunden), sa den haller aven om SSH bryts. PI_HOST valfri."""
import json, os, socket, sys, paramiko
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import ladan
args = sys.argv[1:]
fast = '--fast' in args; args = [a for a in args if a != '--fast']
if not args: sys.exit(__doc__)
host = os.environ.get('PI_HOST') or socket.getaddrinfo('pi-dmx.local', 22, socket.AF_INET)[0][4][0]
c = paramiko.SSHClient(); c.set_missing_host_key_policy(paramiko.AutoAddPolicy())
c.connect(host, username='pi', password=ladan.pw(), timeout=10, look_for_keys=False, allow_agent=False)
def run(cmd):
    i, o, e = c.exec_command(cmd, timeout=20); o.channel.recv_exit_status(); return o.read().decode().strip()
run("pkill -f 'node /tmp/[l]amptest'; true")
js = ("const W=require('/opt/audio-dmx-engine/node_modules/ws');const n=+process.argv[2],fast=process.argv[3]==='fast';"
      "const on=Array.from({length:Math.max(8,n)},(_,i)=>i===n-1?255:0),off=on.map(()=>0);"
      "const send=(w,v)=>w.send(JSON.stringify({type:'setLevelTest',values:v,channel:'all'}));"
      "const go=()=>{const w=new W('ws://127.0.0.1/ws');let p=true,t=null;"
      "w.on('open',()=>{send(w,on);"
      "if(!fast){const tick=()=>{p=!p;send(w,p?on:off);t=setTimeout(tick,p?1000:500)};t=setTimeout(tick,1000)}});"
      "w.on('close',()=>{clearTimeout(t);setTimeout(go,1000)});w.on('error',()=>{})};go();")
stop = ("const W=require('/opt/audio-dmx-engine/node_modules/ws');const w=new W('ws://127.0.0.1/ws');"
        "w.on('open',()=>{w.send(JSON.stringify({type:'setLevelTest',values:[]}));setTimeout(()=>process.exit(0),300)})")
sf = c.open_sftp()
with sf.open('/tmp/lamptest.js', 'w') as f: f.write(js)
with sf.open('/tmp/lampstop.js', 'w') as f: f.write(stop)
sf.close()
if args[0] == 'av':
    run("cd /tmp && node /tmp/lampstop.js"); print('lamptest AV - showen tillbaka')
else:
    n = int(args[0])
    c.exec_command(f"cd /tmp && setsid nohup node /tmp/lamptest.js {n} {'fast' if fast else 'blink'} </dev/null >/tmp/lamptest.log 2>&1 &")
    import time; time.sleep(1.5)   # bakgrundsjobbet haller kanalen oppen: las inte den
    print(f"lampa {n} {'lyser fast' if fast else 'blinkar (1 s pa, 0,5 s av)'}, alla andra slackta")
