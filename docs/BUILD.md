# Build and verify

Use Node 22.14 or newer on the Node 22 line, Java 21 and the Android SDK with platform 36 and build tools 35.0.0. Use a fresh checkout. Android requires a local SDK path and the Gradle wrapper. Install dependencies before Capacitor sync.

```bash
npm ci --ignore-scripts
npm run typecheck
npm test
npm audit
npm run build
npm run dev
```

The production web output is in `dist/`. Serve it over HTTPS or localhost. Run these browser tests on Linux x86-64 with the Vite dev server stopped.

```bash
mkdir -p evidence
PLAYWRIGHT_BROWSERS_PATH="$PWD/node_modules/.browser" npx playwright-core install chromium --only-shell
npm run test:browser
npm run test:production
node tests/garden.mjs
node tests/polish.mjs
```

## Android

```bash
npm run android:sync
python3 tests/native-check.py
cd android
./gradlew :app:testStandardReleaseUnitTest :app:testPersonalDebugUnitTest :app:lintStandardRelease :app:lintPersonalDebug --console=plain
./gradlew :app:assembleStandardRelease :app:assemblePersonalDebug --console=plain
```

Gradle selects the SMS capability by source set. Standard release produces an unsigned APK under `android/app/build/outputs/apk/standard/release/`. Sign your own local build with your own Android key outside the repository. Never commit the key or its password. Personal debug includes the restricted SMS permissions. A locally signed build cannot update another signer's installation. Preserve backups and use a separate test profile or device.

## Device acceptance

- Decline the initial payment setup and check manual entry. Then enable all supported sources in Smart Inbox. Check notification authorization and listener connection separately. Disable a source and verify it stays disabled after restart.
- Try synthetic parser samples before using real messages. Check unresolved items and compare duplicates across payment apps. Verify one confirmed ledger entry and the correct dashboard balance.
- Pin Pip from Settings or the launcher. Resize to 2×2, 4×2 and 4×4. Check streak changes, PIN-protected actions, pause and resume, midnight and reboot.
- Test the launcher icon on round and squircle masks. Check WebView input focus, image preview zoom and the keyboard. Verify motion stops with reduced motion enabled.
- Restore an encrypted backup into a test profile and check old records. The Daily Journey screen has been retired. Historical sessions are preserved for backup compatibility.
