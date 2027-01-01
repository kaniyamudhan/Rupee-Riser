<p align="center"><img src="public/logo.png" width="112" alt="Rupee Raiser"></p>
<h1 align="center">Rupee Raiser</h1>
<p align="center">A personal finance tracker, habit garden and private diary in one illustrated world.</p>
<p align="center"><a href="https://github.com/kaniyamudhan/Rupee-Riser/raw/refs/heads/main/downloads/Rupee-Raiser-4.2.0.apk"><strong>Download Android 4.2.0</strong></a> · <a href="downloads/SHA256SUMS">SHA-256</a> · <a href="docs/BUILD.md">Build locally</a> · <a href="SECURITY.md">Privacy and security</a></p>
[What changed in 4.2](CHANGELOG.md) · [Build 14 report](PRODUCTION_V1_REPORT.md) · [What changed in 4.0](docs/4.0.md) · [Rapi artwork and state mapping](MASCOT_STATE_MACHINE.md)


## Explore the app

| Life World | Financial dashboard | Habit Garden |
|:---:|:---:|:---:|
| <img src="docs/screenshots/world.png" width="255" alt="Map with eight interactive places"> | <img src="docs/v1/dashboard.png" width="255" alt="Balance, spending and financial shortcuts"> | <img src="docs/screenshots/Habit.png" width="255" alt="Rapi and an active daily streak"> |

Start in **Transactions** to record income or an expense. Visit **Habit Garden** to plan a month, **Goal Mountain** to track savings, or **Diary Cottage** to write a note. The river flows and the trees remain still. Reduced motion keeps the scene still.

- **Money** · Track accounts, transfers, category budgets and savings goals. Reorder the dashboard or hide sections you rarely use.
- **Smart Inbox** · Review supported payments. Paste alerts and import CSV or supported PDF statements under Settings → Smart Transaction Detection. Choose the account and category before confirming. A missing or ambiguous alert needs manual review.
- **Rapi** · Earn one active day for a meaningful action such as completing a habit, writing a diary entry or reviewing your finances. Opening the app and passive captures do not count.
- **Personalization** · Switch between day and night themes, and control XP and badge celebrations.
- **Local data** · Core tracking works offline. No bank login or cloud account is required. Export an encrypted backup before changing installations.

<details>
<summary>More screenshots · guided tour, reports, diary and documents</summary>
<p>
<img src="docs/screenshots/guided.png" width="30%" alt="Dashboard tour">
<img src="docs/screenshots/months.png" width="30%" alt="Month grid">
<img src="docs/screenshots/pages.png" width="30%" alt="Swipeable diary">
<img src="docs/screenshots/hub.png" width="30%" alt="Profile and Hub">
<img src="docs/screenshots/reader.png" width="30%" alt="Document viewer">
</p>
<p>
<img src="docs/screenshots/sky-night.png" width="30%" alt="Night landscape">
<img src="docs/v1/mail-review.png" width="30%" alt="Review a synthetic payment">
<img src="docs/screenshots/appearance.png" width="30%" alt="Dashboard switches and ordering">
</p>
</details>

Screenshots use synthetic data in a mobile browser. Android launcher placement and notification delivery depend on the device.

## Android installation

[Privacy policy](PRIVACY_POLICY.md) · [Security audit](SECURITY_AUDIT.md) · [Backup and migration](RELEASE_SIGNING_GUIDE.md) · [Verification](TEST_REPORT.md)


The [signed standard APK](downloads/Rupee-Raiser-4.2.0.apk) targets Android 7.0 and newer. Package **com.rupeeraiser.web**, version **4.2.0**, version code **16**. Verify the [checksum](downloads/SHA256SUMS) before installing. Keep Android security checks enabled. The standard package excludes direct SMS permissions.

**Upgrading from a debug preview?** The signed public 4.2.0 release uses the established release key. The older personal debug preview has a different signing key. Android will reject an in-place update from a differently signed preview. Do not clear storage or uninstall to resolve that message. Export a backup and verify restoration on a separate device or profile first.

1. Choose a display name. Optionally select **Open notification access**. On the Android notification access screen, choose Rupee Raiser and review the permission. Manual entry works without it.
2. In **Settings → Smart Transaction Detection**, review selected sources and verify that the listener is connected. The group includes Truecaller, Google Messages, Samsung Messages, supported payment apps and the detected default SMS app when available. Add other trusted packages individually. Some devices hide notification details.
3. In **Settings → Home screen widgets**, choose **Add Rapi to home screen** and confirm the launcher prompt. If unavailable, use the Android widget picker. Pause the tile in Settings, or long press it on your launcher to remove it.
4. Open **Habit Garden** to view active days, best streak and Rapi’s personality. The retired Daily Journey screen no longer appears. Older session records remain compatible with backups.


## Development

The web app uses React, TypeScript, Dexie and Vite. Capacitor connects it to Android notification handling, encrypted queue storage and native RemoteViews widgets.

```bash
npm ci --ignore-scripts
npm test
npm run dev
```

See [Build and verification](docs/BUILD.md) for the web bundle, Android flavors and browser tests. [Release checks](docs/VERIFICATION.md) describe the tested scope and remaining device checks.

## Copyright and license

Copyright © 2026 kaniyamudhanY. The [personal-use license](LICENSE) covers this project. Third-party components remain under their [respective licenses](docs/NOTICES.md).

## Feedback and contributions

Feedback, suggestions and proposed changes are always welcome. [Open an issue](https://github.com/kaniyamudhan/Rupee-Riser/issues/new) to share an idea or report a problem, or read the [contribution guide](CONTRIBUTING.md) before submitting a change. Please use sample data and keep personal financial information private.

## Back up and restore

Open **Settings → Security and data → Export backup**. Choose the data you want, enter a passphrase and tap **Save encrypted backup**. Keep the JSON file and passphrase separately. CSV and PDF reports are unencrypted and cannot restore your app.

Before changing devices, use **Restore backup** to open the JSON file, enter its passphrase and select **Preview backup**. Check the record counts. You can close the preview without changing any data. To import, choose the sections and confirm **Merge** to keep unrelated records. **Replace** clears the selected sections first, so make a fresh backup before using it.
