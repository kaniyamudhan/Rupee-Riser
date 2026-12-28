# Truecaller payment investigation · 28 December 2026

The physical Vivo was running the standard 3.5 release. Android notification access was enabled and the system had a live binding to BankListener. Truecaller held the SMS role. Smart Inbox reported a connected listener, zero queued, three rejected, zero parsed, zero duplicates and no previous successful sync. The last candidate was at 09:39:10 IST. The Android event log showed three Truecaller package notification posts at 09:39:08.295, 09:39:09.887 and 09:39:09.892. These may be revisions of a single payment alert.

These observations support rejection before queuing. Version 3.5 does not link each rejection to an app or a specific filter. No active Truecaller notification was available for replay. The WebView UI inspection reported every checkbox as non-checkable, so the selected state could not be independently verified. No source or auto-save preferences were changed. Raw SMS and private notification content were not inspected.

## Changes in 3.6.1

- Normalize nonbreaking spacing and zero-width separators, compact Rs amounts and common INR and reference punctuation. Handle short fraud-report prompts without accepting failed payments.
- When a notification repeats the same INR amount in its headline and body, remove only the matching headline amount. Keep status and direction checks. Multiple unrelated or conflicting amounts remain excluded. Use single-message notification titles when appropriate without applying that title to multiple messages.
- Show explicit On or Off text next to each source. Diagnostics store the last rejected source package, time and broad reason locally without saving the notification body. Counters describe candidate alerts rather than distinct payments.
- A synthetic old-versus-new probe reproduced a repeated ₹1 header and a punctuated INR message with a short bank warning. The earlier parser rejected both and the new parser accepted both. This does not establish the wording of the phone's alert.

## Recovery

The standard build cannot reread SMS history. For an already dismissed alert, check the ledger first. Use Smart Inbox → Paste a payment alert to preview a redacted payment message or use manual entry. Confirm the date, account, amount and direction before saving. A newly parsed payment normally awaits review unless eligible for the separately enabled auto-save mode. A successful review does not retroactively recover discarded alerts.

The 3.6 installer comparison is historical. Its three APKs are preserved locally in evidence/vivo/36. The 3.6.1 outputs have not been installed or tested with a real payment.

## Build verification

3.6.1 code 10 uses the previous signer for the standard release. APK SHA-256 is f14f01fa201c8658bfac856689657101d0f7bb4786e9710ce36b952193f5ce71. Its location is android/app/build/outputs/apk/standard/release/app-standard-release.apk. The public release matches the installed distribution variant. No direct SMS grants are needed to use enabled notification sources.

The web tests, standalone Java parser cases, release packaging checks and three-way APK manifest comparison exercise synthetic inputs. Eleven JVM cases passed in each of the four variants. Android lint reported no errors and 36–40 warnings per variant. No installation, payment entry or change to notification permissions was performed.

## Exact redacted sample supplied for parser replay

The user supplied an SBI UPI alert with account suffix 3968, amount 1.00, debit direction, transfer wording, a 12 digit reference, a short “not you” warning and callback numbers. The alert was redacted in this report. Replay with its supplied wording against the local 3.6.1 parser returned expense 1.00, UPI, SBI, account suffix 3968 and the reference. Both Java notification entry normalization and web parsing were also covered by synthetic unit cases. This confirms parser acceptance. It does not test delivery from Truecaller or add a transaction to the user's ledger.
