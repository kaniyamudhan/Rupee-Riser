# Rupee Raiser 4.2.0 · Android build 16

- Open the menu from any section. A short tour points to controls on the map. The dashboard icon and landscape follow the same local time.
- Swipe left or right across the diary paper to change days. Entries save before the page turns. Use the date field to jump directly to a day.
- Pull down on the top handle to dismiss document previews, Profile & Hub and Quick Actions.
- Reports show a 12-month grid with per-month amounts. Tap a month or year to update the charts.
- Find Rapi under Settings → Home screen widgets. The widget uses the system font and calendars follow the app theme.
- Removed recurring bills and their reminders. Existing schedules remain available in backups as archived data. Monthly budgets are unchanged.

# Rupee Raiser 4.1.0 · Android build 15

- Start with a skippable tour, monthly income and spending above the map, and a Back button on detail pages.
- Dictate an expense or income, review the amount and category, then confirm. Try “Spent fifty on tea” or “Salary credited ₹25,000”. Diary dictation inserts the result at the cursor.
- Choose a suggested question in Money insights. Track recurring bills separately from monthly spending limits.
- Change habits with the checkbox. Rapid repeated taps are ignored while the change settles.
- Choose notification, microphone and payment detection access during setup. Send a test reminder from Settings. When no payment alert arrives, use Voice & text or reconcile a statement in Settings.
- Enter a backup passphrase of at least 12 characters. Keep it for restoration.

The public Android build excludes direct SMS permissions. The separate personal build offers optional bank SMS access.

# Rupee Raiser 4.0.0

[Upgrade notes and verification](docs/4.0.md) cover payment deduplication, account selection, interactive reports, tracking diagnostics and the 16 Rapi poses.

# Rupee Raiser 3.5

Signed personal and standard releases, standard Android bundle, optimized builds, permission and component hardening, encrypted Android document export with readback, local text PDF import, payment sharing and updated privacy controls. See SECURITY_AUDIT.md and TEST_REPORT.md.

# Rupee Riser 3.4 · personal preview

The existing 3.4 working tree includes the stationary valley with wind and water, illustrated selection for nine ledger types, debt-aware balances, diary speech and date isolation, legacy wellness retention, shared calendar controls, sessions, saved activity history and the compact Pip design.

This pass added a first-run permissions sheet after onboarding or unlock. It replaces the onboarding alerts checkbox. Microphone approval does not start recording. Personal builds can request incoming SMS separately. Android Notification Access uses the system settings screen. Smart Inbox supports selecting a banking app on compatible phones, confirming its package or entering it manually.

Other fixes include a currency-neutral map icon, a missing launcher preview, 20/20/60 widget layout, sizing from both launcher dimensions, fewer duplicate provider refreshes, continuous civil-day message rotation, verification of both current APKs and restoration of the previous debug signing identity.

Files edited in this pass include the following.

- src/App.tsx, src/components/Native.tsx, src/components/OnboardingModal.tsx, src/pages/World.tsx, src/polish.css
- android/app/src/main/java/com/rupeeraiser/web/{Companion,PipState,Riser}.java
- android/app/src/main/res/layout/pip.xml and drawable-nodpi/companion_preview.webp
- android/app/src/test/java/com/rupeeraiser/web/PersonalityTest.java
- tests/browser.mjs, tests/native-check.py, tests/phone-setup.mjs
- scripts/env.sh, scripts/illustrations.mjs, scripts/verify-companion.sh
- CHANGELOG.md, WIDGET_ARCHITECTURE.md, MASCOT_STATE_MACHINE.md, TEST_REPORT.md and PRODUCTION_READINESS_REPORT.md

The production bundle, Android web assets, debug builds and browser evidence were regenerated. No user database was opened or reset.
