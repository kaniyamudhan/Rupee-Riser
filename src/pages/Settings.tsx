import {ReminderPreferences} from '../components/Reminders'
import Inbox from './Inbox'
import type {AppPage} from '../App'
import {FilePicker} from '../components/FilePicker'

import {SymbolIcon} from '../components/Symbol'
import {DashboardOptions} from '../components/DashboardOptions'
import {unseal} from '../lib/envelope'
import {android,native,WidgetSettings} from '../components/Native'
import {confirmAction} from '../lib/dialog'
import {selectAndroidBackup,getSelection,setSelection,subscribeBackup} from '../lib/fileTransfer'
import { useState,useSyncExternalStore } from 'react'
import { Sheet } from '../components/Sheet'
import { useAppSettings } from '../theme'
import { useCategories } from '../data/useLive'
import { addCategory, deleteCategory, updateCategory, wipeAll } from '../data/mutations'
import {
  downloadSelectiveBackup,
  generateAndPrintPdfReport,
  downloadCSV,
  inspectBackupJSON,
  restoreSelectiveBackup,
  type RestorePreview,
  type BackupModuleId,
  BACKUP_MODULE_NAMES,
  ALL_BACKUP_MODULES
} from '../lib/backup'
import { buildDefaultCategories } from '../data/defaults'
import { db } from '../db'
import { useToast } from '../components/toast'
import { PinSetupModal } from '../components/PinSetupModal'
import type { Category, CategoryKind } from '../types'

const CURRENCIES = [
  'INR',
  'USD',
  'EUR',
  'GBP',
  'AED',
  'SGD',
  'AUD',
  'CAD',
  'JPY',
  'CHF',
  'BRL',
  'CNY',
  'ZAR'
]

