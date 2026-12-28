# Security audit · Rupee Raiser 3.5

## Installation finding

The previous 3.4 personal APK uses the Android debug certificate and requests SMS, microphone and notification listener capabilities. It targets SDK 36. The observed warning remains **unclassified**. There is no screenshot, exact message, OEM or authorized ADB device. Neither the certificate nor the permission list proves the cause or indicates a malware verdict.

| Wording or context | Interpretation and response |
| --- | --- |
| Installer asks whether a browser or file manager may install apps | Source trust control. Verify origin and signature. Keep device protections enabled |
| Unknown app, scan recommended or unverified publisher | Reputation or verification check. Let the device scan. Signing alone does not establish reputation |
| Restricted settings or sensitive access unavailable | Permission-specific restriction. Use manual entry or import. Do not work around restrictions |
| Harmful app, blocked for safety, theft or fraud message | Stop installation. Record the exact warning, installer, APK hash, phone model, OS and security patch. Determine whether the source is Google or an OEM |
| Package conflicts with existing installation | Compare application IDs, versions and certificates. Follow the migration guide without deleting records |

Follow [Google's warning and appeal guidance](https://developers.google.com/android/play-protect/warning-dev-guidance). For a confirmed erroneous Play Protect detection, review the policies, reproduce with the same package and digest, then use the developer appeal link on that page. Supply the signing fingerprint, distribution URL and a redacted screenshot. Never send private keys, backups or messages. Use the manufacturer's support process for an OEM verdict.

## Findings and changes

- Release signing was manual and the debug environment could choose a different key. Added a private-file signing workflow and pinned certificate checks. Both releases use the existing standard release identity and disable debugging. Android backup and cleartext traffic remain disabled.
- Enabled R8 and resource shrinking. Preserved plugin annotations, permission callbacks, widget, service and receiver entry points. Removed the diagnostic profile receiver in release. No bundled native .so libraries were found. No separate analytics, advertising or remote bank service was identified.
- Disabled WebView debugging and Capacitor logging. Retained file and content URL restrictions, HTTPS origin, mixed-content denial and secure window flag. Added a production CSP, bounded incoming text, discarded incoming intent extras before bridge startup and restricted navigation actions. External text sharing requires confirmation after the app lock and only creates an inbox candidate. No arbitrary URL routes are declared.
- Five non-exported widgets use explicit immutable intents. The launcher is exported. Only personal adds a system-guarded exported SMS receiver. The notification service requires system binding. FileProvider is non-exported and limited to app-specific Pictures. The default messaging and speech queries do not enumerate installed apps.
- Hardened filtering of authentication phrases and long inputs. Queue records contain normalized fields protected with Keystore AES-GCM. The app cannot guarantee perfect classification of arbitrary messages. No raw message archive is implemented. Disable tracking if unsure.
- Fixed lingering speech capture and stopped recorder tracks on cancellation. Backup export previously permitted plaintext JSON and relied on browser downloads. New exports require encryption, decrypt for comparison and use a user-selected Android document with readback verification. Old plain backups remain importable. Reports are still plaintext.
- Authentication state and opt-ins are excluded from backup preferences. PIN recovery requires verification or explicit data erasure. Dexie data is locally stored without whole-database encryption. A compromised device or unlocked browser profile remains a risk.

## Dependencies and limitations

See [inventory](docs/DEPENDENCY_INVENTORY.txt). npm audit returned zero advisories. OSV returned no matches for 50 resolved public Maven coordinates. Only dependency metadata was queried. These checks cannot detect all threats. No APK or private records were uploaded for scanning. No dedicated malware scanner was available. Lint flags available upgrades for Gradle, appcompat, coordinatorlayout and profileinstaller. Gradle 9 compatibility and deprecated notification extras access require follow-up.

Optional Whisper loads external model resources. Browser and OS speech services may use network processing. The production CSP limits connections to local origin, Hugging Face domains and jsDelivr. Review dynamic downloads, provider behavior and disclosure on real hardware. Static review and simulated tests are not comprehensive runtime traffic analysis.
