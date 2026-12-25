# Körs på boxen som root: box.sh in | ut | lage. in = lägg in mätraderna, ut = tillbaka till exakt de filer som låg där. (D, F och N byts bara vid prov på datorn.)
set -e
D="${D:-/opt/audio-dmx-engine/dist}"; F="${F:-/home/pi/latens-fore}"; N="${N:-/tmp/latens-ny}"; FILER="audio.js dmx.js index.js"
inne() { grep -q LATENS-MATNING "$D/audio.js" "$D/dmx.js" "$D/index.js" || [ -e "$D/latens.js" ]; }
case "$1" in
in)
  if inne; then echo "mätraderna ligger redan inne, kör tillbaka först"; exit 3; fi
  for f in $FILER latens.js; do [ -s "$N/$f" ] || { echo "SAKNAS: $N/$f"; exit 4; }; done
  for f in $FILER; do grep -v 'LATENS-MATNING$' "$N/$f" | cmp -s - "$D/$f" || { echo "$f på boxen är inte den som lappades"; exit 5; }; done
  rm -rf "$F.ny"; mkdir -p "$F.ny"; for f in $FILER; do cp -p "$D/$f" "$F.ny/$f"; done; (cd "$F.ny" && md5sum $FILER > md5); rm -rf "$F"; mv "$F.ny" "$F"; sync
  rm -f /tmp/latens.bin; for f in latens.js $FILER; do cp "$N/$f" "$D/$f"; done
  systemctl restart audio-dmx-engine; echo "mätbygget inne" ;;
ut)
  if ! inne; then echo "mätraderna ligger inte inne"; exit 0; fi
  (cd "$F" && md5sum -c md5 >/dev/null) || { echo "kopian i $F är trasig, stannar"; exit 6; }
  for f in $FILER; do cp -p "$F/$f" "$D/$f"; done; rm -f "$D/latens.js"; (cd "$D" && md5sum -c "$F/md5")
  systemctl restart audio-dmx-engine; echo "tillbaka" ;;
lage) if inne; then echo "mätraderna INNE"; else echo "mätraderna inte inne"; fi ;;
*) echo "okänt: $1"; exit 2 ;;
esac
