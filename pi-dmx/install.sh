#!/usr/bin/env bash
# ============================================================================
# pi-dmx — one-shot installer for a fresh Raspberry Pi Zero 2 W.
#
# Idempotent. Re-run after code changes to rebuild + restart services.
# Expects to be run from the repo root: `sudo bash pi-dmx/install.sh`.
#
# This is a dedicated single-purpose appliance — everything runs as root
# so nothing gets in the way of ALSA / GPIO / serial / port 80.
# ============================================================================
set -euo pipefail

if [[ $EUID -ne 0 ]]; then
  echo "Run with sudo: sudo bash pi-dmx/install.sh" >&2
  exit 1
fi

REPO_DIR="$(cd "$(dirname "$0")" && pwd)"
BOOT_DIR="/boot/firmware"
[[ -d $BOOT_DIR ]] || BOOT_DIR="/boot"

echo "==> [1/9] apt packages"
apt-get update -qq
apt-get install -y --no-install-recommends \
  build-essential python3 curl xz-utils \
  alsa-utils gpiod libcap2-bin

# Node 24 (2026-10-18, samma som lotus) i /opt/node24 - Debians nodejs är 18. npm ci nedan bygger spi-device mot den här noden.
NODE_V=v24.18.0
if [ "$(/opt/node24/bin/node -v 2>/dev/null)" != "$NODE_V" ]; then
  curl -fsSL "https://nodejs.org/dist/$NODE_V/node-$NODE_V-linux-arm64.tar.xz" -o /tmp/node24.tar.xz
  echo "58c9520501f6ae2b52d5b210444e24b9d0c029a58c5011b797bc1fe7105886f6  /tmp/node24.tar.xz" | sha256sum -c -
  rm -rf /opt/node24 && mkdir -p /opt/node24 && tar xJf /tmp/node24.tar.xz -C /opt/node24 --strip-components=1
fi
export PATH="/opt/node24/bin:$PATH"
# node/npm/npx i PATH för alla (deploy-dist.py kör `node --check` över ssh). Node 18 (apt nodejs) är borttagen 2026-10-18.
ln -sf /opt/node24/bin/node /opt/node24/bin/npm /opt/node24/bin/npx /usr/local/bin/

echo "==> [2/9] /boot config — UART, Codec Zero, force_turbo"
CFG="$BOOT_DIR/config.txt"
touch "$CFG"
ensure_line() { grep -qxF "$1" "$CFG" || echo "$1" >> "$CFG"; }
ensure_line "enable_uart=1"
ensure_line "dtoverlay=disable-bt"
ensure_line "init_uart_clock=48000000"
# SPI0 på GPIO10 (MOSI, pin 19) driver WS2812-ringen runt vredet. GPIO18 (den
# klassiska PWM-metoden) är upptagen av Codec Zero I²S, så SPI är enda vägen.
ensure_line "dtparam=spi=on"
# rpi-codeczero (not iqaudio-codec) — the generic IQaudIO overlay gives
# "I2S SYNC error" / EIO on capture with the Codec Zero on newer kernels.
sed -i '/^dtoverlay=iqaudio-codec$/d' "$CFG"
ensure_line "dtoverlay=rpi-codeczero"
ensure_line "force_turbo=1"
# HDMI audio off. Kortet anges med NAMN (Zero) i motorn och i asound.conf: med mixern i USB finns två kort (12-13)
sed -i 's/^dtoverlay=vc4-kms-v3d$/dtoverlay=vc4-kms-v3d,noaudio/' "$CFG"

echo "==> [3/9] /boot cmdline — isolate CPU3 for dmx-helper, drop serial console"
CMD="$BOOT_DIR/cmdline.txt"
if [[ -f $CMD ]]; then
  sed -i 's/console=serial0,115200 \?//g; s/console=ttyAMA0,115200 \?//g' "$CMD"
  if ! grep -q "isolcpus=3" "$CMD"; then
    sed -i '1 s/$/ isolcpus=3 nohz_full=3 rcu_nocbs=3/' "$CMD"
  fi
fi

# vm.swappiness=10 — MÄTT PÅ LOTUS (samma Zero 2 W): med default 60 började kärnan
# swappa ut motorns heap medan V8 växte mot sitt tak, och nästa GC läste in sidorna
# igen från SD-kortet. Det syntes som flera hundra ms frysningar i ljuset. 10 = swap
# används bara vid riktig minnesbrist, inte som cache-strategi.
if [[ -d /etc/sysctl.d ]]; then
  echo "vm.swappiness=10" > /etc/sysctl.d/99-pi-dmx.conf
  sysctl -q -w vm.swappiness=10 2>/dev/null || true
