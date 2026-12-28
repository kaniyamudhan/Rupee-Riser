#!/usr/bin/env bash
set -eu
cd "$(dirname "$0")/.."
source scripts/env.sh
export RR_KEYSTORE="${RR_KEYSTORE:-$PWD/../.release-signing/rupee-riser.p12}"
export RR_PASSWORD_FILE="${RR_PASSWORD_FILE:-$PWD/../.release-signing/signing.pass}"
test -r "$RR_KEYSTORE" && test -r "$RR_PASSWORD_FILE" || { echo 'Missing release signing files' >&2; exit 1; }
npm run android:sync
cd android
./gradlew :app:assemblePersonalRelease :app:assembleStandardRelease :app:bundleStandardRelease :app:testPersonalReleaseUnitTest :app:testStandardReleaseUnitTest :app:lintPersonalRelease :app:lintStandardRelease :app:assemblePersonalDebug :app:assembleStandardDebug :app:lintPersonalDebug :app:lintStandardDebug :app:testPersonalDebugUnitTest :app:testStandardDebugUnitTest :app:processPersonalDebugMainManifest :app:processStandardDebugMainManifest --console=plain "$@"
