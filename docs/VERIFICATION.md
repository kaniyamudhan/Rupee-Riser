# Android 4.1 release checks

The published APK is the non-debuggable standard build. Its SHA-256 is in [SHA256SUMS](../downloads/SHA256SUMS). The signing certificate SHA-256 is `5f02b9f011a3a39c7af79d8d4e96e1dbd2d04cf2ce19db3dd4c018464342df74`.

```bash
cd downloads
sha256sum -c SHA256SUMS
apksigner verify --print-certs Rupee-Raiser-4.1.0.apk
zipalign -c 4 Rupee-Raiser-4.1.0.apk
```

## Historical results from version 3.3

| Check | Result |
|---|---|
| TypeScript, unit tests and production web build | Passed |
| Browser interaction, dashboard persistence and reduced motion | Passed |
| Offline reload, legacy PIN migration and encrypted restore | Passed |
| Synthetic ₹1 payment replay from five sources | One ledger entry |
| Standalone Java parser | 72 cases passed |
| Android personal debug and standard release | Assembled and signed locally |
| JVM tests and source manifest checks | Passed |
| Standard release lint | 0 errors, 38 warnings |
| Personal debug lint | 0 errors, 36 warnings |
| Full npm audit at build time | 0 reported advisories |
| APK signature, alignment and bundled web assets | Verified |

No device or emulator was attached during this run. The Android installer warning, live alerts, device biometrics, voice model download, widget appearance, gestures and battery restrictions still need device testing. A clean dependency report is not a penetration test or a malware verdict.
