# Rupee Raiser V1 production refinement

**Signed standard candidate • December 30, 2026**
Physical Android acceptance remains outstanding. No phone was modified. The user can select the personal-use Midorima font locally.

## Workspace and release

Repository `Rupee-Riser`. The pre-edit checkpoint is `checkpoint/production-v1-1798594850` at `3fc72e5e727c3292b7f6435f9bfc64940092f706`. The older Projects copy was untouched. The existing Android toolchain resolves through a shared workspace cache under money-manager.

| Item | Verified result |
|---|---|
| Public package | com.rupeeraiser.web • 4.0.0 • code 14, previously 13 • min API 24, target 36 |
| APK | [Signed standard APK](downloads/Rupee-Raiser-4.0.0.apk) • 21,105,348 bytes • 2026-12-30 07:50:59.687652994 IST |
| APK SHA-256 | `0a04f9c3842596ea78a7e8c3de10832a884bc2886b673dd611e1177b56ee0bbf` |
| Signature | apksigner verified v2. Certificate SHA-256 `5f02b9f011a3a39c7af79d8d4e96e1dbd2d04cf2ce19db3dd4c018464342df74` matches the prior public release. zipalign passed. |
| Bundle | Signed standard AAB (local artifact) • jarsigner and certificate checks passed |
| Web | Web ZIP (local artifact) • dist/ • [APK checksums](downloads/SHA256SUMS) |

The 4.0.0 download now uses code 14. A debug-signed install has a different identity. Never uninstall or clear storage to resolve a mismatch. Verify an encrypted backup and the installed certificate first. Build outputs and local logs are ignored by Git.

## Requirement status

Verified items refer to the scope of the checks below. Browser simulations cannot establish physical device behavior.

| # | Status | Evidence and limits |
|---|---|---|
| 1 | Implemented and verified | Removed social invites, profile selection and upload, gift claims and modal, and garden promotion. Existing avatar, reward and streak records remain readable. Monthly copy and editing passed. |
| 2 | Implemented and verified | Six expandable groups, account and budget navigation, detection history and settings, notifications, PIN, data and release information. Device authentication is chosen during PIN configuration. |
| 3 | Implemented and verified | Two-row grid, bounded filename, retained suffix, file details, size and separate actions. Narrow, landscape and Unicode checks passed. |
| 4 | Implemented and verified | PDF.js page rendering, bounded pointer transforms, focal pinch, double tap, fit, reset and navigation passed Chromium tests. Android file export still needs hardware testing. |
| 5 | Implemented but not device-verified | Offline-only native first attempt, actionable callbacks, optional network speech and local English Whisper. Date-bound edit and insertion tested with simulated recognition. |
| 6 | Partially implemented | Independent payments, totals, history, status labels, account choice, matching expense links, mark-only default and explicit creation. Legacy records only retain the last known paid month. Editing a schedule can change how older months are projected. Deleting it removes its embedded history, while ledger transactions remain. |
| 7 | Implemented but not device-verified | Five channels, stable IDs, private content, persisted JobScheduler, daily deduplication and route allowlist behind the existing lock. |
| 8 | Partially implemented | Checks unpaid dates at 3 and 1 days before, on the date and 2 days after. Several bills share a daily reminder. A posted alert may still be relevant to another bill. |
| 9 | Implemented but not device-verified | Persistent random local windows, three slots, no reminder after activity or completion, setup prompt on day 5. |
| 10 | Implemented but not device-verified | Day 1 and 3 planning checks at or after 07:30, respecting quiet hours, existing category limits, schedules, monthly habits and contribution records. |
| 11 | Implemented and verified | Drawer dots derive from Dexie. Opening a destination does not resolve a task. The world retains its inbox count. |
| 12 | Implemented and verified | Distinct local activity dates, carried best streak and retained history. Saves count once per day. Deleting an item does not undo the historical action. No credit for opening. |
| 13 | Partially implemented | 128 questions checked. Local calculations cover core intents and follow-ups. English phrase and entity recognition is bounded. Custom ranges use ISO dates. Arbitrary combinations, ambiguous account names, mixed currencies and historical budget revisions need further coverage. |
| 14 | Partially implemented | Review, confirm and reject with editable fields, actual eligible accounts and local rejection state. Shows a sanitized payment summary because raw notification bodies are discarded. Ambiguous duplicates require review. |
| 15 | Partially implemented | 18 available illustrations, eight palettes, artistic vector flame, English messages and no checkmark. Two new generated poses. Some requested moods reuse artwork. The Midorima picker passed a simulated import and reset. The seasonal preference switch and physical launcher acceptance are outstanding. |
| 16 | Implemented and verified | Read-only overview, balance, net flow, goal contributions, limits, categories, trends, pending bills and detail links. 60 report switches and reset tested. |
| 17 | Implemented but not device-verified | Local Dexie, offline PWA reload, encrypted backup round trip, Keystore-protected native queue and snapshots. Optional downloads and speech providers need connectivity. |
| 18 | Implemented and verified | Merged manifests for all four variants and public APK inspected. Permission list below. |
| 19 | Implemented but not device-verified | Optional mic, separate listener consent, source selection, detection toggle, diagnostics and posting permission. Simulated denial and setup passed. |
| 20 | Partially implemented | Simplified dashboard, settings, vault, bill and inbox surfaces. Some secondary screens still have instructional text. A full accessibility and visual audit remains. |
| 21 | Partially implemented | Web, synthetic upgrade, scheduling, Android JVM, build and signing checks passed. Hardware, OEM, instrumentation, real speech, Android airplane mode and long-duration tests remain. |
| 22 | Implemented and verified | Signed standard APK and AAB, web build and ZIP. APK content compared against dist. No debug or personal APK distributed. |
| 23 | Implemented and verified | This report includes artifacts, limitations and synthetic screenshots. |

