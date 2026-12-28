# Vivo installation investigation · Rupee Raiser 3.6

## Verified physical comparison · 28 December 2026

**Vivo App Store 7.40.1.1 displayed the same risk warning on all three APKs. Its reason is undisclosed.** Foreground activity and text nodes belonged to `com.vivo.appstore/com.vivo.appstore.activity.ApkOfficialInstallActivity`. This identifies the UI owner. It does not identify the scoring service. No separate Google Play Protect verdict appeared.

| APK | On-device result | Full risk details | Install action |
| --- | --- | --- | --- |
| A · personal debug | Risk detected | All five categories | Dismissed |
| B · personal release | Risk detected | All five categories | Dismissed |
| C · public release | Risk detected | All five categories | Dismissed |

The three local files were copied to Download/RR-Comparison-36 on the phone and checked by SHA-256. Each preview used Android VIEW with the same MIME type and Vivo handler. A preliminary launch reused an existing task and was excluded. The recorded runs used separate launches and matched the active intent URI against each file’s MediaStore ID. This controlled preview differs from tapping a browser or messaging download. The installed version was already 3.5 for all tests. No fresh-install or alternative store test was performed.

The following transcription applies verbatim to A, B and C. Duplicate accessibility labels have been collapsed. The initial alert, top of details and scrolled details were separately identical across all three by byte comparison. The underlying page also displayed “Possible risk detected” during the investigation. That label was not independently captured for each run.

### Alert

> Risk detected

> This app poses security risks. Installation may compromise your device, privacy, and financial data. Proceed with caution.

> To continue installing, read Risk details.

Buttons were “Cancel” and “Find similar apps”.

### Installation risk details

**Device security risk**

> This app may contain malware that can take control of your device, perform unauthorized actions, or install other apps.

**Privacy and account risk**

> This app may contain spyware or fraudulent apps that can access sensitive data such as contacts, SMS messages, passwords, and payment information, leading to privacy breaches or financial loss.

**System security risk**

> This app may modify system settings, exploit system vulnerabilities, or deploy other malware, disrupting normal device operation.

**Data security risk**

> This app may contain ransomware that can lock or encrypt data such as photos and files, rendering them inaccessible.

**Usage and experience risks**

> This app may contain adware or other malware that continuously displays intrusive ads and consumes device resources, causing excessive battery drain, overheating, and lag.

The sheet offered “I understand the risks”, “Install anyway” and “Cancel”. Neither acknowledgement nor installation was selected. The installed version remained 3.5 with lastUpdateTime 2026-12-28 09:20:07. No app was installed, updated or removed, and no protection was disabled. Local UI evidence is in evidence/vivo under A, B and C with .intent, .txt, -details.txt and -bottom.txt suffixes.

### Interpretation

- The release APKs reproduced the warning without debug signing, a debuggable app or the debug diagnostic receiver. C reproduced it without direct SMS grants, SMS receiver or SMS import implementation. None of these is necessary for the observed result.
- Signing verification proves file integrity and identity continuity. Neither local tool output nor Vivo exposed certificate trust scores, download reputation, store-listing status or a hash verdict. A different signer also receiving the warning cannot exclude reputation checks on both signers.
- The package ID, installation channel, optional notification service, microphone, launcher/share activity and shared dependencies remain common. The tests cannot isolate those factors. The warning about contacts, system changes and malware does not establish any such behavior. No related permission, confirmed malicious SDK or rule-specific finding was identified. Absence of an advisory cannot establish safety.
- Package-scoped logs, installer process diagnostic tags and the visible UI provided no reason code. Scanner cache, source trust, generic policy text and per-app detection remain possible. A false positive has not been established. No automatic changes were made to evade detection. The 3.6 hardening fixes documented in SECURITY_AUDIT.md were already present in the tested files. Preserve these hashes for vendor review.

## Baseline evidence

The owner reported an installer with possible risk, privacy and account, device, system, data and experience warnings, followed by a risk acknowledgement and an install-anyway choice. No original image file was available in the conversation. The categories do not name a malware family, package, signature or rule.

