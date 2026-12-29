# Rapi on Android

The Capacitor app uses the same Dexie database as the web UI. Successful mutations call engage in their write transaction. NativeSync observes the committed event history and sends dates, best streak, latest activity time, language and personality via Riser.snapshot. LocalStore seals the snapshot and derived companion state with Android Keystore AES-GCM. Other widgets can show amounts only through a separate opt-in. Rapi renders no amounts, names, diary text or account identifiers.

Companion extends Widgets and uses RemoteViews. res/xml/pip.xml requests 2×2 cells and a 96 dp minimum on each axis, resize in either direction, previewLayout and a generated WebP for older launchers. res/layout/pip.xml allocates 22%, 22% and 56% to streak, message and face. Background corners are 24 dp. The smaller reported launcher dimension bounds the streak font. Launcher padding, font scale and OEM sizing need hardware checks.

Updates follow snapshot changes including restored history, app foreground, resizing, system date, time or timezone change, restart, app replacement, inexact non-waking alarms at time period boundaries and midnight and the 30-minute provider interval. Android can delay updates. No continuous widget animation or extra service is used. The native notification service exists for selected payment alerts only.

An immutable explicit PendingIntent targets MainActivity. The locked app renders its authentication gate before NativeSync can drain actions. Both routes use Habit Garden with the streak summary and quick actions. PipCard handles the short in-app celebration. Removing the last widget cancels its alarm.

Regenerate the picker preview with `node scripts/illustrations.mjs --preview-only`. After building both debug variants run `bash scripts/verify-companion.sh`.