## Architecture and risk notes

React, TypeScript and Vite remain on Dexie schema 4. No destructive upgrade runs. Optional anchor, interval and per-occurrence payment fields travel with the recurring bill in backups. Ledger mutation and payment state share a Dexie write transaction. Payment links reject already linked expenses. Streak activity and legacy best values stay in their existing stores. Local IndexedDB records and vault blobs have no app-level encryption at rest. PIN controls UI access. Password backups use PBKDF2 and AES-GCM. CSV, PDF and individually exported files are unencrypted.

Insights normalize text, resolve dates and named entities, and build a typed intent with current and previous ranges, account, category and comparison. The in-memory context lasts for the current screen. Calculations filter live local records without generated SQL, a model or a network request. Financial answers use local currency formatting. Trend and comparison behavior is deterministic. Unsupported phrasing can still be misclassified.

Native speech previously fell through to system recognition when on-device support was missing. A granted microphone never guaranteed an installed language model. The bridge now distinguishes unavailable services, language errors, busy audio and denial. WebView capture also needs the audio-settings grant checked by Capacitor. Optional English Whisper uses the existing Transformers dependency with first-use downloads and a 30-second diary limit. No raw recording is saved by the app. The [Vosk model catalog](https://alphacephei.com/vosk/models) lists a 36 MB Apache 2.0 Indian English model, 49.05% WER on NPTEL Pure and roughly 300 MB typical small-model runtime memory. A second inference runtime was deferred. Neither model was benchmarked on the Vivo.

The native reminder bridge receives an encrypted rolling 90-day plan from the unlocked app, refreshed as covered records change. A persisted 15-minute JobScheduler job checks local time and the latest plan. Android may defer or suppress work. Reopen within 90 days to renew the projection. A terminated app cannot mirror writes that failed to sync. Default quiet hours are 22:00–07:00. Five posts per day and at least 15 minutes between posts limit frequency. No FCM or exact alarm permission. Smart Inbox, Bills, Habits, Monthly Planning and Achievements have separate channels. The existing widget uses inexact alarms for day segments and listens for boot, updates and clock changes.

Rapi uses the 16 approved WebPs plus new laughing and surprised variants generated from rapi_1. The launcher uses fitCenter and deterministic local day, segment, activity, best, style and weekend choices. State IDs are persisted. Amount and goal display for other optional widgets uses a separate encrypted snapshot. The free [Midorima listing](https://www.dafont.com/midorima.font) restricts use to personal projects. Select Midorima-PersonalUse-Regular.ttf through Settings → Personalization → Rapi widget font. The Android picker checks the supplied file fingerprint, saves it in private no-backup storage and refreshes all instances with an accessible rendered heading. Reset deletes that copy. No personal-use font bytes were found in the APK, AAB or web ZIP.

## Android permission audit

| Public permission | Purpose |
|---|---|
| RECORD_AUDIO | Optional diary and voice entry |
| MODIFY_AUDIO_SETTINGS | Capacitor WebView audio capture checks this alongside microphone access |
| POST_NOTIFICATIONS | Optional local alerts on Android 13+ |
| RECEIVE_BOOT_COMPLETED | Persisted job and widget recovery |
| USE_BIOMETRIC | Optional strong biometric or device credential unlock |
| INTERNET | Optional Whisper model/runtime downloads and WebView networking |
| com.rupeeraiser.web.DYNAMIC_RECEIVER_NOT_EXPORTED_PERMISSION | AndroidX signature-level receiver guard |

MainActivity is an exported launcher and incoming plain-text target. It sanitizes intents. The exported job service requires BIND_JOB_SERVICE. The notification listener requires BIND_NOTIFICATION_LISTENER_SERVICE and explicit system access. The listener, FileProvider and widget receivers are non-exported. Only user-selected sources reach parsing. Redaction, hidden notifications and ambiguous content can prevent detection. Use manual records or statement import. Capacitor handles file inputs and the Android system document creator handles encrypted backups and vault downloads. No broad storage, direct SMS, contacts, call log, phone state, overlay, accessibility, camera, location or install permission in the public APK. The separate private personal manifest retains READ_SMS and RECEIVE_SMS. App backup, cleartext, WebView debugging and Capacitor logging are off in release.

## Validation and remaining sign-off

ESLint, TypeScript, npm test, browser, production PWA migration and offline, garden, polish, report reliability, phone setup simulation, PDF extraction and viewer tests passed. Synthetic viewport checks included 320, 390, 720 landscape and 1280 widths. The viewer suite used a 3800 × 5000 image, corrupt image and PDF inputs, multipage PDFs, gesture injection and pan bounds. Mocked Android checks covered both flavors, completed habits, a paid December bill, a pending January bill, and an already configured month. Browser tests covered PIN lock, recovery, throttling, five-source replay, concurrent confirmation and encrypted restore.

Android release JVM suites passed for both flavors, 13 tests each including the template smoke test. Standard release lint had 0 errors and 61 warnings, including compatibility attributes, resource and dependency warnings. Vite reported a large dynamically loaded Transformers chunk. The source manifest checks and standard-only release verifier passed. Local logs are in evidence/v1-*.log and evidence/font-*.log. Build 13 reran web lint, unit tests, compilation, simulated Android setup, font selection and reset, Android release unit tests, lint and artifact verification. Other browser results above are from build 12. ADB listed no device. No installation or instrumentation was attempted. Actual notification delivery, deep links on a locked handset, microphone and offline model support, file picker results, launcher clipping, upgrade over the installed build and real-device performance remain unverified.

## Screenshots

Synthetic Chromium sessions, with no user financial data.

| Settings | Dashboard | Recurring bills |
|---|---|---|
| ![Settings](docs/v1/v1-settings.png) | ![Dashboard](docs/v1/dashboard.png) | ![Bills](docs/v1/v1-bills.png) |
| Vault | PDF preview | Insights |
| ![Vault](docs/v1/v1-vault.png) | ![Preview](docs/v1/v1-preview.png) | ![Insights](docs/v1/insights.png) |

[Smart Inbox review](docs/v1/mail-review.png)

## Build 14 export and restore

Checkpoint `checkpoint/before-export-1798596814`. Backup reads now use a consistent database snapshot. Android uses the system document picker, bounded transfers and read-back verification for encrypted exports. CSV and print reports are unencrypted. Restore previews show available sections and default to Merge. A failed database write rolls back the import. No database version change was needed.

Build 14 passed lint, type checking, web unit, browser, offline production, native manifest, Android JVM and signed release checks. Android lint reported 61 warnings and zero errors. `npm run test:backup` passed in Chromium and with a simulated Android bridge using synthetic data, including a 1 MiB plus one byte document, wrong passphrase retry, Unicode diary, selective budget restore and rollback after a failed import. ADB listed no devices. Physical picker, provider read-back, PIN return and print behavior remain unverified. Large backups still need memory for the complete JSON and encryption.
