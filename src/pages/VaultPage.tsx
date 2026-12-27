import {PreviewZoom} from '../components/PreviewZoom'
import {FilePicker} from '../components/FilePicker'
import {SymbolIcon} from '../components/Symbol'
import {db} from '../db'
import {confirmAction} from '../lib/dialog'
import { useState,useEffect } from 'react'
import { useVaultDocs } from '../data/useLive'
import { addVaultDoc, deleteVaultDoc } from '../data/mutations'
import type { VaultDoc, VaultDocCategory } from '../types'
import { useToast } from '../components/toast'
import { Sheet } from '../components/Sheet'

export function VaultPage() {
  const docs = useVaultDocs()
  const toast = useToast()

  const [filterCat, setFilterCat] = useState<'all' | VaultDocCategory>('all')
  const [addOpen, setAddOpen] = useState(false)
  const [previewDoc, setPreviewDoc] = useState<VaultDoc | null>(null)

  const categories: Array<{ id: 'all' | VaultDocCategory; label: string; icon: string }> = [
    { id: 'all', label: 'All Files', icon: 'Folder' },
    { id: 'bills', label: 'Bills & Invoices', icon: 'ReceiptText' },
    { id: 'identity', label: 'Identity / KYC', icon: 'Contact' },
    { id: 'insurance', label: 'Insurance', icon: 'Shield' },
    { id: 'warranty', label: 'Warranties', icon: 'ScrollText' },
    { id: 'tax', label: 'Tax & Returns', icon: 'ChartColumn' }
  ]

  const [query,search]=useState('')
  const filteredDocs = docs.filter(d=>[d.title,d.fileName,d.notes].join(' ').toLowerCase().includes(query.toLowerCase())).filter((d) => (filterCat === 'all' ? true : d.category === filterCat))

  function formatBytes(bytes: number): string {
    if (bytes < 1024) return `${bytes} B`
    if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`
    return `${(bytes / (1024 * 1024)).toFixed(1)} MB`
  }

  function downloadDoc(doc: VaultDoc) {
    const url = URL.createObjectURL(doc.fileBlob)
    const a = document.createElement('a')
    a.href = url
    a.download = doc.fileName || doc.title
    document.body.appendChild(a)
    a.click()
    document.body.removeChild(a)
    URL.revokeObjectURL(url)
    toast.show(`Downloaded: ${doc.title}`)
  }

  return (
    <div className="page" style={{ paddingBottom: 80 }}>
      <input className="input" placeholder="Search documents" value={query} onChange={e=>search(e.target.value)}/>
      <p>Local storage · {formatBytes(docs.reduce((n,d)=>n+d.fileSize,0))}</p>
      <div
        style={{
          background: '#295d54',
          color: '#FFFFFF',
          borderRadius: 'var(--radius-xl)',
          padding: '24px 22px',
          marginBottom: 18,
          boxShadow: '0 12px 32px rgba(30, 27, 75, 0.35)'
        }}
      >
        <div className="row between">
          <div>
            <div style={{ fontSize: 13, fontWeight: 700, opacity: 0.85, textTransform: 'uppercase' }}>
              Secure Document Vault
            </div>
            <div style={{ fontSize: 28, fontWeight: 800, margin: '6px 0 4px' }}>
              <SymbolIcon name="ShieldCheck"/> {docs.length} Stored Documents
            </div>
            <div className="dim" style={{ fontSize: 13, color: 'rgba(255,255,255,0.75)' }}>
              Encrypted locally in your browser storage. Never uploaded to external clouds.
            </div>
          </div>
        </div>
      </div>

      <div className="section-head">
        <div>
          <h2>Your Documents</h2>
          <div className="dim" style={{ fontSize: 12, marginTop: 2 }}>
            Add and organize files stored on this device.
          </div>
        </div>
        <button
          type="button"
          className="btn btn-sm btn-primary"
          onClick={() => setAddOpen(true)}
          style={{ flexShrink: 0 }}
        >
          + Add Document
        </button>
      </div>

      {/* Categories Filter Bar */}
      <div style={{ marginBottom: 14 }}>
        <div className="filter-bar" style={{ padding: '4px 0 12px', margin: 0 }}>
          {categories.map((c) => (
            <button
              key={c.id}
              className={`chip ${filterCat === c.id ? 'selected' : ''}`}
              onClick={() => setFilterCat(c.id)}
            >
              <span><SymbolIcon name={c.icon}/></span>
              <span>{c.label}</span>
            </button>
          ))}
        </div>
      </div>

      {/* Docs Grid / List */}
      {filteredDocs.length === 0 ? (
        <div className="card empty">
          <span className="big"><SymbolIcon name="Files"/></span>
          No documents in this category.
          <br />
          Upload receipts, medical bills, insurance policies, or identity cards.
        </div>
      ) : (
        <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
          {filteredDocs.map((doc) => {
            const isImage = doc.fileType.startsWith('image/')
            const isPdf = doc.fileType.includes('pdf')

            return (
              <div
                key={doc.id}
                className="card"
                style={{ padding: '14px 16px', margin: 0, display: 'flex', alignItems: 'center', gap: 14 }}
              >
                <div
                  style={{
                    width: 44,
                    height: 44,
                    borderRadius: 'var(--radius-md)',
                    background: isPdf ? 'var(--error-soft)' : 'var(--primary-soft)',
                    color: isPdf ? 'var(--error-red)' : 'var(--primary-purple)',
                    display: 'grid',
                    placeItems: 'center',
                    fontSize: 20,
                    flexShrink: 0
                  }}
                >
                  <SymbolIcon name={isPdf?'FileText':isImage?'Image':'Folder'}/>
                </div>

                <div style={{ flex: 1, minWidth: 0 }}>
                  <div style={{ fontWeight: 750, fontSize: 15, whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>
                    {doc.title}
                  </div>
                  <div className="dim" style={{ fontSize: 12, marginTop: 2 }}>
                    {doc.fileName} · {formatBytes(doc.fileSize)}
                    {doc.expiryDate && ` · Expiry: ${doc.expiryDate}`}
                  </div>
                </div>

                <div className="row" style={{ gap: 8, flexShrink: 0 }}>
                  <button
                    className="btn btn-sm btn-secondary"
                    onClick={() => setPreviewDoc(doc)}
                  >
                    View
                  </button>
                  <button
                    className="btn btn-sm btn-outline"
                    onClick={() => downloadDoc(doc)}
                    title="Download document"
                  >
                    <SymbolIcon name="Download"/>
                  </button>
                  <button
                    className="btn btn-sm btn-outline"
                    onClick={async () => {
                      if (await confirmAction(`Delete "${doc.title}" from vault?`)) {
                        await deleteVaultDoc(doc.id)
                        toast.show('Document removed')
                      }
                    }}
                    style={{ color: 'var(--error-red)' }}
                    title="Delete document"
                  >
                    <SymbolIcon name="Trash2"/>
                  </button>
                </div>
              </div>
            )
          })}
        </div>
      )}

      {addOpen && (
        <UploadDocSheet
          onClose={() => setAddOpen(false)}
          onAdd={async (doc) => {
            await addVaultDoc(doc)
            toast.show('Document uploaded securely to Vault! (+20 RR pts)')
            setAddOpen(false)
          }}
        />
      )}

      {previewDoc && (
        <PreviewDocModal doc={previewDoc} onClose={() => setPreviewDoc(null)} onDownload={() => downloadDoc(previewDoc)} />
      )}
    </div>
  )
}

function UploadDocSheet({
  onClose,
  onAdd
}: {
  onClose: () => void
  onAdd: (doc: {
    title: string
    category: VaultDocCategory
    fileType: string
    fileName: string
    fileSize: number
    fileBlob: Blob
    notes?: string
    expiryDate?: string
  }) => Promise<void>
}) {
  const [title, setTitle] = useState('')
  const [category, setCategory] = useState<VaultDocCategory>('bills')
  const [expiryDate, setExpiryDate] = useState('')
  const [notes, setNotes] = useState('')
  const toast=useToast()
  const [selectedFile, setSelectedFile] = useState<File | null>(null)

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault()
    if (!title.trim() || !selectedFile) return

    if(!['image/png','image/jpeg','image/webp','application/pdf','text/plain'].includes(selectedFile.type)||selectedFile.size>12*1024*1024||!selectedFile.size)return toast.show('Choose a PDF, PNG, JPEG, WebP or text file under 12 MB')
    await onAdd({
      title: title.trim(),
      category,
      fileType: selectedFile.type || 'application/octet-stream',
      fileName: selectedFile.name,
      fileSize: selectedFile.size,
      fileBlob: selectedFile,
      notes: notes.trim() || undefined,
      expiryDate: expiryDate || undefined
    })
  }

  return (
    <Sheet title="Upload to Document Vault" onClose={onClose}>
      <form onSubmit={handleSubmit} style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
        <div>
          <label className="label">Document Title</label>
          <input
            className="input"
            style={{ width: '100%' }}
            placeholder="e.g. Health Insurance Policy, Laptop Bill"
            value={title}
            onChange={(e) => setTitle(e.target.value)}
            required
            autoFocus
          />
        </div>

        <div>
          <label className="label">Category</label>
          <select
            className="input"
            style={{ width: '100%' }}
            value={category}
            onChange={(e) => setCategory(e.target.value as VaultDocCategory)}
          >
            <option value="bills">Bills & Invoices</option>
            <option value="identity">Identity / KYC</option>
            <option value="insurance">Insurance Policy</option>
            <option value="warranty">Warranty Card</option>
            <option value="tax">Tax & Statements</option>
            <option value="other">Other Document</option>
          </select>
        </div>

        <div>
          <label className="label">Attach a file</label>
          <FilePicker title="Choose document" hint="PDF, PNG, JPG, WebP or text · 12 MB"
            accept="image/png,image/jpeg,image/webp,application/pdf,text/plain"
            onChange={(e) => {
              const f = e.target.files?.[0]
              if (f) {
                setSelectedFile(f)
                if (!title) setTitle(f.name.replace(/\.[^/.]+$/, ''))
              }
            }}
            required
          />
        </div>

        <div>
          <label className="label">Expiry / Due Date (Optional)</label>
          <input
            className="input"
            type="date"
            style={{ width: '100%' }}
            value={expiryDate}
            onChange={(e) => setExpiryDate(e.target.value)}
          />
        </div>

        <div>
          <label className="label">Notes (Optional)</label>
          <input
            className="input"
            style={{ width: '100%' }}
            placeholder="Policy number, warranty period, etc."
            value={notes}
            onChange={(e) => setNotes(e.target.value)}
          />
        </div>

        <button type="submit" className="btn btn-primary" style={{ marginTop: 12 }}>
          <SymbolIcon name="Lock"/> Store Securely in Vault
        </button>
      </form>
    </Sheet>
  )
}

function PreviewDocModal({
  doc,
  onClose,
  onDownload
}: {
  doc: VaultDoc
  onClose: () => void
  onDownload: () => void
}) {
  const [objectUrl,setUrl]=useState('')
  const [name,rename]=useState(doc.title)
  const [text,read]=useState('')
  useEffect(()=>{
    const url=URL.createObjectURL(doc.fileBlob)
    setUrl(url)
    if(doc.fileBlob.type==='text/plain')void doc.fileBlob.text().then(read)
    return ()=>URL.revokeObjectURL(url)
  },[doc])
  const isImage=['image/jpeg','image/png','image/webp'].includes(doc.fileBlob.type)
  const isPdf=doc.fileBlob.type==='application/pdf'

  return (
    <div className="sheet-backdrop" onClick={onClose}>
      <div className="sheet" style={{ maxHeight: '92vh' }} onClick={(e) => e.stopPropagation()}>
        <div className="sheet-handle" />
        <input aria-label="Document title" className="input" value={name} onChange={e=>rename(e.target.value)}/>
        <button className="btn" disabled={!name.trim()||name===doc.title} onClick={async()=>{await db.vaultDocs.update(doc.id,{title:name.trim()});onClose()}}>Rename</button>
        <div className="row between" style={{ marginBottom: 14 }}>
          <div>
            <h3 style={{ margin: 0, fontSize: 18, fontWeight: 800 }}>{doc.title}</h3>
            <div className="dim" style={{ fontSize: 12 }}>{doc.fileName}</div>
          </div>
          <button className="link-btn" onClick={onClose} style={{ fontSize: 18 }}>
            <SymbolIcon name="X"/>
          </button>
        </div>

        <PreviewZoom><div
          style={{
            minHeight: 240,
            maxHeight: '60vh',
            overflowY: 'auto',
            background: 'var(--bg-card-subtle)',
            borderRadius: 'var(--radius-md)',
            display: 'grid',
            placeItems: 'center',
            padding: 12,
            marginBottom: 16
          }}
        >
          {text?<p style={{whiteSpace:"pre-wrap",overflowWrap:"anywhere"}}>{text}</p>:isImage ? (
            <img
              src={objectUrl}
              alt={doc.title}
              style={{ maxWidth: '100%', maxHeight: '55vh', objectFit: 'contain', borderRadius: 'var(--radius-sm)' }}
            />
          ) : isPdf ? (
            <iframe sandbox=""
              src={objectUrl}
              title={doc.title}
              style={{ width: '100%', height: '55vh', border: 'none', borderRadius: 'var(--radius-sm)' }}
            />
          ) : (
            <div style={{ textAlign: 'center', padding: 24 }}>
              <div style={{ fontSize: 44 }}><SymbolIcon name="Folder"/></div>
              <div style={{ fontWeight: 700, marginTop: 8 }}>{doc.fileName}</div>
              <div className="dim" style={{ fontSize: 13 }}>Preview not supported for this file type.</div>
            </div>
          )}
        </div></PreviewZoom>

        <div className="row between">
          <button className="btn btn-outline" onClick={onClose}>
            Close
          </button>
          <button className="btn btn-primary" onClick={onDownload}>
            <SymbolIcon name="Download"/> Download File
          </button>
        </div>
      </div>
    </div>
  )
}
