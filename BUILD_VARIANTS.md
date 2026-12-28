# Rupee Raiser 3.5 · code 8

All Android builds use com.rupeeraiser.web, min SDK 24 and target SDK 36. The shared app includes Pip and four other widgets, local financial storage, Android speech and backup integration. The same ID prevents side-by-side installation. Keep the intended distribution track consistent. Both releases share a key and version. Changing flavors can change tracking capability.

| Output relative to android/app/build/outputs | Use |
| --- | --- |
| apk/personal/release/app-personal-release.apk | Private signed APK with optional SMS receiver and seven-day read |
| apk/standard/release/app-standard-release.apk | Signed public candidate with no restricted SMS permissions or receiver |
| bundle/standardRelease/app-standard-release.aab | Signed standard upload candidate. Requires Play review |
| apk/personal/debug/app-personal-debug.apk | Development and compatible backup migration only |
| apk/standard/debug/app-standard-debug.apk | Development without SMS |
| Project dist/ | Web application and PWA. No native grants |

Both Android variants retain user-enabled notification access, reviewed separately from SMS. Manual and voice entry, CSV mapping, shared text review, local categorization and a limited text PDF reader provide alternatives. PDF input is capped at 2 MB and 40 pages. Use ISO date, merchant without digits and signed amount per line. Scans, passwords and other layouts require CSV. Compare every row with the statement.

The signed standard APK follows the repository's existing downloads convention. Personal builds, signing material, debug packages and AAB stay local.
