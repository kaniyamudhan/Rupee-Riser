"""Inspect all merged manifests and compare signed outputs with the local production bundle."""
from pathlib import Path
from xml.etree import ElementTree as ET
import os,subprocess,hashlib,zipfile,json
build=Path('android/app/build')
tools=Path(os.environ['ANDROID_HOME'])/'build-tools/35.0.0'
a='{http://schemas.android.com/apk/res/android}'
def run(*args):
    return subprocess.check_output(args,text=True)
def verify(path):
    print(path,path.stat().st_size,hashlib.sha256(path.read_bytes()).hexdigest())
    subprocess.run(['stat','-c','%y',path],check=True)
    with zipfile.ZipFile(path) as z:
        prefix='base/' if path.suffix=='.aab' else ''
        for f in Path('dist').rglob('*'):
            if f.is_file():
                assert z.read(prefix+'assets/public/'+f.relative_to('dist').as_posix())==f.read_bytes(),f
        config=json.loads(z.read(prefix+'assets/capacitor.config.json'))
        assert config['android']['webContentsDebuggingEnabled']==False
        assert config['loggingBehavior']=='none'
        print('Native libraries', [n for n in z.namelist() if n.endswith('.so')])
        assert not any(n.endswith(('.jks','.keystore','.p12','.pass','.apk')) for n in z.namelist())
        dex=b''.join(z.read(n) for n in z.namelist() if n.endswith('.dex'))
        for name in ['Riser','BackupFile','Dictation','Reminders','Companion','BankListener','Widgets$Quick']:
            assert ('Lcom/rupeeraiser/web/'+name+';').encode() in dex,name
        for marker in [b'android.permission.READ_SMS',b'android.permission.RECEIVE_SMS',b'readRecent']:
            assert (marker in dex)==('personal' in str(path)),marker
        assert (b'Lcom/rupeeraiser/web/BankSms;' in dex)==('personal' in str(path))
expected='5f02b9f011a3a39c7af79d8d4e96e1dbd2d04cf2ce19db3dd4c018464342df74'
for flavor in ['standard','personal']:
    for mode in ['Debug','Release']:
        key=flavor+mode
        xml=next((build/'intermediates/merged_manifest'/key).glob('*/AndroidManifest.xml'))
        root=ET.parse(xml).getroot()
        app=root.find('application')
        assert (app.get(a+'debuggable')=='true')==(mode=='Debug')
        assert app.get(a+'allowBackup')==app.get(a+'usesCleartextTraffic')=='false'
        permissions={x.get(a+'name') for x in root.findall('uses-permission')}
        allowed={'android.permission.'+p for p in ['POST_NOTIFICATIONS','MODIFY_AUDIO_SETTINGS','RECORD_AUDIO','RECEIVE_BOOT_COMPLETED','INTERNET','USE_BIOMETRIC']}
        allowed.add('com.rupeeraiser.web.DYNAMIC_RECEIVER_NOT_EXPORTED_PERMISSION')
        if flavor=='personal':allowed.update(['android.permission.RECEIVE_SMS','android.permission.READ_SMS'])
        assert permissions==allowed,permissions
        for node in app:
            if node.get(a+'exported')=='true' and not node.get(a+'name').endswith('.MainActivity'):
                assert node.get(a+'permission') in {'android.permission.BROADCAST_SMS','android.permission.DUMP','android.permission.BIND_JOB_SERVICE'}
                if mode=='Release':assert node.get(a+'permission')!='android.permission.DUMP'
        print(key,'manifest OK')
    if flavor=="personal" and os.environ.get("RR_STANDARD_ONLY")=="1":continue
    apk=build/f'outputs/apk/{flavor}/release/app-{flavor}-release.apk'
    verify(apk)
    sig=run(tools/'apksigner','verify','--print-certs',apk)
    assert expected in sig
    run(tools/'zipalign','-c','4',apk)
    info=run(tools/'aapt','dump','badging',apk)
    print(info.splitlines()[0])
    for term in ["name='com.rupeeraiser.web'","versionCode='14'","versionName='4.0.0'","targetSdkVersion:'36'","application-label:'Rupee Raiser'"]:
        assert term in info,term
    assert 'application-debuggable' not in info
    assert set(x.split("'")[1] for x in info.splitlines() if x.startswith('uses-permission:'))==allowed
bundle=build/'outputs/bundle/standardRelease/app-standard-release.aab'
verify(bundle)
assert 'jar verified.' in run('jarsigner','-J-Duser.language=en','-verify',bundle)
assert expected in run('keytool','-J-Duser.language=en','-printcert','-jarfile',bundle).lower().replace(':','')
print('Release checks passed')