export function Settings({ go,onPinConfigured }: {go:(p:AppPage)=>void; onPinConfigured?: () => void }) {
  const { settings, update } = useAppSettings()
  const categories = useCategories()
  const toast = useToast()

  const [catSheet, setCatSheet] = useState<Category | 'new' | null>(null)
  const [feedbackOpen, setFeedbackOpen] = useState(false)
  const [feedbackText, setFeedbackText] = useState('')
  const [disable,setDisable]=useState(false)
  const [pinSetupOpen, setPinSetupOpen] = useState(false)

  // Selective Export dialog state
  const [exportModalOpen, setExportModalOpen] = useState(false)
  const [exportFormats, setExportFormats] = useState<{ json: boolean; pdf: boolean }>({
    json: true,
    pdf: false
  })
  const [exportSelected, setExportSelected] = useState<Record<BackupModuleId, boolean>>(() => {
    const init: Record<string, boolean> = {}
    for (const m of ALL_BACKUP_MODULES) init[m] = true
    return init as Record<BackupModuleId, boolean>
  })

  // Selective Restore workflow state
  const [pendingBackupText, setPendingBackupText] = useState<string | null>(null)
  const [backupPreview, setBackupPreview] = useState<RestorePreview | null>(null)
  const [restoreSelected, setRestoreSelected] = useState<Record<BackupModuleId, boolean>>(() => {
    const init: Record<string, boolean> = {}
    for (const m of ALL_BACKUP_MODULES) init[m] = true
    return init as Record<BackupModuleId, boolean>
  })
  const [restoreMode, setRestoreMode] = useState<'replace' | 'merge'>('merge')
  const [password,pass]=useState('')
  const [isRestoring, setIsRestoring] = useState(false)


  const selected=useSyncExternalStore(subscribeBackup,getSelection)
  const [busy,work]=useState(false)
  const [issue,showIssue]=useState('')
  const [unlock,key]=useState('')
  const [status,report]=useState('')
  const [encrypted,protect]=useState(false)
  function closeRestore(){
    if(busy||isRestoring)return
    setSelection(null);setPendingBackupText(null);setBackupPreview(null)
    showIssue('');key('');protect(false)
  }
  function closeExport(){
    if(!busy){pass('');showIssue('');setExportModalOpen(false)}
  }
  async function selectBackup(read:()=>Promise<string>){
    showIssue('');report('');key('');work(true)
    try{
      const raw=(await read()).trim()
      if(!raw.startsWith('{'))throw Error('Choose a JSON backup. CSV and PDF reports cannot be restored.')
      const data=JSON.parse(raw)
      if(!data.envelope)inspectBackupJSON(raw)
      protect(!!data.envelope)
      setSelection(raw)
    }catch(e){
      const message=e instanceof SyntaxError?'Incomplete or invalid JSON backup.':e instanceof Error?e.message:'Could not read backup.'
      report(message);toast.show(message)
    }finally{work(false)}
  }
  async function onFile(e: React.ChangeEvent<HTMLInputElement>) {
    const file=e.target.files?.[0]
    e.target.value=''
    if(file)await selectBackup(()=>file.text())
  }
  async function previewFile(){
    if(!selected||busy)return
    work(true);showIssue('')
    try{
      const text=await unseal(selected,unlock)
      const preview=inspectBackupJSON(text)
      key('');setSelection(null);setPendingBackupText(text);setBackupPreview(preview)
      setRestoreMode('merge')
      setRestoreSelected(Object.fromEntries(ALL_BACKUP_MODULES.map(m=>[m,preview.availableModules.includes(m)])) as Record<BackupModuleId,boolean>)
    }catch(e){showIssue(e instanceof Error?e.message:'Cannot open backup.')}
    finally{work(false)}
  }
  async function exportCSV(type:Parameters<typeof downloadCSV>[0]){
    if(busy)return
    work(true);report('')
    try{
      await downloadCSV(type)
      report(android?'CSV saved.':'CSV download requested.')
    }catch(e){report(e instanceof Error?e.message:'Unable to export CSV.')}
    finally{work(false)}
  }

  async function handleConfirmRestore() {
    if (!pendingBackupText||isRestoring) return
    showIssue('')
    const chosenModules = ALL_BACKUP_MODULES.filter((m) => restoreSelected[m])
    if (chosenModules.length === 0) {
      toast.show('Please select at least one module to restore.')
      return
    }

    if(restoreMode==='replace'&&!await confirmAction('Replace the selected local records with the backup?',true))return
    setIsRestoring(true)
    try {
      const res = await restoreSelectiveBackup(pendingBackupText, chosenModules, restoreMode)
      if(chosenModules.includes('settings'))await update({})
      report(res.message)
      toast.show(res.message)
      setPendingBackupText(null)
      setBackupPreview(null)
    } catch (err) {
      showIssue(err instanceof Error ? err.message : 'Restore failed')
    } finally {
      setIsRestoring(false)
    }
  }

  async function handleTriggerExport() {
    if(busy)return
    const chosenModules = ALL_BACKUP_MODULES.filter((m) => exportSelected[m])
    if (chosenModules.length === 0) {
      toast.show('Please select at least one module to export.')
      return
    }
    if (!exportFormats.json && !exportFormats.pdf) {
      toast.show('Please select at least one export format (JSON or PDF).')
      return
    }

    work(true);showIssue('');report('')
    try{
      if(exportFormats.json){
        if(password.trim().length<12){
          showIssue('↓ Enter at least 12 characters here to save your backup.')
          const field=document.getElementById('backup-password')
          field?.focus({preventScroll:true})
          field?.scrollIntoView({block:'center'})
          return
        }
        await downloadSelectiveBackup(chosenModules,password)
      }else{
        await generateAndPrintPdfReport(chosenModules,settings.currency,settings.locale)
      }
      pass('');setExportModalOpen(false)
      const result=exportFormats.json?(android?'Backup saved and verified.':'Encrypted backup download requested. Check Downloads.'):'Choose Save as PDF in the print dialog.'
      report(result);toast.show(result)
    }catch(e){
      const message=e instanceof Error?e.message:'Export failed. Please retry.'
      showIssue(message);toast.show(message)
    }finally{work(false)}
  }

  async function restoreDefaults() {
    await db.categories.bulkAdd(buildDefaultCategories())
    toast.show('Default categories restored')
  }

  function handleSendFeedback(e: React.FormEvent) {
    e.preventDefault()
    if (!feedbackText.trim()) return
    const subject = encodeURIComponent('Rupee Raiser Feedback & Feature Request')
    const body = encodeURIComponent(feedbackText)
    window.location.href = `mailto:raptiledataworks@gmail.com?subject=${subject}&body=${body}`
    toast.show('Opening mail app for raptiledataworks@gmail.com')
    setFeedbackOpen(false)
    setFeedbackText('')
  }

  return (
    <div className="page" style={{ paddingBottom: 80 }}>
<details className="pref"><summary><SymbolIcon name="UserRound"/>Personalization</summary>
      <label className="card">Language · home and date formatting
        <select value={settings.locale} onChange={e=>update({locale:e.target.value})}><option value="en-IN">English</option><option value="ta-IN">தமிழ்</option></select>
      </label>
      {/* Profile & Preferences Card */}
      <div className="card">
        <div className="card-title">Profile & Preferences</div>

        <div className="settings-row" style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', padding: '10px 0', borderBottom: '1px solid var(--divider)' }}>
          <div>
            <div className="bold" style={{ fontSize: 14 }}>Display Name</div>
            <div className="dim" style={{ fontSize: 12 }}>Shown in dashboard greeting</div>
          </div>
          <input
            className="input"
            style={{ width: 140, padding: '8px 12px' }}
            value={settings.userName || 'Raiser'}
            onChange={(e) => update({ userName: e.target.value })}
          />
        </div>

        <div className="settings-row" style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', padding: '10px 0', borderBottom: '1px solid var(--divider)' }}>
          <div>
            <div className="bold" style={{ fontSize: 14 }}>Default Currency</div>
            <div className="dim" style={{ fontSize: 12 }}>Display currency</div>
          </div>
          <select
            className="input"
            style={{ width: 140, padding: '8px 12px' }}
            value={settings.currency}
            onChange={(e) => update({ currency: e.target.value })}
          >
            {CURRENCIES.map((c) => (
              <option key={c} value={c}>
                {c === 'INR' ? '₹ INR (Rupee)' : c}
              </option>
            ))}
          </select>
        </div>

        <div className="settings-row" style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', padding: '10px 0', borderBottom: '1px solid var(--divider)' }}>
          <div>
            <div className="bold" style={{ fontSize: 14 }}>Theme Mode</div>
            <div className="dim" style={{ fontSize: 12 }}>Light fintech, Dark, or System mode</div>
          </div>
          <select
            className="input"
            style={{ width: 140, padding: '8px 12px' }}
            value={settings.theme}
            onChange={(e) => update({ theme: e.target.value as typeof settings.theme })}
          >
            <option value="light">Light Mode</option>
            <option value="dark">Dark Mode</option>
            <option value="system">System Mode</option>
          </select>
        </div>

        <div className="settings-row" style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', padding: '10px 0' }}>
          <div>
            <div className="bold" style={{ fontSize: 14 }}>Accessibility: Reduced Motion</div>
            <div className="dim" style={{ fontSize: 12 }}>Simplifies decorative animations</div>
          </div>
          <button
            type="button"
            className={`chip ${settings.reducedMotion ? 'selected' : ''}`}
            onClick={() => update({ reducedMotion: !settings.reducedMotion })}
          >
            {settings.reducedMotion ? ' Enabled' : 'Disabled'}
          </button>
        </div>
      </div>

      <DashboardOptions/>
</details>
<details className="pref"><summary><SymbolIcon name="LayoutGrid"/>Home screen widgets</summary><WidgetSettings/></details>
<details className="pref"><summary><SymbolIcon name="Wallet"/>Financial preferences</summary>
<div className="filters"><button className="btn" onClick={()=>go('assets')}>Accounts</button><button className="btn" onClick={()=>go('transactions')}>Transactions</button><button className="btn" onClick={()=>go('budgets')}>Budgets</button></div>      {/* Categories Management */}
      <div className="card">
        <div className="row between" style={{ marginBottom: 12 }}>
          <div className="card-title" style={{ margin: 0 }}>
            Expense & Income Categories
          </div>
          <button type="button" className="link-btn" onClick={() => setCatSheet('new')}>
            + Add
          </button>
        </div>

        {(['expense', 'income'] as CategoryKind[]).map((kind) => (
          <div key={kind} style={{ marginTop: 8 }}>
            <div className="dim" style={{ fontSize: 12, textTransform: 'uppercase', fontWeight: 700, margin: '6px 0' }}>
              {kind} Categories
            </div>
            <div className="filter-bar" style={{ flexWrap: 'wrap', overflowX: 'visible', gap: 6 }}>
              {categories
                .filter((c) => c.kind === kind)
                .map((c) => (
                  <button key={c.id} type="button" className="chip" onClick={() => setCatSheet(c)}>
                    <span><SymbolIcon name={c.icon}/></span>
                    <span>{c.name}</span>
                  </button>
                ))}
            </div>
          </div>
        ))}

        <button type="button" className="btn btn-outline" style={{ marginTop: 14, width: '100%' }} onClick={restoreDefaults}>
          Restore Default Indian Categories
        </button>
      </div>
</details>
<details className="pref"><summary><SymbolIcon name="Inbox"/>Smart Transaction Detection</summary>
<Inbox settings/></details>
<details className="pref"><summary><SymbolIcon name="Bell"/>Notifications</summary>
<ReminderPreferences/></details>
<details className="pref"><summary><SymbolIcon name="ShieldCheck"/>Security and data</summary>
      <label className="card">Background lock <select value={settings.autoLockTimeMins??0} onChange={e=>update({autoLockTimeMins:Number(e.target.value)})}>{[0,1,5,15].map(n=><option key={n} value={n}>{n?n+' min':'Immediately'}</option>)}</select></label>
      {/* Security & PIN Lock Card (Phase 11) */}
      <div className="card">
        <div className="card-title">Privacy & App Lock</div>
        {android&&<details><summary>Biometric unlock · {settings.deviceAuth?"On":"Off"}</summary>Set up or change your PIN to allow strong biometrics or the device lock on Android 11+.</details>}
        <p className="dim" style={{ fontSize: 13, margin: '0 0 12px' }}>
          Add a PIN screen to reduce casual access on this device. Your data stays in this browser and is not encrypted by the app lock.
        </p>

        <div className="settings-row" style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', padding: '10px 0', borderBottom: '1px solid var(--divider)' }}>
          <div>
            <div className="bold" style={{ fontSize: 14 }}>App Lock Status</div>
            <div className="dim" style={{ fontSize: 12 }}>
              {settings.isPinEnabled ? ' PIN Protection Active' : ' Not Protected'}
            </div>
          </div>
          <button
            type="button"
            className={`btn btn-sm ${settings.isPinEnabled ? 'btn-secondary' : 'btn-primary'}`}
            onClick={() => {setDisable(false);setPinSetupOpen(true)}}
          >
            {settings.isPinEnabled ? 'Change PIN' : 'Set Up PIN'}
          </button>
        </div>

        {settings.isPinEnabled && (
          <>
            <div className="settings-row" style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', padding: '10px 0', borderBottom: '1px solid var(--divider)' }}>
              <div>
                <div className="bold" style={{ fontSize: 14 }}>Lock Screen Test</div>
            <div className="dim" style={{ fontSize: 12 }}>Lock the app screen now and verify your PIN</div>
              </div>
              <button
                type="button"
                className="btn btn-sm btn-secondary"
                onClick={() => {
                  window.location.reload()
                }}
              >
                <SymbolIcon name="Lock"/> Lock App Now
              </button>
            </div>

            <div className="settings-row" style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', padding: '10px 0' }}>
              <div>
                <div className="bold" style={{ fontSize: 14 }}>Disable App Lock</div>
                <div className="dim" style={{ fontSize: 12 }}>Turn off PIN verification</div>
              </div>
              <button
                type="button"
                className="btn btn-sm btn-outline"
                style={{ color: 'var(--expense)' }}
                onClick={() => {setDisable(true);setPinSetupOpen(true)}}
              >
                Disable
              </button>
            </div>
          </>
        )}
      </div>
      {/* Data Backup & Portability Section (Phase 10: Selective Export/Import) */}
      <div className="card">
        <div className="card-title">Backup &amp; restore</div>
        <p>Use encrypted JSON to move your data. CSV and PDF reports are unencrypted.</p>
        <div style={{ display:'flex',flexDirection:'column',gap:10 }}>
          <button type="button" disabled={busy} className="btn btn-primary" onClick={()=>{showIssue('');pass('');setExportFormats({json:true,pdf:false});setExportModalOpen(true)}}>
            <SymbolIcon name="Download"/> Export backup
          </button>
          {android?<button className="btn" disabled={busy} onClick={()=>selectBackup(selectAndroidBackup)}>Restore backup</button>:
          <FilePicker title="Restore backup" hint="Choose a JSON backup" accept=".json,application/json" onChange={onFile}/>}
          <span role="status">{busy?'Working…':status}</span>
          <div className="dim" style={{ fontSize: 12, fontWeight: 700, marginTop: 6, textTransform: 'uppercase' }}>
            Export Specialized CSV Sheets
          </div>

          <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 8 }}>
            <button type="button" className="btn btn-sm btn-outline" disabled={busy} onClick={() => exportCSV('transactions')}>
              <SymbolIcon name="ChartColumn"/> Transactions CSV
            </button>
            <button type="button" className="btn btn-sm btn-outline" disabled={busy} onClick={() => exportCSV('goals')}>
              <SymbolIcon name="Target"/> Goals CSV
            </button>
            <button type="button" className="btn btn-sm btn-outline" disabled={busy} onClick={() => exportCSV('habits')}>
              <SymbolIcon name="Zap"/> Habits CSV
            </button>
            <button type="button" className="btn btn-sm btn-outline" disabled={busy} onClick={() => exportCSV('wellness')}>
              <SymbolIcon name="Leaf"/> Legacy health CSV
            </button>
            <button type="button" className="btn btn-sm btn-outline" disabled={busy} onClick={() => exportCSV('diary')}>
              <SymbolIcon name="BookOpen"/> Diary CSV
            </button>
          </div>

          <button
            type="button"
            className="btn btn-outline"
            style={{ color: 'var(--expense)', borderColor: 'var(--border)', marginTop: 12 }}
            onClick={async () => {
              if (await confirmAction('Are you sure you want to permanently clear ALL data? This will erase all transactions, goals, and habits on this device.',true)) {
                if(android)await native.reset()
                await wipeAll()
                window.location.reload()
                toast.show('All application data cleared')
              }
            }}
          >
            <SymbolIcon name="TriangleAlert"/> Clear All Local Data
          </button>
        </div>
      </div>
