# Security and privacy

Report security issues privately through [GitHub security reporting](https://github.com/kaniyamudhan/Rupee-Riser/security/advisories/new) if enabled. Otherwise request a private contact channel from the maintainer. Never post PINs, full SMS text, account numbers, app backups, private keys or unredacted screenshots in public issues.

## What the app stores

The ledger, habits, preferences and diary live in IndexedDB. The app lock gates the interface. It does not encrypt all local records. Keep your device locked and use the encrypted backup option. Do not lose your backup passphrase.

The public Android build has no SMS receiver or SMS permissions. Android notification access is optional and broad. Rupee Raiser checks selected packages before parsing content and writes normalized candidates to an Android Keystore-backed encrypted queue. It does not authenticate the original sender. Treat suggested transactions as unverified and check them against your own statement. Auto-save is off by default. The personal source set also supports incoming SMS and an optional seven-day history import.

The Pip widget reveals activity on the launcher. Pause it from Settings if needed. Other widgets hide monetary values by default. The app blocks ordinary screenshots on Android. Screenshots in this project come from synthetic browser tests.

Core records do not require an account or a cloud backend. Optional speech recognition can use an operating-system or browser provider. Local Whisper downloads model files on first use. Network traffic is also possible when opening external feedback links.

## Install safely

Check the published SHA-256 and signing certificate before installing. Keep Play Protect enabled. Do not proceed if Android blocks the build or the signature does not match. Report the precise warning, Android version and installer source without personal information. A successful build, a dependency audit and a valid signature do not guarantee platform approval or security.
