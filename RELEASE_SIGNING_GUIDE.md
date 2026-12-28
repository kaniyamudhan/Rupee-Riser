# Release signing and migration

The existing PKCS12 identity was retained. No new key was generated. Certificate SHA-256 is `5f02b9f011a3a39c7af79d8d4e96e1dbd2d04cf2ce19db3dd4c018464342df74`. It matches the archived standard 3.3 release. The previous personal debug certificate is `3c13dc722d7a52562ac2b679ebae087ed71210bdcb44944fbfe3fdc5d8a49ec9`.

## Build

Use Java 21, Android SDK 36 and Node 22. Set RR_KEYSTORE and RR_PASSWORD_FILE to absolute paths outside the repository if the sibling private signing directory is unavailable. RR_ALIAS defaults to riser. Store and key use the same protected password file. Never supply passwords on the command line. Keep the directory owner-only and files mode 600. Avoid shell tracing, verbose signing logs and untrusted builds with the signing environment.

```bash
npm ci --ignore-scripts
source scripts/env.sh
scripts/release.sh
python3 tests/release-check.py
```

The release script requires both local files. Gradle alone without signing variables can still build unsigned packages. Never publish those. The verification test pins this project's release identity. Keep two encrypted offline key backups in separate secure locations. Keep the password in a separate password manager. Test recovery on an isolated machine by comparing the public certificate and verifying a test signature. Archive mapping files privately per version. Preserve the original key for updates, including Play App Signing enrollment planning.

## Migration without losing records

Android will reject an in-place update between these debug and release certificates. The actual installed certificate cannot be confirmed here. Do not clear storage or uninstall to fix a warning. If the old build cannot export, a local personal debug 3.5 build uses the prior debug certificate and can serve as an export bridge on a compatible device. Keep Play Protect enabled. Do not proceed through a block.

1. In the existing installation, sync pending items, check Smart Inbox and export **all modules** as encrypted JSON. Store two copies outside app storage and keep the passphrase safe. Version 3.5 checks encryption round-trip and reads back the Android file for integrity.
2. Restore the file into a clean, separate test device or isolated emulator using the intended release. Verify counts, balances, transfers, attachments, diary dates, habits, sessions and streak history. File integrity alone cannot verify restoration. Do not use Replace on an existing populated device for testing.
3. Stop if anything differs. Only after verification and explicit owner approval should a migration involving removal be considered. Restore the verified file, set up a new PIN, re-enable desired permissions and compare totals again. Device authentication, PIN and automatic posting consent are intentionally excluded.

No real user backup, uninstall, device migration or install was performed here.