</details>
<details className="pref"><summary><SymbolIcon name="Info"/>About</summary>
      {/* About App Banner */}
      <div style={{ textAlign: 'center', padding: '16px 8px' }}>
        <img
          src="/logo.png"
          alt="Rupee Raiser"
          style={{ width: 48, height: 48, borderRadius: 'var(--radius-md)', marginBottom: 8 }}
        />
        <div style={{ fontWeight: 800, fontSize: 16 }}>Rupee Raiser 4.2.0</div>
        <div className="dim" style={{ fontSize: 12 }}>
          Your India-First Personal Finance & Habit Companion
          <br />
          Local insights · Document zoom · Home widgets
        </div>
      </div>
      {/* Support & Feedback Card */}
      <div className="card">
        <div className="card-title">Help & Support</div>
        <p className="dim" style={{ fontSize: 13, margin: '0 0 14px' }}>
          Have ideas, bug reports, or feature requests? Contact our team directly at raptiledataworks@gmail.com.
        </p>
        <button
          type="button"
          className="btn btn-secondary"
          style={{ width: '100%' }}
          onClick={() => setFeedbackOpen(true)}
        >
          <SymbolIcon name="Mail"/> Send Feedback to raptiledataworks@gmail.com
        </button>
      </div>
      <details className="card">
        <summary className="card-title">Privacy &amp; Security</summary>
        <p>Your ledger, diary, habits, documents and preferences stay in local app storage. Manual entries, calendar and reports work offline. App lock restricts access but does not encrypt the entire database.</p>
        <p>Voice is optional. Speech services may process audio online. Whisper downloads model files for local transcription. Type instead to avoid microphone use.</p>
        <p>Android notification access can expose all alerts. Only selected apps are parsed locally. Personal builds can also receive new bank SMS and separately import seven days of messages. Only payment fields are queued.</p>
        <p>In Smart Transaction Detection turn off selected apps and incoming SMS. Revoke notification access and microphone or SMS in Android Settings. Manual entry still works.</p>
        <p>Use Backup to export a password-encrypted copy. Protect plain reports separately. Verify a restore before clearing site data or Android app storage. Delete exported copies separately.</p>
      </details>
