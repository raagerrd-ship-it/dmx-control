# pi-dmx — Dedikerad ljud→DMX-styrning (Pi Zero 2 W)

*🇬🇧 [English](README.md) · 🇸🇪 Svenska*

Fristående ljusstyrning. Kör på en egen Pi Zero 2 W utan något annat
installerat. Läser line-in-ljud från ett mixerbord via **Codec Zero HAT**,
analyserar kickar/drops/energi och skickar ut DMX-512 genom en **Whadda
WPM432**-modul på PL011-UART:en. En liten webbserver ger ett mobilt gränssnitt
för live-styrning.

Inget moln, ingen DAW, ingen operatör. Koppla in line-out, så spelar ljuset
låten.

## Höjdpunkter

- **Ljus som landar på slaget.** En taktklocka räknar ut nästa slag i förväg, och mönstren tänder
  ett bestämt försprång före det (70 ms på referensriggen). Det tar ut fördröjningen genom ljudkortet,
  den trådlösa DMX-länken och lamporna, så ljuset slår med kicken i stället för efter den.
- **Det följer låtens form.** Analysatorn skiljer vers från refräng och uppbyggnad från drop, hör
  låtbyten och tystnad, och en dirigent väljer bland 83 effekter efter det. Dropen är få men säkra,
  och paletten byts med låten.
- **Ljuset andas med basen.** Varje effekt formar sitt ljus på fullt. Ett energilager efter effekten
  (*heartbeat*) lägger sedan låtens energi ovanpå, per lampa: upp direkt, ner med en bestämd falltid.
- **Varje lampa är inmätt.** Tändpunkt, kurva och tak per lampa, så alla lyser lika och tonar ut
  mjukt. Effekterna vet aldrig vilken lampa de driver. Två reglage, **Golv** och **Tak**, ställer
  kvällens dynamik.
- **En knapp per del av kvällen.** Förfest, Middag, Tal och Fest sätter taket till 60, 50, 25 och
  100 %. Middag och Tal byter också showen mot stilla ljus i valda färger. Första dansen och Tårtan
  finns också.
- **Rök som sköter sig själv.** En puff på dropet, med paus mellan puffarna, värmebudget och hantering
  av uppvärmningen.
- **Realtid på en $15-Pi.** En egen C-process äger UART:en på en *isolerad kärna*
  (`isolcpus=3`) med `SCHED_FIFO` och `mlockall()`, så DMX-timingen darrar aldrig medan Node
  analyserar ljudet på de andra kärnorna. Den tunga, långsamma analysen går i en egen arbetstråd.
- **Byggt för att byggas ut.** Motorn är en kedja av sju block med ett jobb var. Skriv en egen effekt
  i en fil, eller byt input eller output: **[Bygg eget »](docs/EXTENDING.sv.md)**
- **Byggt för uthyrning.** Kraschsäkra atomära config-skrivningar, en ägarsida `/setup` som hyraren
  inte ser, en vakt som startar om en hängd kedja, och ljudinspelning som lagar sig själv på ungefär
  en sekund om en kontakt glappar.

## Arkitektur

```
Mixer (Line/Phones out, 3.5mm TRS stereo)
    │
    ├─► Codec Zero HAT (I²S, 48 kHz, line-in via AUX 3.5mm)
    │       │  card 0 — snd_rpi_wsp
    │       ▼
    │   ┌────────────────────────────────────────┐
    │   │  audio-dmx-engine  (Node/TS)           │
    │   │  • ALSA-capture (arecord hw:0,0)       │
    │   │  • FFT + kick/drop/onset-detektering   │◄─── mobil PWA
    │   │  • effektmotor → 512 DMX-kanaler       │     (Fastify + WS)
    │   │  • Unix STREAM  → dmx-helper           │
    │   └───────────────┬────────────────────────┘
    │                   │  /run/dmx.sock
    │                   ▼
    │   ┌────────────────────────────────────────┐
    │   │  dmx-helper  (C, SCHED_FIFO)           │
    │   │  • PL011 250k 8N2 + TIOCSBRK/TIOCCBRK  │
    │   │  • 40 Hz refresh, trigger-drivna pushes│
    │   └───────────────┬────────────────────────┘
    │                   ▼
    │             GPIO14 (TXD0) → WPM432 RX/DI
    │                              │
    │                          WPM432 → integrerad XLR → armaturer
```

Två processer, ett jobb var. C äger mikrosekund-timingen, Node äger
ljud-/effekt-/UI-logiken.