fi



echo "==> [4/9] disable serial-getty + bluetooth (ingen BLE på DMX-boxen sedan 2026-10-18)"
# BLE-sidovagnen (pi-dmx-ble) är borttagen: den körde en annan BLE-modul än lotus. hciuart var för PL011/BT-modem-kombon på
# äldre Pi, irrelevant på Zero 2 W.
systemctl disable --now hciuart serial-getty@ttyAMA0 bluetooth 2>/dev/null || true

AP_SSID="${AP_SSID:-pi-dmx}"
AP_PASS="${AP_PASS:-}"                 # empty = open network (no password)
echo "==> [5/9] WiFi AP — SSID=$AP_SSID, gateway=192.168.4.1$([ -z "$AP_PASS" ] && echo ' (open)')"
# Bookworm ships NetworkManager. `ipv4.method shared` = NM runs its own
# dnsmasq for DHCP/DNS, so no separate hostapd/dnsmasq config needed.
if command -v nmcli >/dev/null; then
  AP_CON="pi-dmx-ap"
  nmcli con delete "$AP_CON" 2>/dev/null || true
  nmcli con add type wifi ifname wlan0 mode ap con-name "$AP_CON" \
    ssid "$AP_SSID" autoconnect yes
  nmcli con modify "$AP_CON" \
    802-11-wireless.band bg 802-11-wireless.channel 6 \
    ipv4.method shared ipv4.addresses 192.168.4.1/24 \
    ipv6.method disabled \
    connection.autoconnect-priority 100
  if [ -n "$AP_PASS" ]; then
    nmcli con modify "$AP_CON" \
      802-11-wireless-security.key-mgmt wpa-psk \
      802-11-wireless-security.psk "$AP_PASS"
  else
    nmcli con modify "$AP_CON" \
      802-11-wireless-security.key-mgmt "" \
      802-11-wireless-security.psk "" 2>/dev/null || true
  fi
  # CAPTIVE PORTAL: NM:s shared-dnsmasq laser /etc/NetworkManager/dnsmasq-shared.d/*.conf.
  # Peka ALLA domaner till gatewayen -> nar en telefon ansluter till AP:n landar OS:ens
  # internet-koll pa kontroll-sidan automatiskt (motorn 302:ar probe-URLerna till "/").
  # Galler bara AP/shared-interfacet; Pi:ns egen wifi-klient ar oberord.
  install -d /etc/NetworkManager/dnsmasq-shared.d
  printf '# Captive portal: alla domaner -> gateway sa OS-internet-kollen landar pa /.\naddress=/#/192.168.4.1\n' \
    > /etc/NetworkManager/dnsmasq-shared.d/captive.conf
  echo "  (AP-profil + captive-portal skapad — aktiveras vid reboot; patchad for fjarrinstall)"

else
  echo "  ! NetworkManager not found — skipping AP setup." >&2
  echo "    Install NM or configure hostapd manually." >&2
fi

echo "==> [5/8] Codec Zero — route AUX line-in to capture"
# Working DA7212 register state: AUX IN (P1 header) routed to capture.
# Without this the codec never drives the I2S clocks (EIO on arecord/aplay).
install -Dm644 "$REPO_DIR/alsa/codec-zero-auxin.state" /etc/alsa/codec-zero-linein.state
# Both routings available for the UI input switch (aux = line via P1, mic = 3.5mm/onboard).
install -Dm644 "$REPO_DIR/alsa/codec-zero-auxin.state" /etc/alsa/codec-zero-aux.state
install -Dm644 "$REPO_DIR/alsa/codec-zero-mic.state" /etc/alsa/codec-zero-mic.state
install -Dm644 /dev/stdin /etc/systemd/system/codec-zero-linein.service <<'EOF_SVC'
[Unit]
Description=Codec Zero — AUX line-in routing
After=sound.target
[Service]
Type=oneshot
ExecStart=/bin/sh -c '[ -s /etc/alsa/codec-zero-linein.state ] && /usr/sbin/alsactl restore -f /etc/alsa/codec-zero-linein.state || true'
RemainAfterExit=yes
[Install]
WantedBy=multi-user.target
EOF_SVC
install -Dm644 /dev/stdin /etc/asound.conf <<'EOF_ASND'
pcm.!default {
  type asym
  capture.pcm "hw:CARD=Zero,DEV=0"
}
EOF_ASND

