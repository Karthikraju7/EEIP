import React from 'react'

const typeColors = {
  PDF: 'text-amber-400 border-amber-500/30',
  DOCX: 'text-cyan-300 border-cyan-400/30',
  TXT: 'text-ink-400 border-graphite-600',
}

export default function DocumentCard({ document, onDelete, onDownload }) {
  const type = (document.fileType || document.file_type || '').toUpperCase()
  const uploaded = document.uploadedAt || document.uploaded_at
  const formattedDate = uploaded
    ? new Date(uploaded).toLocaleDateString('en-IN', { day: 'numeric', month: 'short', year: 'numeric' })
    : '—'

  return (
    <div className="card p-4 flex items-center justify-between gap-4">
      <div className="flex items-center gap-3 min-w-0">
        <span
          className={`font-mono text-[10px] font-semibold px-2 py-1 rounded border shrink-0 ${
            typeColors[type] || 'text-ink-400 border-graphite-600'
          }`}
        >
          {type || 'FILE'}
        </span>
        <div className="min-w-0">
          <p className="text-sm font-medium text-ink-100 truncate">
            {document.documentName || document.document_name}
          </p>
          <p className="text-xs text-ink-500 mt-0.5">Uploaded {formattedDate}</p>
        </div>
      </div>

      <div className="flex items-center gap-1 shrink-0">
        <button
          onClick={() => onDownload?.(document)}
          className="btn-ghost text-xs px-2.5 py-1.5"
          aria-label={`Download ${document.documentName || document.document_name}`}
        >
          Download
        </button>
        <button
          onClick={() => onDelete?.(document)}
          className="btn-ghost text-xs px-2.5 py-1.5 hover:text-red-400"
          aria-label={`Delete ${document.documentName || document.document_name}`}
        >
          Delete
        </button>
      </div>
    </div>
  )
}
