#!/usr/bin/env bash
# Inspect existing outputs only. Never invokes an installer or changes phone settings.
set -eu
cd "$(dirname "$0")/.."
source scripts/env.sh
bin="$ANDROID_HOME/build-tools/35.0.0"
out=evidence/vivo/361
mkdir -p "$out"
for item in A:personal:debug B:personal:release C:standard:release; do
    IFS=: read -r label flavor mode <<<"$item"
    apk="android/app/build/outputs/apk/$flavor/$mode/app-$flavor-$mode.apk"
    stat --format='%y %s %n' "$apk"
    sha256sum "$apk"
    "$bin/apksigner" verify --verbose --print-certs "$apk" > "$out/$label.signature"
    "$bin/zipalign" -c 4 "$apk"
    grep 'certificate SHA-256' "$out/$label.signature"
    "$bin/aapt" dump badging "$apk" > "$out/$label.badging"
    apkanalyzer manifest print "$apk" > "$out/$label.xml"
done
python3 - <<'PY'
from pathlib import Path
from xml.etree import ElementTree as ET
import re
out=Path('evidence/vivo/361')
a='{http://schemas.android.com/apk/res/android}'
permissions={}
for label in 'ABC':
    m=ET.parse(out/(label+'.xml')).getroot()
    assert m.get('package')=='com.rupeeraiser.web'
    assert m.get(a+'versionCode')=='10' and m.get(a+'versionName')=='3.6.1'
    sdk=m.find('uses-sdk')
    assert sdk.get(a+'minSdkVersion')=='24' and sdk.get(a+'targetSdkVersion')=='36'
    app=m.find('application')
    assert (app.get(a+'debuggable')=='true')==(label=='A')
    assert app.get(a+'allowBackup')=='false' and app.get(a+'usesCleartextTraffic')=='false'
    permissions[label]={x.get(a+'name') for x in m if x.tag.startswith('uses-permission')}
    exported={x.get(a+'name'):x.get(a+'permission') for x in app if x.get(a+'exported')=='true'}
    expected={'com.rupeeraiser.web.MainActivity':None}
    if label!='C':expected['com.rupeeraiser.web.BankSms']='android.permission.BROADCAST_SMS'
    if label=='A':expected['androidx.profileinstaller.ProfileInstallReceiver']='android.permission.DUMP'
    assert exported==expected,exported
    assert [(s.get(a+'name'),s.get(a+'permission'),s.get(a+'exported')) for s in app.findall('service')]==[('com.rupeeraiser.web.BankListener','android.permission.BIND_NOTIFICATION_LISTENER_SERVICE','false')]
    cert=re.search('certificate SHA-256 digest: ([a-f0-9]+)',(out/(label+'.signature')).read_text()).group(1)
    assert cert==('3c13dc722d7a52562ac2b679ebae087ed71210bdcb44944fbfe3fdc5d8a49ec9' if label=='A' else '5f02b9f011a3a39c7af79d8d4e96e1dbd2d04cf2ce19db3dd4c018464342df74')
assert permissions['A']==permissions['B']
assert permissions['C']=={'android.permission.'+s for s in ('USE_BIOMETRIC','INTERNET','RECORD_AUDIO','RECEIVE_BOOT_COMPLETED')}|{'com.rupeeraiser.web.DYNAMIC_RECEIVER_NOT_EXPORTED_PERMISSION'}
assert permissions['B']==permissions['C']|{'android.permission.READ_SMS','android.permission.RECEIVE_SMS'}
print('Comparison passed. No device installation attempted.')
PY
