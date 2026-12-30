from pathlib import Path
from xml.etree import ElementTree as ET
base=Path('android/app/src')
a='{http://schemas.android.com/apk/res/android}'
manifest=ET.parse(base/'main/AndroidManifest.xml')
assert not any('SMS' in x.get(a+'name','') for x in manifest.findall('uses-permission'))
assert ET.parse(base/'personal/AndroidManifest.xml').find('uses-permission').get(a+'name')=='android.permission.RECEIVE_SMS'
services={s.get(a+'name'):s for s in manifest.findall('application/service')}
assert services['.BankListener'].get(a+'permission')=='android.permission.BIND_NOTIFICATION_LISTENER_SERVICE'
assert services['.ReminderJob'].get(a+'permission')=='android.permission.BIND_JOB_SERVICE'
widgets=manifest.findall('application/receiver')
assert len(widgets)==5
for widget in widgets:
    assert widget.find('intent-filter/action').get(a+'name')=='android.appwidget.action.APPWIDGET_UPDATE'
    meta=widget.find('meta-data').get(a+'resource')[1:]
    info=ET.parse(base/('main/res/'+meta+'.xml')).getroot()
    ET.parse(base/('main/res/'+info.get(a+'initialLayout')[1:]+'.xml'))
    assert info.get(a+'resizeMode')=='horizontal|vertical'
print('Source manifest checks passed for 5 widgets, metadata, layouts, listener and personal-only SMS')
app=manifest.find('application')
assert app.get(a+'allowBackup')=='false' and app.get(a+'usesCleartextTraffic')=='false'
assert all(w.get(a+'exported')=='false' for w in widgets)
assert services['.BankListener'].get(a+'exported')=='false'
assert ET.parse(base/'personal/AndroidManifest.xml').find('application/receiver').get(a+'permission')=='android.permission.BROADCAST_SMS'
assert all(n.get('path')=='Pictures/' for n in ET.parse(base/'main/res/xml/file_paths.xml').getroot())
pip=ET.parse(base/'main/res/xml/pip.xml').getroot()
assert pip.get(a+'targetCellWidth')==pip.get(a+'targetCellHeight')=='2'
assert int(pip.get(a+'updatePeriodMillis'))>=1800000
layout=ET.parse(base/'main/res/layout/pip.xml').getroot()
assert [node.tag for node in layout]==['TextView','TextView','ImageView','ImageView']
assert len(list((base/'main/res/drawable-nodpi').glob('rapi_*.webp')))==18
assert manifest.find('application/receiver[@'+a+'name=".Companion"]') is not None
print('Rapi registration, 2x2 proportions, refresh interval and art passed')
preview=pip.get(a+'previewImage').split('/')[-1]
assert (base/'main/res/drawable-nodpi'/(preview+'.webp')).read_bytes()[8:12]==b'WEBP'
assert [int(n.get(a+'layout_weight')) for n in layout]==[22,22,44,56]
assert any(x.get(a+'name')=='android.permission.RECORD_AUDIO' for x in manifest.findall('uses-permission'))
