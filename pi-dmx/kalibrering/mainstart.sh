#!/bin/sh
# MAIN TILL -35 dB NAR BOXEN STARTAR - EGEN MODUL (2026-12-26, agaren: "jag vill att PI, varje gang den startar satter Master
# till -35 dB. Sa om nagon dragit pa och sen bara stangt av vill jag inte fa hjartsnurp").
# udev startar tjansten pi-dmx-mainstart nar mixerns MIDI-port dyker upp (systemd/90-pi-dmx-mainstart.rules): vid boxens start om
# mixern redan ar pa, annars nar den slas pa. Inget gar medan man vantar och inget ar kvar efterat.
# EN GANG PER START AV BOXEN: market i /run forsvinner bara nar boxen startar om. Startas motorn eller en tjanst om, eller glappar
# USB-sladden mitt under festen, hander darfor inget med volymen. FOLJD: slas bara mixern av och pa medan boxen ar igang
# sanks den inte igen.
# MIXERN SVARAR INTE: samma kommando skickas darfor sex ganger pa 5 s, ifall mixern hoppar over det forsta medan den vaknar.
# Drar nagon i Main under de sekunderna hoppar den tillbaka; efter det styr den som ar pa plats.
# SKAL och inte node: den ska hinna fore musiken, och node tar langre tid att starta. Byten ar nivaBytes(-35) i mixer.mjs
# (kanal 8, CC 7, varde 56 = -35,1 dB); prov-mainstart.mjs provar att de ar lika.
# TA BORT: radera den har filen, prov-mainstart.mjs, systemd/pi-dmx-mainstart.service, systemd/90-pi-dmx-mainstart.rules och
# raderna om mainstart i install.sh, och pa boxen de tva filerna i /etc/systemd/system och /etc/udev/rules.d.
KORT="${KORT:-/proc/asound/cards}"; SND="${SND:-/dev/snd}"; MARKE="${MARKE:-/run/pi-dmx-mainstart}"; PAUS="${PAUS:-1}"   # andras bara av provet
[ -e "$MARKE" ] && exit 0
nr=$(sed -n 's/^ *\([0-9][0-9]*\) *\[[^]]*\]:.*[Ff][Ll][Oo][Ww].*/\1/p' "$KORT" | head -n 1)   # samma test som hittaMixer i mixer.mjs
[ -n "$nr" ] || exit 0                      # nagot annat an mixern
for port in "$SND/midiC${nr}D"*; do break; done
[ -e "$port" ] || exit 1                    # porten forsvann: systemd forsoker igen
for i in 1 2 3 4 5 6; do
  printf '\267\007\070' > "$port" || exit 1   # oppnas och stangs varje gang, sa att monitorvakten kommer at porten emellan
  [ "$i" = 1 ] && [ -r /proc/uptime ] && read -r upp _ < /proc/uptime && echo "Main -35 dB skickat, $upp s efter att boxen startade"
  [ "$i" = 6 ] || sleep "$PAUS"
done
: > "$MARKE"
