> The following report covers the 3.6 comparison only. See [Truecaller investigation](TRANSACTION_DIAGNOSIS.md) for the subsequent 3.6.1 local build.

# Production readiness · Rupee Raiser 3.6 (9)

**Decision — public release review pending.** Both release APKs are signed with the existing production key and are eligible by version and certificate for an update from the inspected Vivo installation. The public build is the least privileged option. Eligibility is not an actual installation or verification of data preservation.

## Changes

The public app no longer includes the native SMS reader, SMS permission aliases or SMS receiver. Both flavors use a shared base plugin. Optional access setup leaves the source list unchanged. Select sources in Smart Inbox. The parser now rejects more sensitive content and requires additional payment evidence for message-based candidates. Less specific alerts may require manual entry. The personal app retains the incoming SMS and explicit seven-day import options. Manual, voice, CSV, supported PDF and user-initiated share entry remain available.

See the [security audit](SECURITY_AUDIT.md), [permission inventory](PERMISSION_INVENTORY.md) and [Vivo investigation with hashes and timestamps](INSTALLATION_RISK_REPORT.md).

## Verification

- Production TypeScript, Vite, PWA and Capacitor sync completed. Web output is in dist/. Signed standard bundle is android/app/build/outputs/bundle/standardRelease/app-standard-release.aab.
- The 3.6 APKs passed the independent three-way manifest and certificate comparison in scripts/compare-apks.sh. tests/release-check.py also verified packaged web content, release plugin entry points, APK alignment, absence of restricted SMS markers in the public DEX and AAB signature.
- All four Android variants passed unit tests and lint with warnings. See TEST_REPORT.md for scope.
- No signing credentials, user records, databases or backup files were uploaded. No application or security settings were changed on the Vivo. No backup of real records has been tested.

## Outstanding

The cause of the installer notice has not been established. Vivo App Store 7.40.1.1 reproduced the same warning for all three builds. Request the undisclosed reason code from Vivo before public distribution. No install action was taken. The installed 3.5 update timestamp was unchanged. Test the signed update on a backed-up device. Verify runtime permissions, biometric protection, backup round-trip with attachments, voice, delivered notifications, ₹1 payments, widgets, background power and app behavior after optimization. Complete the distribution and notification access review in PRODUCTION_RELEASE_CHECKLIST.md. A passing static check is insufficient for these gates.