On the authorized Vivo V2025, Android 13, security patch 2023-10-01, package manager reported com.vivo.appstore as the installer of record for com.rupeeraiser.web. Registered APK handlers included Vivo App Store's ApkOfficialInstallActivity, Google Package Installer and Vivo Browser. An installer of record identifies installation provenance, not the underlying scanner. The filtered recent log search did not expose a verdict for the package. No unrelated messages, user files or databases were read.

The phone's installed base APK had the SHA-256 of the 3.5 standard release, b04f105b9f682890e701de749603f2d6476d56f230d3521bdaf6ae1d286db200. It was non-debuggable and had no READ_SMS or RECEIVE_SMS. The signing key matches both new release builds. If the reported warning occurred for this exact file, a debug certificate and direct SMS permissions cannot individually explain it. We cannot assume which APK triggered the earlier warning.

The local 3.5 personal debug baseline was separately inspected before rebuilding. SHA-256 b4633aad7bb9b667ea3cc79163f6013706487c97b61c11b92da43188204af183. It was debuggable, used the Android Debug signer and included the two SMS permissions. Version code 8, min SDK 24 and target 36 were common to both baselines.

## Controlled comparison

Same package, min SDK 24, target 36, version 3.6 code 9, shared web assets, notification listener and microphone functionality. Times below are 28 December 2026 IST.

| Build | APK under android/app/build/outputs/apk | Modified | Bytes | Debuggable | SMS |
| --- | --- | --- | ---: | --- | --- |
| A | personal/debug/app-personal-debug.apk | 09:24:41 | 23819614 | Yes | Receive and read |
| B | personal/release/app-personal-release.apk | 09:25:07 | 20116766 | No | Receive and read |
| C | standard/release/app-standard-release.apk | 09:25:34 | 20115242 | No | Neither |

These are filesystem modification times. A versus B changes signer, debugging, optimization and the AndroidX diagnostic receiver together. B versus C isolates personal SMS support as a feature group. The public APK also omits the SMS receiver, inbox read code and runtime declarations. All three retain the user-enabled notification listener. Installation source, existing signing identity, scan cache, scanner definitions and network status can affect comparisons. A conflicts with the installed release signature. Do not uninstall to complete this comparison.

| File | SHA-256 |
| --- | --- |
| A | c47b44bfc80a9e594672e5bb41081e30cf390afb00b1c7cccc74d08e1bd95c7c |
| B | 635c87fe10e201ce31f5fc35308d29fd2f5dba36866ec55e5935b2d6f1a1ae58 |
| C | f469b2d1cb2091eb80b023274b5553569c78391bf027712dd7873e65203aef3a |

Debug certificate SHA-256 is 3c13dc722d7a52562ac2b679ebae087ed71210bdcb44944fbfe3fdc5d8a49ec9. B and C use the existing release certificate 5f02b9f011a3a39c7af79d8d4e96e1dbd2d04cf2ce19db3dd4c018464342df74. No new signer was created. No key is included in the repository.

## Review path

Keep Android protections enabled. For a Vivo-branded notice, contact [Vivo support](https://www.vivo.com/in/support/) using email or live chat and request escalation to the V-Appstore or installer security review team. Provide the model, patch level, installer source, exact wording, redacted screenshot, package, version, certificate and file digest. Request the detection identifier and review process. A dedicated Vivo false-positive portal was not verified.

For an explicitly Google-branded warning, follow [Google Play Protect developer guidance](https://developers.google.com/android/play-protect/warning-dev-guidance) and its appeal link after policy review. Google describes protections for Internet-sourced packages that include SMS or notification listener capabilities in some markets. That is a plausible consideration, not evidence that Google issued this warning. The personal and public builds have not been granted Google Play approval. Never include credentials, databases or personal financial notifications in a report.

For a differently signed debug installation, export a full encrypted backup, verify it by restoring on a clean isolated device, then compare records and attachments before any migration. See [migration guide](RELEASE_SIGNING_GUIDE.md). Do not uninstall to troubleshoot a risk warning.