### Inne i motorn: kedjan

```
                       ┌─> LÅNGSAM ──> DIRIGENT ─┐
INPUT ──> ANALYSATOR ──┤       ┆                 ▼
                       └─> SNABB ───────────> EFFEKT ──> HEARTBEAT ──> OUTPUT
└────────────────────────────── MOTOR (ramen) ──────────────────────────────┘
```

| Block | Dess enda jobb |
|---|---|
| **Input** | Ta in ljudet, rått |
| **Analysatorn** | Berätta allt om låten (375 gånger i sekunden) |
| **Dirigenten** | Välja vilken effekt som spelar |
| **Effekten** | Forma ljuset på fullt |
| **Heartbeat** | Lägga låtens energi ovanpå |
| **Output** | Anpassa till vad lamporna och rökmaskinen klarar, och skicka |
| **Motorn** | Köra blocken i ordning. Räknar ingenting |

Blocken anropar aldrig varandra. Motorn ger varje block dess information och för svaret vidare till
nästa, och därför går det att byta ett block utan att röra de andra. Samma analysator- och motorfiler
kör också systerprojektet [lotus-light-link](https://github.com/raagerrd-ship-it/lotus-light-link)
(en mikrofon in, en LED-list över Bluetooth ut). Reglerna för varje block står i
[ARKITEKTUR.md](ARKITEKTUR.md), och guiden till egna block finns i
[docs/EXTENDING.sv.md](docs/EXTENDING.sv.md).

## Hårdvara och inköpslista

**Styrboxen.** Tre huvuddelar, ungefär 50 dollar tillsammans. Priserna är ungefärliga (slutet av 2026)
och varierar med butik och land.

| Del | Noteringar | Cirka |
|---|---|---|
| Raspberry Pi Zero 2 W | 512 MB, fyra Cortex-A53-kärnor | 15 $ |
| **Raspberry Pi Codec Zero** | Ljudkort (HAT). Linje in på 3,5 mm AUX. Kort 0 (`snd_rpi_wsp`) | 20 $ |
| **Whadda WPM432** DMX-512-modul | Innehåller RS-485-drivaren och en 3-polig XLR hona. Ingen extra breakout behövs | 15 € (229 kr hos Electrokit) |
| microSD-kort, 16 GB eller mer | Raspberry Pi OS Lite (64-bit) | |
| Nätdel 5 V / 3 A med micro-USB | Matar Pi:n, ljudkortet och DMX-modulen | |
| 3,5 mm TRS-kabel | Mixerns linje- eller monitorutgång → Codec Zero AUX-IN | |
| 3× byglar | Pi ↔ WPM432 (5V / GND / TX) | |
| 120 Ω-resistor | DMX-linjens terminering över pin 2/3 på sista lampan | |

Codec Zero har en inbyggd tryckknapp (SW1), så en lägesknapp kräver ingen extra ledning.

**Referensriggen.** Det är den mjukvaran utvecklas och trimmas på. Alla DMX-lampor med röd, grön och
blå kanal fungerar, och varje lampa kalibreras i `/setup`.

| Del | Noteringar |
|---|---|
| 8× U`King LED PAR, 36 LED RGB | 7 DMX-kanaler var: R, G, B, dimmer, strobe, makro, hastighet. Adresserna 1 till 56 |
| Trådlös DMX på 2,4 GHz, en sändare och mottagare | Lägger till en viss fördröjning, inte mätt här. Sätt den högt, med fri sikt över publiken |
| Rökmaskin Ibiza LSM1500PRO | En DMX-kanal. Valfri. Kolla lokalens brandlarm först |
| En mixer med en ledig linje- eller monitorutgång | Boxen lyssnar på linjesignalen, inte på rummet |

### WPM432-koppling (endast TX, ingen RDM)

WPM432 innehåller redan RS-485-drivaren och ett XLR-uttag, så ingen
MAX485-breakout och ingen extern XLR-koppling behövs.

```
Pi 5V   (pin 2 eller 4)   ────► WPM432 VCC   (5V)
Pi GND  (pin 6)           ────► WPM432 GND
Pi GPIO14 / TXD0 (pin 8)  ────► WPM432 RX (DI)
```

WPM432:ans DE/RE hålls för kontinuerlig sändning på kortet, så ingen
riktnings-GPIO behövs. Koppla armaturerna till modulens XLR-ut. Terminera den
sista armaturen i kedjan med en 120 Ω-resistor över XLR-pin 2/3.

Obs: Codec Zero HAT upptar 40-pinnars-headern. Löd eller koppla de tre
WPM432-ledningarna på genomgångs-stackpinnarna (2, 6, 8) ovanför HAT:en, eller
använd en stacking-header.

### Läges-knapp

Codec Zero HAT har en inbyggd tryckknapp (SW1) kopplad till **GPIO27**. Varje
tryck cyklar genom effekt-lägena (Smart → drops → party → chase → … → twin, i
register-ordning). Blackout hoppas medvetet över så att ett knapptryck aldrig
släcker showen — du kan fortfarande välja det från mobilgränssnittet.

Kräver `gpiod` (`sudo apt install -y gpiod`). För att använda en annan GPIO
(t.ex. en extern knapp på GPIO17), ändra `modeButton.line` i
`/var/lib/audio-dmx-engine/config.json`, eller sätt `modeButton` till `null` för
att stänga av den helt.

## Installation

Flasha Raspberry Pi OS Lite (64-bit) till SD-kortet, boota, anslut Pi:n till
Wi-Fi/SSH, klona sedan detta repo och kör engångs-installeraren:

```bash
git clone <detta-repo> ~/pi-dmx-src
sudo bash ~/pi-dmx-src/pi-dmx/install.sh
sudo reboot
```

Skriptet är idempotent — kör det igen efter att du dragit kodändringar så
bygger det om + startar om båda tjänsterna.

Vad det gör:

1. Installerar apt-beroenden (`build-essential nodejs npm alsa-utils gpiod`).
2. Redigerar `/boot/firmware/config.txt` — `enable_uart=1`, `disable-bt`,
   `iqaudio-codec`, `force_turbo=1`.
3. Redigerar `/boot/firmware/cmdline.txt` — tar bort serie-konsolen, lägger till
   `isolcpus=3 nohz_full=3 rcu_nocbs=3` så CPU3 reserveras för `dmx-helper`.
4. Stänger av `hciuart`, `bluetooth`, `serial-getty@ttyAMA0`.
5. Sätter upp en permanent **WiFi-accesspunkt** på `wlan0` via NetworkManager
   — SSID `pi-dmx`, **öppet nät som standard** (inget lösenord), gateway
   `192.168.4.1`. Sätt ett lösenord med `AP_PASS=... AP_SSID=... sudo -E bash
   install.sh` (rekommenderas för en uthyrningsrigg på en delad plats).
6. Installerar `/etc/asound.conf` (default-capture = `hw:0,0`) och
   `codec-zero-linein`-oneshoten för AUX-in-routing.
7. Bygger + installerar `dmx-helper` till `/usr/local/bin/`.
8. Bygger + installerar Node-motorn till `/opt/audio-dmx-engine/`, config under
   `/var/lib/audio-dmx-engine/`.
9. Aktiverar `cpu-performance`, `codec-zero-linein`, `dmx-helper`,
   `audio-dmx-engine`.

Efter omstart sänder Pi:n sitt eget nät. Anslut till `pi-dmx` från telefonen och
öppna **http://192.168.4.1/**. WiFi/BT-chipet sitter på SDIO — helt oberoende av
UART:en, så AP:n rör inte DMX-timingen.

Allt körs som **root** med flit — den här Pi:n är en enfunktions-appliance på ett
isolerat nät, så vi slipper capability-jonglering (`setcap`, dialout/audio-
grupper, port-80-bindningstrick). Vill du låsa ner den: ändra `User=root` i
engine-tjänsten tillbaka till `pi` och lägg tillbaka capabilities.

### ALSA-kalibrering vid första boot

Codec Zero startar med mikrofon-förförstärkaren på. En gång, efter första
omstarten, routa AUX-in till ADC:n och spara läget så att `codec-zero-linein`-
tjänsten återställer det automatiskt:

```bash
alsamixer -c 0                                       # sätt AIN1/AIN2 som capture-källa, Mic Boost = 0
sudo alsactl store -f /etc/alsa/codec-zero-linein.state
sudo systemctl restart codec-zero-linein audio-dmx-engine
```

Verifiera capture:

```bash
arecord -D hw:0,0 -f S16_LE -r 48000 -c 2 -d 3 /tmp/test.wav && aplay /tmp/test.wav
```

## Verifiera DMX

```bash
# Skicka en enda "kanal 1 full"-ram från skalet
python3 -c "import socket,sys; s=socket.socket(socket.AF_UNIX,socket.SOCK_STREAM); \
    s.connect('/run/dmx.sock'); s.sendall(b'\\xff'+b'\\x00'*511)"

# → Armatur på DMX-adress 1 ska gå till full ljusstyrka.
```

## Latensbudget

| Steg | ms |
|---|---|
| Mixer → Codec Zero ADC | 0.5 |
| I²S DMA (128 samples @ 48k) | 2.7 |
| ALSA-period + capture | 2–5 |
| FFT-fönster-latens (512 samples ÷ 2) | ~5 |
| Onset + effekt-pipeline | ~1 |
| Unix-socket → sidecar | <0.5 |
| Vänta på nästa DMX-slot (trigger-driven push) | 0–5 |
| DMX-ram på tråden | 23 |
| Armaturens reaktion | 5–40 |
| **Totalt** | **~40–80 ms** |

Väl under den ~100 ms perceptuella tröskeln för "ljuset följer musiken".

Tabellen är den reaktiva vägen. Mönster som följer takten väntar inte på den: taktklockan räknar ut
nästa slag och tänder mönstret ett bestämt försprång före (70 ms på referensriggen), så ljuset landar
på slaget.

## Armaturer — lägg till eller ta bort lampor

Riggen är inte låst till fyra PAR-kannor. Lägg till, ta bort och omadressera
lampor live från **ägar-setupsidan** — öppna gränssnittet med `/setup` i URL:en
(`http://192.168.4.1/setup`) och använd **Fixtures**-kortet. Sidan frågar efter ägarens kod. Den gäller
i 12 timmar per telefon och sätts på Pi:n med `sudo /opt/node24/bin/node /opt/audio-dmx-engine/dist/pin.js <4 till 8 siffror>`:

| Kontroll | Vad den gör |
|---|---|
| **+ Lägg till lampa** | Lägger till en ny armatur |
| **×** på en rad | Tar bort den armaturen |
| Tryck på en rad | Ändra namn, **DMX-startadress** och typ (RGB / RGBW / dimmer / custom kanalroller) |
| **Auto-adressera** | Packar om alla armaturer till tätt liggande adresser utan luckor |
| **Identifiera** | Blinkar varje lampa i tur och ordning i fullt vitt så du kan matcha en rad mot den fysiska PAR-kannan i rummet |
| **Spara ändringar** | Bekräftar — skriver atomiskt till `config.json` (temp + rename + `.bak`) så en krasch mitt i sparandet inte kan korrumpera den |

Adresser valideras medan du redigerar (överlapp och utanför intervall flaggas och
blockerar sparande). Motorn skickar bara upp till den högsta kanal någon armatur
använder, så färre lampor betyder också en kortare DMX-ram och snabbare refresh.

Du kan också redigera `fixtures`-arrayen i
`/var/lib/audio-dmx-engine/config.json` direkt och starta om tjänsten.

### Effekterna skalar automatiskt efter antalet lampor

Effekterna hårdkodar aldrig "4 lampor". Var och en ritar per lampa utifrån lampans index och det
aktuella antalet (`c.idx`, `c.count`), så samma effekt sprider sig över så många lampor du har:

- **Rumsliga** effekter (wave, chase, bounce, tide) använder `idx`/`count` för att placera ett löpande
  huvud, rulla en våg eller svepa över hela raden.
- **Gruppeffekter** (twin, gallop, duel) läser `c.group`, som växlar mellan varannan och inre/yttre,
  så riggens två halvor svarar varandra.
- **Spektrum** (eq) lägger lamporna på frekvensband och upprepar banden över så många lampor som finns.

Referensriggen har åtta PAR. Lägg till eller ta bort en, så blir vågorna längre eller kortare och
grupperna bredare eller smalare, utan någon kodändring.

## Effekt-arkitektur

Varje effekt ligger i en egen fil under `engine/src/effects/` och exporterar en `EffectDef`: logiken
och metadatan på ett ställe. Den lämnar färgen för **en** lampa som `[r, g, b]`, vardera 0..1.

```ts
// effects/metronome.ts
export const metronome: EffectDef = {
  key: "metronome", label: "Metronom", tier: "fart", section: ["low", "high"],
  desc: "En lampa per slag vandrar genom riggen; kicken lyfter resten.",
  render(c) {
    const step = c.hasBeat ? c.beatIdx : c.mclk(1, 0.5);
    const lit = ((step % c.count) + c.count) % c.count === c.idx;
    const hue = c.mixedSector(Math.floor(c.hueIdx / 16)) / 6;
    return hsv(hue, 1, lit ? 0.25 + 0.75 * c.beatPulse : 0.05 + 0.25 * c.drum.kick);
  },
};
```

`c` är det `EffectContext` som motorn bygger en gång per ruta: taktklockan, trummornas envelope,
låtens sektion, uppbyggnad och drop, paletthjälp och analysatorns hela ram.

**Lampkontraktet:** en effekt bestämmer bara hur mycket varje kanal ska lysa, 0 till 100 %. Den vet
inget om lampan (kurva, tändpunkt, tak), den mäter aldrig ljudet själv, och den dämpar sig aldrig med
musikens nivå. Det gör heartbeat-blocket efter den.

**En ny effekt** är en fil, en rad i `effects/registry.ts` och ett namn i unionen `Mode` i
`config.ts`. Läges-listan, dirigentens urval, valideringen och webbsidan härleds ur registret. Hela
genomgången, med alla fält och taggar, står i **[docs/EXTENDING.sv.md](docs/EXTENDING.sv.md)**,
tillsammans med hur du skriver en egen input och output.

## Så bestäms showen

I läget `Smart` beter sig riggen som en ljustekniker som kan låten:

- **Analysatorn** lyssnar 375 gånger i sekunden. Den ger nivå, bas och kick, tempo och en taktklocka
  med ett mått på hur mycket takten går att lita på, låtens sektion (intro, low, build, high, break),
  drop och minidrop, uppbyggnader, låtbyten och tystnad. De tunga delarna går i en arbetstråd, och
  varje del är beskriven i `engine/docs/analysator/`.
- **Dirigenten** väljer effekt. Varje villkor är en *nyckel* med egen hålltid, och ett val kräver alla
  nycklar på sin knippa. Effekterna är taggade med energinivå och de sektioner de passar i, så en
  refräng får en refränglook och ett break får andrum.
- **Dropen** är få men säkra: ett vitt slag som står kvar i 0,7 s, och en puff rök om maskinen är
  redo. Ett sent drop blir en snabb minidrop i stället.
- **Heartbeat** lägger basens energi på effektens ljus, slag för slag, mätt mot frasens tak.
- **Kvällens lägen** (Förfest, Middag, Tal, Fest, Första dansen, Tårtan) ligger ovanpå alltihop, på
  webbsidan och på valfria fysiska knappar.

De fysiska PAR-lamporna blandar kulörer dåligt, så färgen snäpps till rena sektorer och mjukheten
ligger i ljusstyrkan i stället.

## Struktur

```
pi-dmx/
├── README.md                  ← engelska (README.sv.md = den här filen)
├── ARKITEKTUR.md              ← reglerna för varje block
├── docs/EXTENDING.sv.md       ← bygg en egen effekt, input eller output
├── dmx-helper/                ← C-process (äger UART-timingen)
└── engine/                    ← Node/TS-motorn
    ├── src/
    │   ├── audio.ts            ← input: ALSA-inspelning
    │   ├── analyser*.ts        ← analysatorn, en fil per del
    │   ├── split.ts, slowWorker.ts ← den långsamma analysen i en arbetstråd
    │   ├── kedjan/             ← kedjan
    │   │   ├── motor.ts        ← kör blocken i ordning (delad med lotus-light-link)
    │   │   ├── input.ts, dmxDirigent.ts, heartbeat.ts, output.ts
    │   ├── effects.ts          ← effektblocket (bygger kontexten, anropar effekterna)
    │   ├── effects/            ← en fil per effekt + registret
    │   ├── moment.ts           ← kvällens lägen
    │   ├── dmx.ts              ← sändaren till C-processen
    │   ├── server.ts, webb*.ts ← Fastify-UI + WebSocket
    │   └── index.ts            ← kopplar ihop delarna (startconfig, ingang, ramloop, knappar)
    ├── docs/analysator/        ← analysatorn förklarad del för del
    ├── tools/                  ← offline-bänkar: kör en inspelning genom kedjan
    ├── public/                 ← mobil-PWA (hyrarvy + /setup)
    └── systemd/                ← tjänster + hälsovakt
```

## Licens & kommersiell användning

Fri för **icke-kommersiell användning** — privat, hobby, pyssel, forskning,
utbildning — under [PolyForm Noncommercial License 1.0.0](../LICENSE.md). Läs
den, kör den i din egen lada, lär av arkitekturen.

**Kommersiell användning** — att hyra ut riggen, sälja den vidare eller bygga en
betald produkt eller tjänst på den — ges **inte** av den licensen. För en
kommersiell licens, hör av dig först: **raager.rd@gmail.com**.
