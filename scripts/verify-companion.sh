#!/usr/bin/env bash
set -euo pipefail
cd "$(dirname "$0")/.."
source scripts/env.sh
bin="$ANDROID_HOME/build-tools/35.0.0"
for flavor in personal standard; do
    apk="android/app/build/outputs/apk/$flavor/debug/app-$flavor-debug.apk"
    stat --format='%y %s %n' "$apk"
    sha256sum "$apk"
    "$bin/aapt" dump badging "$apk" | sed -n "1p"
    unzip -Z1 "$apk" | grep companion_preview
    "$bin/apksigner" verify --print-certs "$apk" | grep 'certificate SHA-256'
    manifest=$("$bin/aapt" dump xmltree "$apk" AndroidManifest.xml)
    for component in BankListener Companion; do grep -Fq "com.rupeeraiser.web.$component" <<<"$manifest"; done
    for key in android.permission.RECEIVE_SMS android.permission.READ_SMS com.rupeeraiser.web.BankSms; do
        if [[ "$flavor" == personal ]]; then
            grep -Fq "$key" <<<"$manifest"
        elif grep -Fq "$key" <<<"$manifest"; then
            echo "Unexpected $key in standard" >&2
            exit 1
        fi
    done
    python3 - "$apk" <<'PY'
from pathlib import Path
from zipfile import ZipFile
import sys
with ZipFile(sys.argv[1]) as z:
    paths=[p for p in Path('dist').rglob('*') if p.is_file() and p.suffix in {'.html','.css','.js','.webp'}]
    assert len(paths)>10
    for path in paths:
        assert z.read('assets/public/'+str(path.relative_to('dist')))==path.read_bytes(),path
    print(len(paths),'web files matched the production bundle')
PY
done