</details>

      {catSheet && (
        <CategorySheet
          category={catSheet === 'new' ? null : catSheet}
          onClose={() => setCatSheet(null)}
          onDelete={async (id) => {
            if(!await confirmAction('Delete this category? Existing transactions will become uncategorized.'))return
            await deleteCategory(id)
            setCatSheet(null)
            toast.show('Category deleted')
          }}
        />
      )}

      {/* Feedback Sheet */}
      {feedbackOpen && (
        <Sheet title="Send Feedback" onClose={() => setFeedbackOpen(false)}>
          <form onSubmit={handleSendFeedback} style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
            <p className="dim" style={{ margin: 0, fontSize: 13 }}>
              Opens a draft in your mail app addressed to <strong>raptiledataworks@gmail.com</strong>.
            </p>
            <div>
              <label className="label">Your Message / Suggestion</label>
              <textarea
                className="input"
                style={{ width: '100%', minHeight: 120, resize: 'vertical' }}
                placeholder="What feature would make Rupee Raiser even better for you?"
                value={feedbackText}
                onChange={(e) => setFeedbackText(e.target.value)}
                required
                autoFocus
              />
            </div>
            <button type="submit" className="btn btn-primary">
              Send Email
            </button>
          </form>
        </Sheet>
      )}

      {/* Selective Export Modal (Phase 10) */}
      {exportModalOpen && (
        <Sheet title="Export backup" onClose={closeExport}>
          <div style={{display:'grid',gap:12}}>
            <div className="seg">
             <button className={exportFormats.json?'active':''} disabled={busy} onClick={()=>{showIssue('');setExportFormats({json:true,pdf:false})}}>Encrypted JSON</button>
             <button className={exportFormats.pdf?'active':''} disabled={busy} onClick={()=>{showIssue('');pass('');setExportFormats({json:false,pdf:true})}}>Print / PDF</button>
            </div>
            {exportFormats.json?<label>Create a backup passphrase · Required
              {issue&&<strong className="pass-error" role="alert">{issue}</strong>}
              <input id="backup-password" type="password" className="input" autoComplete="new-password" value={password} placeholder="At least 12 characters" onChange={e=>{pass(e.target.value);showIssue('')}}/>
              <small>Keep this passphrase. You’ll need it to restore your data.</small>
            </label>:<small>Unencrypted report. Choose Save as PDF in the print dialog.</small>}
            {!exportFormats.json&&issue&&<p role="alert">{issue}</p>}
            <div className="row between" style={{ padding: '4px 0', borderBottom: '1px solid var(--divider)' }}>
              <span className="bold" style={{ fontSize: 13 }}>Module Selection</span>
              <div className="row" style={{ gap: 8 }}>
                <button
                  type="button"
                  className="link-btn"
                  style={{ fontSize: 12 }}
                  onClick={() => {
                    const sel: Record<string, boolean> = {}
                    for (const m of ALL_BACKUP_MODULES) sel[m] = true
                    setExportSelected(sel as Record<BackupModuleId, boolean>)
                  }}
                >
                  Select All
                </button>
                <span className="dim">|</span>
                <button
                  type="button"
                  className="link-btn"
                  style={{ fontSize: 12 }}
                  onClick={() => {
                    const sel: Record<string, boolean> = {}
                    for (const m of ALL_BACKUP_MODULES) sel[m] = false
                    setExportSelected(sel as Record<BackupModuleId, boolean>)
                  }}
                >
                  Deselect All
                </button>
              </div>
            </div>

            <div style={{ display: 'grid', gridTemplateColumns: '1fr', gap: 8, maxHeight: '50vh', overflowY: 'auto' }}>
              {ALL_BACKUP_MODULES.filter(m=>exportFormats.json||['transactions','goals','habits','streaks'].includes(m)).map((modId) => (
                <label
                  key={modId}
                  style={{
                    display: 'flex',
                    alignItems: 'center',
                    gap: 10,
                    padding: '8px 10px',
                    borderRadius: 'var(--radius-md)',
                    background: exportSelected[modId] ? 'var(--primary-soft)' : 'var(--bg-card-subtle)',
                    cursor: 'pointer',
                    fontSize: 13,
                    fontWeight: exportSelected[modId] ? 750 : 500
                  }}
                >
                  <input
                    type="checkbox"
                    checked={exportSelected[modId]}
                    onChange={(e) =>
                      setExportSelected((prev) => ({ ...prev, [modId]: e.target.checked }))
                    }
                  />
                  <span>{BACKUP_MODULE_NAMES[modId]}</span>
                </label>
              ))}
            </div>

            <button className="btn btn-primary" disabled={busy} onClick={handleTriggerExport}>
              {busy?'Preparing…':exportFormats.json?'Save encrypted backup':'Open print dialog'}
            </button>
          </div>
        </Sheet>
      )}

      {selected&&<Sheet title="Open backup" onClose={closeRestore}>
        {(encrypted||selected.includes('"envelope"'))?<label>Backup passphrase
          <input className="input" type="password" value={unlock} autoComplete="off" onChange={e=>key(e.target.value)}/>
        </label>:<p>Older unencrypted backup. Only restore files you trust.</p>}
        {issue&&<p role="alert">{issue}</p>}
        <button className="btn btn-primary" disabled={busy} onClick={previewFile}>{busy?'Checking…':'Preview backup'}</button>
      </Sheet>}
      {backupPreview && (
        <Sheet title="Selective Backup Restore" onClose={closeRestore}>
          <div style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
            <p className="dim" style={{ margin: 0, fontSize: 13 }}>
              Backup · {backupPreview.exportedAt}
              {issue&&<span role="alert"> {issue}</span>}
            </p>

            {/* Merge vs Replace Mode Toggle */}
            <div
              style={{
                background: 'var(--bg-card-subtle)',
                borderRadius: 'var(--radius-md)',
                padding: '12px 14px',
                border: '1px solid var(--border)'
              }}
            >
              <div className="bold" style={{ fontSize: 13, marginBottom: 8 }}>
                Restore Mode:
              </div>
              <div className="seg">
                <button
                  type="button"
                  className={restoreMode === 'merge' ? 'active' : ''}
                  onClick={() => setRestoreMode('merge')}
                >
                  Merge
                </button>
                <button
                  type="button"
                  className={restoreMode === 'replace' ? 'active' : ''}
                  onClick={() => setRestoreMode('replace')}
                >
                  Replace
                </button>
              </div>
            </div>

            <small>{restoreMode==='merge'?'Updates matching IDs and keeps other records.':'Clears selected sections before restoring. Make a backup first.'}</small>
            <div style={{ display: 'flex', flexDirection: 'column', gap: 8, maxHeight: '40vh', overflowY: 'auto' }}>
              {backupPreview.availableModules.map((modId) => (
                <label
                  key={modId}
                  style={{
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'space-between',
                    padding: '8px 10px',
                    borderRadius: 'var(--radius-md)',
                    background: restoreSelected[modId] ? 'var(--primary-soft)' : 'var(--bg-card-subtle)',
                    cursor: 'pointer',
                    fontSize: 13
                  }}
                >
                  <div className="row" style={{ gap: 8 }}>
                    <input
                      type="checkbox"
                      checked={restoreSelected[modId]}
                      onChange={(e) =>
                        setRestoreSelected((prev) => ({ ...prev, [modId]: e.target.checked }))
                      }
                    />
                    <span style={{ fontWeight: restoreSelected[modId] ? 750 : 500 }}>
                      {BACKUP_MODULE_NAMES[modId]}
                    </span>
                  </div>
                  <span className="dim" style={{ fontSize: 12 }}>
                    {backupPreview.counts[modId] || 0} records
                  </span>
                </label>
              ))}
            </div>

            <div className="row" style={{ gap: 10, marginTop: 6 }}>
              <button
                type="button"
                className="btn btn-outline grow"
                onClick={closeRestore}
                disabled={isRestoring}
              >
                Cancel
              </button>
              <button
                type="button"
                className="btn btn-primary grow"
                onClick={handleConfirmRestore}
                disabled={isRestoring}
              >
                {isRestoring ? 'Restoring…' : `Confirm ${restoreMode === 'merge' ? 'Merge' : 'Replace'}`}
              </button>
            </div>
          </div>
        </Sheet>
      )}

      {/* PIN Setup Modal */}
      {pinSetupOpen && (
        <PinSetupModal disable={disable}
          settings={settings}
          onSaved={onPinConfigured}
          onClose={() => setPinSetupOpen(false)}
        />
      )}

    </div>
  )
}