echo "==> [6/8] build + install dmx-helper (C sidecar)"
make -C "$REPO_DIR/dmx-helper" clean
make -C "$REPO_DIR/dmx-helper"
make -C "$REPO_DIR/dmx-helper" install
install -Dm644 "$REPO_DIR/dmx-helper/systemd/dmx-helper.service" \
  /etc/systemd/system/dmx-helper.service

echo "==> [7/8] build + install audio-dmx-engine (Node)"
cd "$REPO_DIR/engine"
npm ci --no-audit --no-fund
# Alltid ren ombyggnad: tsc:s inkrementella cache har vid mer än ett tillfälle
# lämnat kvar gamla .js-filer efter att en .ts-fil bytt namn/tagits bort.
rm -rf dist
npm run build
# Hård kontroll: dist måste finnas OCH vara nyare än nyaste källfilen.
NEWEST_SRC="$(find src tsconfig.json package.json -type f -newer dist/index.js 2>/dev/null | head -1 || true)"
if [ ! -f dist/index.js ]; then
  echo "❌ Bygget gav ingen dist/index.js — avbryter deploy." >&2
  exit 1
fi
if [ -n "$NEWEST_SRC" ]; then
  echo "❌ dist/index.js är äldre än $NEWEST_SRC — bygget gick inte igenom." >&2
  exit 1
fi
mkdir -p /opt/audio-dmx-engine /var/lib/audio-dmx-engine
rsync -a --delete dist/ /opt/audio-dmx-engine/dist/
rsync -a --delete public/ /opt/audio-dmx-engine/public/
[ -d ../webapp ] && rsync -a --delete ../webapp/ /opt/audio-dmx-engine/webapp/
rsync -a --delete node_modules/ /opt/audio-dmx-engine/node_modules/
install -m644 package.json /opt/audio-dmx-engine/package.json

install -Dm644 systemd/audio-dmx-engine.service /etc/systemd/system/audio-dmx-engine.service
install -Dm644 systemd/cpu-performance.service /etc/systemd/system/cpu-performance.service
# Health watchdog — restart engine if /health hangs for 2 checks in a row.
# Timer fires every 30s (see .timer). Never fights systemd Restart=always;
# only intervenes when the process is active but stuck (audio/DMX pipeline).
install -Dm755 systemd/watchdog.sh /opt/audio-dmx-engine/watchdog.sh
install -Dm644 systemd/pi-dmx-watchdog.service /etc/systemd/system/pi-dmx-watchdog.service
install -Dm644 systemd/pi-dmx-watchdog.timer /etc/systemd/system/pi-dmx-watchdog.timer

# Self-signed TLS so the phone mic (secure context) + wss work on the LAN/AP.
if [ ! -f /etc/audio-dmx/tls/cert.pem ]; then
  mkdir -p /etc/audio-dmx/tls
  openssl req -x509 -newkey rsa:2048 -keyout /etc/audio-dmx/tls/key.pem     -out /etc/audio-dmx/tls/cert.pem -days 3650 -nodes -subj "/CN=pi-dmx.local" 2>/dev/null
fi

# LJUDPROGRAMMET (kalibrering/, 2026-12-13): egna tjanster pa karna 0 med lag prioritet, sa att det aldrig delar karna med motorn.
# PA BEGARAN (2026-12-14): inget av det startar med boxen. Kalibreringen (pi-dmx-ljud) startas fran /setup, karaoke
# (pi-dmx-karaoke@pa/av) kors en gang av motorn, och diskantvakten (pi-dmx-diskant) slas pa och av fran /setup.
# Rummets installning (lage.json), agarens mal (mal.json) och matningarna ligger kvar over en uppdatering.
# Samma certifikat som motorns port 443, sa att telefonen bara behover godkanna ett.
mkdir -p /opt/pi-dmx-ljud
rsync -a --delete --exclude lage.json --exclude monitor.json --exclude mainvakt.json --exclude schema.json --exclude hyrarkod.json --exclude mal.json --exclude matningar --exclude svep.wav --exclude cert.pem --exclude key.pem \
  "$REPO_DIR/kalibrering/" /opt/pi-dmx-ljud/
