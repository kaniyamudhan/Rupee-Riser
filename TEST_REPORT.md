# 3.6 verification · 28 December 2026

- npm test, source manifest checks and 72 standalone Java parser cases passed.
- Chromium PDF, simulated phone permissions, browser integration, polish, garden and production PWA suites exited successfully. The browser suite includes synthetic ₹1 replay, PIN/recovery, encrypted restore, diary and ledger checks. New setup tests assert that opening notification settings does not enable the full source list.
- Gradle assembled personal and standard debug and release APKs and a standard release AAB. Each of four variants ran 10 JVM cases with no failures or skips, including the scaffold case. New coverage checks authentication phrases and chat filtering.
- Lint had zero errors. Personal debug had 36 warnings, standard debug 38 and both releases 40 each. Gradle deprecation, API, dependency and resource warnings remain.
- npm audit and OSV lookup of 50 Maven coordinates returned no reported matches. This is not a malware clearance.
- apkanalyzer, aapt, apksigner, zipalign, jarsigner, tests/release-check.py and scripts/verify-companion.sh checks passed. No embedded native .so libraries were found in the release artifacts.
- Physical Vivo V2025 previews reproduced identical warning and details text for all three verified files. The installed version and update time were unchanged. No runtime test of a new APK was authorized.
- Physical diagnostics and remaining limitations are recorded in INSTALLATION_RISK_REPORT.md. Synthetic tests do not establish real payment delivery or installer acceptance.

# Release verification · 28 December 2026

| Executed | Result |
| --- | --- |
| npm test and python3 tests/native-check.py | Passed including parser exclusions, encrypted backup, scheduling, engagement, SMS separation and widget metadata |
| TypeScript, Vite, PWA and Capacitor sync | Passed. Production output in dist/. Large optional JS chunks remain |
| Browser and production tests | Passed responsive flows, calendar, voice simulation, ledger, synthetic ₹1 replay, PIN lock and recovery, encrypted restore, migration and offline reload |
| Additional Chromium suites | PDF extraction, simulated Android permissions, garden and polish flows passed |
| Dependency checks | npm audit zero advisories and OSV zero matches for 50 Maven coordinates |
| Gradle unit tests | 9 per release variant including a scaffold case, no failures or skips |
| Android release lint | Both variants 0 errors and 40 warnings each. Includes older API attributes, resource, version and icon warnings |
| Gradle build | Both optimized releases, public AAB and both debug APKs assembled |
| python3 tests/release-check.py | Four merged manifests checked. Both APKs verified by apksigner, aapt and zipalign. AAB verified by jarsigner and keytool. Web assets matched dist. Plugin entry points present in DEX |
| bash scripts/verify-companion.sh | Passed debug signature, packaged widget, listener, variant separation and web assets |

## Signed artifacts

All times are IST on 28 December 2026. See BUILD_VARIANTS.md for complete paths.

| Artifact | Time | Bytes | SHA-256 |
| --- | --- | --- | --- |
| Standard APK | 09:13:55 | 20115870 | b04f105b9f682890e701de749603f2d6476d56f230d3521bdaf6ae1d286db200 |
| Personal APK | 09:13:37 | 20116390 | 88e66c0c007464c281f7570013f25e3b670b9df62b4f4d19ea5448a734b7a665 |
| Standard AAB | 09:13:56 | 20591106 | 34fc2e9f1325db66731d72fb77f3e05858b91248dc537c5383b61e65b83edb05 |

No connected device or emulator. No real permission prompts, signed APK installation, upgrade, Android backup, biometric, alert, launcher or Play Protect tests. JVM tests run before optimization. Packaged checks do not replace runtime tests of optimized code. No web lint script exists.

## Published 3.6.1 standard APK

- `downloads/Rupee-Raiser-3.6.1.apk`, version code 10.
- Built 28 December 2026 09:46 IST, 20,115,950 bytes.
- SHA-256 `f14f01fa201c8658bfac856689657101d0f7bb4786e9710ce36b952193f5ce71`.
- Existing release signer verified. Android 13 Vivo testing confirms Vivo App Store displays its risk warning for this APK. No installation was performed.
