# Latensmätningen i ladan

Hur lång tid tar ljudet från line in tills DMX går ut, vilken del tar tiden, och vad köar? Lampornas tröghet ingår inte.

    python tools/latens/latens.py kolla      # läser boxen, ändrar inget
    python tools/latens/latens.py kor        # cirka 9 min: lägger in, mäter 1 + 6 min musik, går tillbaka, tabell och bild
    python tools/latens/latens.py tillbaka   # om något avbröts
    python tools/latens/latens.py hamta      # hämta och räkna om

`kor` lappar de filer som ligger på boxen (`audio.js`, `dmx.js`, `index.js`), så det behövs inget eget fryst bygge och den går tillbaka till exakt det som låg där. Bara hela, märkta rader läggs till; `lappa.mjs` och `box.sh` stannar om något annat skiljer. Motorn startas om två gånger. `dmx-helper` rörs inte.

| Steg | Från | Till |
|---|---|---|
| Ljudkort och arecord | ljudbitens sista sampel fångas (ljudkortets räknare i `/proc/asound`, klockdriften borträknad) | framme i motorn |
| Kö i bunten | framme | analysen börjar |
| Analysen | börjar | klar |
| Väntar på ljusrutan | klar | första rutan börjar räknas |
| Väntar på 100 Hz-taket | första rutan | den ruta som får skickas (`dmxMaxHz`) |
| Ljuset räknas | rutan börjar | `sock.write()` |
| Väntar i dmx-hjälparen | `sock.write()` | ramens break på UART:en (ftrace, 90 s) |
| Sändningen på sladden | break | sista byten, räknad: 0,112 ms + 44 µs per byte |

Ingår inte: kodekens fördröjning (18 sampel, 0,4 ms enligt databladet), I2S-kretsens lilla buffert, och tiden analysatorn behöver för att känna igen en kick.

**Prov på datorn:** `python prov_analys.py` (påhittad box med kända fördröjningar), `node prov_motor.mjs <bygge> <wav>  <mapp>` (hela motorn med och utan mätrader), `bash prov_box.sh <bygge>` (lägga in och gå tillbaka).
