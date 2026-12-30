import {Capacitor,registerPlugin} from '@capacitor/core'
const files=registerPlugin<{exportDocument(data:{content:string;type:string;name:string}):Promise<void>}>('BackupFile')
import {PreviewZoom,PdfPreview} from '../components/PreviewZoom'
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

  async function downloadDoc(doc: VaultDoc) {
    if(Capacitor.getPlatform()==='android'){
      try{
        if(!await confirmAction('Export an unencrypted copy using the system file picker?'))return
        const content=await new Promise<string>((resolve,reject)=>{
          const reader=new FileReader()
          reader.onload=()=>resolve(String(reader.result).split(',')[1])
          reader.onerror=reject
          reader.readAsDataURL(doc.fileBlob)
        })
        await files.exportDocument({content,type:doc.fileType,name:doc.fileName})
        toast.show('Document saved')
      }catch{toast.show('Document not exported')}
      return
    }
    const url = URL.createObjectURL(doc.fileBlob)
    const a = document.createElement('a')
    a.href = url
    a.download = doc.fileName || doc.title
    document.body.appendChild(a)
    a.click()
    document.body.removeChild(a)
    setTimeout(()=>URL.revokeObjectURL(url),2000)
    toast.show(`Downloaded: ${doc.title}`)
  }

  return (
    <div className="page" style={{ paddingBottom: 80 }}>
      <input className="input" placeholder="Search documents" value={query} onChange={e=>search(e.target.value)}/>
      <div className="section-head" style={{flexWrap:'wrap'}}>
        <div><h2>{docs.length} documents</h2>
        <small>On this device · {formatBytes(docs.reduce((n,d)=>n+d.fileSize,0))}</small></div>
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
                className="card vault-row"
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
                    <span className="filename"><bdi>{doc.fileName.replace(/(\.[^.]{1,10})$/u,'')}</bdi><span>{doc.fileName.match(/\.[^.]{1,10}$/u)?.[0]}</span></span>{formatBytes(doc.fileSize)}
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
      <div role="dialog" aria-label="Document preview" className="sheet" style={{overflowWrap:"anywhere", minWidth:0, maxHeight: '92vh' }} onClick={(e) => e.stopPropagation()}>
        <div className="sheet-handle" />
        <input aria-label="Document title" className="input" value={name} onChange={e=>rename(e.target.value)}/>
        <button className="btn" disabled={!name.trim()||name===doc.title} onClick={async()=>{await db.vaultDocs.update(doc.id,{title:name.trim()});onClose()}}>Rename</button>
        <div className="row between" style={{ marginBottom: 14 }}>
          <div>
            <h3 style={{ margin: 0, fontSize: 18, fontWeight: 800 }}>{doc.title}</h3>
            <details><summary>File details</summary><bdi style={{overflowWrap:"anywhere"}}>{doc.fileName}</bdi></details>
          </div>
          <button className="link-btn" onClick={onClose} style={{ fontSize: 18 }}>
            <SymbolIcon name="X"/>
          </button>
        </div>

        {isPdf?<PdfPreview file={doc.fileBlob}/>:isImage?<PreviewZoom><img draggable={false} src={objectUrl} alt={doc.title} onError={()=>read("Image unavailable")}/></PreviewZoom>:<p style={{whiteSpace:"pre-wrap"}}>{text||'Preview unavailable'}</p>}
        {isImage&&text}
        <div className="row between" style={{flexWrap:"wrap"}}>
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
