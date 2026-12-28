# Android permission inventory · 3.6.1

Every optional feature starts from a user action. The phone setup sheet does not submit permission requests when displayed. Android may group grants. The user can skip setup and enter payments manually. No feature requires location, contacts, call logs, broad storage, overlays, accessibility, administration, package installation or a list of installed apps.

| Permission or capability | Variant | Why and when | Sensitivity and policy |
| --- | --- | --- | --- |
| android.permission.RECORD_AUDIO | Both | Optional microphone button or explicit setup choice. Runtime prompt | Sensitive audio. Disclose speech providers and review Data safety |
| android.permission.RECEIVE_SMS | Personal | Optional incoming alerts switch. Runtime prompt | Broad sensitive SMS access. Restricted by Play |
| android.permission.READ_SMS | Personal | User starts seven-day import. Runtime permission if needed | Reads inbox content including non-financial messages transiently. Restricted by Play |
| android.permission.RECEIVE_BOOT_COMPLETED | Both | Normal permission for widget refresh after restart | No runtime dialog. No permanent service |
| android.permission.USE_BIOMETRIC | Both | Optional device authentication. System authentication prompt | No fingerprint or face data obtained |
| android.permission.INTERNET | Both | Normal permission for optional speech model resources | Allows network access. Disclose downloads, maintain HTTPS and review endpoints |
| com.rupeeraiser.web.DYNAMIC_RECEIVER_NOT_EXPORTED_PERMISSION | Both | AndroidX signature permission protects internal broadcasts | No runtime consent. Same signer restriction |
| android.permission.BIND_NOTIFICATION_LISTENER_SERVICE | Both | System binding guard on BankListener. Separate optional Notification Access settings grant | Broad access even though parser selects packages. Requires clear disclosure, consent and independent policy review |
| android.permission.BROADCAST_SMS | Personal | Sender guard on exported SMS receiver | Only authorized broadcasters can invoke it. No sending permission |
| android.permission.DUMP | Debug | AndroidX diagnostic receiver sender guard | Release manifest removes that receiver |

The last three entries are component guards, not requested grants. Document creation and selection use user-chosen URIs. Speech recognition and default messaging intent queries are narrow package visibility declarations. There is no notification posting feature or POST_NOTIFICATIONS request. Read [Google Play SMS policy](https://support.google.com/googleplay/android-developer/answer/10208820?hl=en) before changing variants.

## 3.6.1 comparison

No unused requested permission was found in 3.5. The requested grants are unchanged in 3.6. Only personal declares READ_SMS and RECEIVE_SMS. Standard now also excludes their plugin permission declarations and inbox reader implementation at compilation. The messaging intent visibility query allows identification of the default SMS notification source. It grants no message access. Notification access alone no longer opts an installation into every supported source during setup. Existing source choices persist. Smart Inbox still offers a separate bulk selection.

Absent from A, B and C are SEND_SMS, READ_CONTACTS, READ_CALL_LOG, SYSTEM_ALERT_WINDOW, REQUEST_INSTALL_PACKAGES, MANAGE_EXTERNAL_STORAGE, QUERY_ALL_PACKAGES, WRITE_SETTINGS, location, exact alarms and broad media access. No device administrator, accessibility service, installer or always-on foreground service was found. The only declared service is the optional system-bound payment notification listener.