install -m600 /etc/audio-dmx/tls/key.pem /opt/pi-dmx-ljud/key.pem
install -m644 /etc/audio-dmx/tls/cert.pem /opt/pi-dmx-ljud/cert.pem
install -Dm644 "$REPO_DIR/kalibrering/systemd/pi-dmx-ljud.service" /etc/systemd/system/pi-dmx-ljud.service
install -Dm644 "$REPO_DIR/kalibrering/systemd/pi-dmx-diskant.service" /etc/systemd/system/pi-dmx-diskant.service
install -Dm644 "$REPO_DIR/kalibrering/systemd/pi-dmx-monitor.service" /etc/systemd/system/pi-dmx-monitor.service
install -Dm644 "$REPO_DIR/kalibrering/systemd/pi-dmx-karaoke@.service" /etc/systemd/system/pi-dmx-karaoke@.service
# Main till -35 dB en gang per start av boxen: udev startar tjansten nar mixerns MIDI-port dyker upp (mainstart.sh).
install -Dm644 "$REPO_DIR/kalibrering/systemd/pi-dmx-mainstart.service" /etc/systemd/system/pi-dmx-mainstart.service
install -Dm644 "$REPO_DIR/kalibrering/systemd/90-pi-dmx-mainstart.rules" /etc/udev/rules.d/90-pi-dmx-mainstart.rules
# Volymtaket pa Main (mainvakt.mjs): alltid igang, gransen star i /opt/pi-dmx-ljud/mainvakt.json (saknas den galler 0 dB).
install -Dm644 "$REPO_DIR/kalibrering/systemd/pi-dmx-mainvakt.service" /etc/systemd/system/pi-dmx-mainvakt.service
udevadm control --reload

# Gammal BLE-sidovagn (borttagen 2026-10-18) - städa bort den om den finns kvar från en äldre installation.
if [ -f /etc/systemd/system/pi-dmx-ble.service ]; then
  systemctl disable --now pi-dmx-ble 2>/dev/null || true
  rm -f /etc/systemd/system/pi-dmx-ble.service; rm -rf /opt/pi-dmx-ble /run/pi-dmx/ble.sock
fi

# --- versionsstämpel för varje deploy ---------------------------------------
# BUILD.json ligger bredvid koden så man kan se exakt vad som kör; deploy-loggen
# är en historik man kan bläddra i när något började strula "efter en update".
ENG_VER="$(node -p "require('./package.json').version" 2>/dev/null || echo unknown)"
GIT_SHA="$(git -C "$REPO_DIR/.." rev-parse --short HEAD 2>/dev/null || echo nogit)"
GIT_BRANCH="$(git -C "$REPO_DIR/.." rev-parse --abbrev-ref HEAD 2>/dev/null || echo nogit)"
BUILT_AT="$(date -Is)"
printf '{"engineVersion":"%s","commit":"%s","branch":"%s","builtAt":"%s","node":"%s"}\n' \
  "$ENG_VER" "$GIT_SHA" "$GIT_BRANCH" "$BUILT_AT" "$(node -v)" \
  > /opt/audio-dmx-engine/BUILD.json
echo "$BUILT_AT  engine=v$ENG_VER  commit=$GIT_SHA  branch=$GIT_BRANCH  node=$(node -v)" \
  >> /var/log/pi-dmx-deploy.log
echo "  ✓ deploy: engine v$ENG_VER @ $GIT_SHA ($GIT_BRANCH)"



echo "==> [8/8] enable + start services"
systemctl daemon-reload
systemctl enable --now cpu-performance codec-zero-linein dmx-helper audio-dmx-engine pi-dmx-watchdog.timer
# enable --now does not restart already-running units — force the new build live.
systemctl restart dmx-helper audio-dmx-engine
# Ljudprogrammet: en aldre installation hade kalibreringen igang jamt. Diskantvakten startas om bara om den ar paslagen.
systemctl disable --now pi-dmx-ljud 2>/dev/null || true
systemctl try-restart pi-dmx-diskant 2>/dev/null || true
systemctl try-restart pi-dmx-monitor 2>/dev/null || true
systemctl enable pi-dmx-mainvakt && systemctl restart pi-dmx-mainvakt

echo
echo "Done. Reboot once so /boot config + isolcpus take effect:"
echo "    sudo reboot"
echo
echo "After reboot, join WiFi '$AP_SSID' (password: $AP_PASS)"
echo "and open http://192.168.4.1/ from your phone."
echo "BLE-slingor paras under /setup → BLE-slingor (endast synligt i ägarläge)."
