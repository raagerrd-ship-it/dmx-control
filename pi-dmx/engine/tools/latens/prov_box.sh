# sh prov_box.sh <bygge>: box.sh mot en låtsad box i en tillfällig mapp. Ska sluta med "GRÖNT".
set -e
HAR=$(cd "$(dirname "$0")" && pwd); P=$(mktemp -d); trap 'rm -rf "$P"' EXIT; mkdir -p "$P/bin" "$P/dist"; printf '#!/bin/sh\necho "systemctl $*"\n' > "$P/bin/systemctl"; chmod +x "$P/bin/systemctl"
for f in audio dmx index; do cp "$1/$f.js" "$P/dist/"; done; (cd "$P/dist" && md5sum *.js) > "$P/fore.md5"; node "$HAR/lappa.mjs" "$P/dist" "$P/ny" >/dev/null
export PATH="$P/bin:$PATH" D="$P/dist" F="$P/fore" N="$P/ny"; B="sh $HAR/box.sh"
$B in; $B lage | grep -q INNE; if $B in; then echo RÖTT: in två gånger; exit 1; fi
$B ut; (cd "$P/dist" && md5sum -c "$P/fore.md5" && [ ! -e latens.js ]); $B ut
echo "// nytt bygge" >> "$P/dist/dmx.js"; if $B in; then echo RÖTT: fel bas godtogs; exit 1; fi; echo GRÖNT