function CategorySheet({
  category,
  onClose,
  onDelete
}: {
  category: Category | null
  onClose: () => void
  onDelete: (id: string) => void
}) {
  const [name, setName] = useState(category?.name ?? '')
  const [kind, setKind] = useState<CategoryKind>(category?.kind ?? 'expense')
  const [icon, setIcon] = useState(category?.icon ?? 'Package')
  const [color, setColor] = useState(category?.color ?? '#397655')
  const [monthlyBudget, setMonthlyBudget] = useState(category?.monthlyBudget ? String(category.monthlyBudget) : '')

  const ICONS = ['Utensils', 'Coffee', 'ShoppingCart', 'Zap', 'Car', 'Pill', 'Clapperboard', 'Shirt', 'Plane', 'BriefcaseBusiness', 'Laptop', 'TrendingUp', 'Gift', 'Package', 'House', 'Coins']
  const COLORS = ['#397655', '#22C55E', '#FF9F43', '#DC2626', '#37877A', '#EC4899', '#A76839', '#14B8A6']

  async function handleSave() {
    if (!name.trim()) return
    const budgetNum = monthlyBudget ? Number(monthlyBudget) : undefined
    if (category) {
      await updateCategory(category.id, {
        name: name.trim(),
        kind,
        icon,
        color,
        monthlyBudget: budgetNum
      })
    } else {
      await addCategory({
        name: name.trim(),
        kind,
        icon,
        color,
        monthlyBudget: budgetNum
      })
    }
    onClose()
  }

  return (
    <Sheet title={category ? 'Edit Category' : 'New Category'} onClose={onClose}>
      <div style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
        <div className="seg">
          <button
            type="button"
            className={kind === 'expense' ? 'active' : ''}
            onClick={() => setKind('expense')}
          >
            Expense
          </button>
          <button
            type="button"
            className={kind === 'income' ? 'active' : ''}
            onClick={() => setKind('income')}
          >
            Income
          </button>
        </div>

        <div>
          <label className="label">Category Name</label>
          <input
            className="input"
            style={{ width: '100%' }}
            placeholder="e.g. Dining, Metro, Freelance"
            value={name}
            onChange={(e) => setName(e.target.value)}
            autoFocus
          />
        </div>

        <div>
          <label className="label">Monthly Budget Limit (Optional)</label>
          <input
            className="input"
            type="number"
            style={{ width: '100%' }}
            placeholder="e.g. 5000"
            value={monthlyBudget}
            onChange={(e) => setMonthlyBudget(e.target.value)}
          />
        </div>

        <div>
          <label className="label">Choose Icon</label>
          <div style={{ display: 'flex', flexWrap: 'wrap', gap: 8 }}>
            {ICONS.map((i) => (
              <button
                key={i} aria-label={i} aria-pressed={icon===i}
                type="button"
                className="chip"
                style={{ fontSize: 20, padding: 8 }}
                onClick={() => setIcon(i)}
              >
                <SymbolIcon name={i}/>
              </button>
            ))}
          </div>
        </div>

        <div>
          <label className="label">Color Accent</label>
          <div style={{ display: 'flex', gap: 10 }}>
            {COLORS.map((c) => (
              <button
                key={c}
                type="button"
                onClick={() => setColor(c)}
                style={{
                  width: 32,
                  height: 32,
                  borderRadius: '50%',
                  background: c,
                  border: color === c ? '3px solid var(--text-primary)' : 'none',
                  cursor: 'pointer'
                }}
              />
            ))}
          </div>
        </div>

        <div className="row" style={{ gap: 10, marginTop: 12 }}>
          {category && (
            <button
              type="button"
              className="btn btn-outline"
              style={{ color: 'var(--expense)' }}
              onClick={() => onDelete(category.id)}
            >
              Delete
            </button>
          )}
          <button type="button" className="btn btn-outline grow" onClick={onClose}>
            Cancel
          </button>
          <button type="button" className="btn btn-primary grow" onClick={handleSave}>
            Save
          </button>
        </div>
      </div>
    </Sheet>
  )
}
