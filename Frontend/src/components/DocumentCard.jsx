import React, { useState } from 'react'

const typeColors = {
  PDF: 'text-amber-400 border-amber-500/30',
  DOCX: 'text-cyan-300 border-cyan-400/30',
  TXT: 'text-ink-400 border-graphite-600',
}

const statusBadges = {
  PENDING: { label: 'Processing', className: 'text-amber-400 border-amber-500/30' },
  FAILED: { label: 'Failed', className: 'text-red-400 border-red-500/30' },
}

const formatDate = (value) =>
  value
    ? new Date(value).toLocaleDateString('en-IN', { day: 'numeric', month: 'short', year: 'numeric' })
    : '—'

export default function DocumentCard({
  document,
  onDelete,
  onDownload,
  onRetry,
  onUploadVersion,
  onCompare,
  retryingId,
}) {
  const [showHistory, setShowHistory] = useState(false)
  const [changes, setChanges] = useState({})
  const type = (document.fileType || document.file_type || '').toUpperCase()
  const name = document.documentName || document.document_name
  const badge = statusBadges[document.status]
  const versions = document.versions || []
  const live = versions.find((v) => v.current)
  const retrying = retryingId === document.id

  const handleCompare = async (version) => {
    if (changes[version.id]?.data) {
      setChanges((prev) => {
        const next = { ...prev }
        delete next[version.id]
        return next
      })
      return
    }
    setChanges((prev) => ({ ...prev, [version.id]: { loading: true } }))
    try {
      const data = await onCompare(version)
      setChanges((prev) => ({ ...prev, [version.id]: { data } }))
    } catch (err) {
      const message = err.response?.data?.message || 'Could not compare these versions.'
      setChanges((prev) => ({ ...prev, [version.id]: { error: message } }))
    }
  }

  return (
    <div className="card p-4">
      <div className="flex items-center justify-between gap-4">
        <div className="flex items-center gap-3 min-w-0">
          <span
            className={`font-mono text-[10px] font-semibold px-2 py-1 rounded border shrink-0 ${
              typeColors[type] || 'text-ink-400 border-graphite-600'
            }`}
          >
            {type || 'FILE'}
          </span>
          <div className="min-w-0">
            <div className="flex items-center gap-2 min-w-0">
              <p className="text-sm font-medium text-ink-100 truncate">{name}</p>
              <span className="font-mono text-[10px] px-1.5 py-0.5 rounded border border-graphite-600 text-ink-400 shrink-0">
                v{document.versionNumber}
              </span>
              {badge && (
                <span
                  className={`font-mono text-[10px] px-1.5 py-0.5 rounded border shrink-0 ${badge.className}`}
                >
                  {badge.label}
                </span>
              )}
            </div>
            <p className="text-xs text-ink-500 mt-0.5">
              Uploaded {formatDate(document.uploadedAt || document.uploaded_at)}
              {document.status === 'FAILED' && document.failureReason ? ` · ${document.failureReason}` : ''}
              {!document.current && live ? ` · v${live.versionNumber} is live` : ''}
            </p>
          </div>
        </div>

        <div className="flex items-center gap-1 shrink-0 flex-wrap justify-end">
          {versions.length > 1 && (
            <button
              onClick={() => setShowHistory((prev) => !prev)}
              className="btn-ghost text-xs px-2.5 py-1.5"
            >
              {showHistory ? 'Hide history' : `History (${versions.length})`}
            </button>
          )}
          <button
            onClick={() => onUploadVersion?.(document)}
            className="btn-ghost text-xs px-2.5 py-1.5"
            aria-label={`Upload new version of ${name}`}
          >
            New version
          </button>
          {document.status === 'FAILED' && (
            <button
              onClick={() => onRetry?.(document)}
              disabled={retrying}
              className="btn-ghost text-xs px-2.5 py-1.5 text-amber-400"
              aria-label={`Retry indexing ${name}`}
            >
              {retrying ? 'Retrying…' : 'Retry'}
            </button>
          )}
          <button
            onClick={() => onDownload?.(document)}
            className="btn-ghost text-xs px-2.5 py-1.5"
            aria-label={`Download ${name}`}
          >
            Download
          </button>
          <button
            onClick={() => onDelete?.(document)}
            className="btn-ghost text-xs px-2.5 py-1.5 hover:text-red-400"
            aria-label={`Delete ${name}`}
          >
            Delete
          </button>
        </div>
      </div>

      {showHistory && (
        <div className="mt-3 pt-3 border-t border-graphite-700 flex flex-col gap-3">
          {versions.map((v, index) => {
            const state = changes[v.id]
            const hasPrevious = index < versions.length - 1
            return (
              <div key={v.id}>
                <div className="flex items-center justify-between gap-3 text-xs">
                  <div className="min-w-0">
                    <p className="text-ink-200 truncate">
                      <span className="font-mono text-ink-400">v{v.versionNumber}</span> · {v.documentName}
                      {v.current && (
                        <span className="ml-2 font-mono text-[10px] text-cyan-300 border border-cyan-400/30 rounded px-1.5 py-0.5">
                          Live
                        </span>
                      )}
                      {statusBadges[v.status] && (
                        <span
                          className={`ml-2 font-mono text-[10px] border rounded px-1.5 py-0.5 ${
                            statusBadges[v.status].className
                          }`}
                        >
                          {statusBadges[v.status].label}
                        </span>
                      )}
                    </p>
                    <p className="text-ink-500 mt-0.5 truncate">
                      {formatDate(v.uploadedAt)}
                      {v.changeNote ? ` · ${v.changeNote}` : ''}
                    </p>
                  </div>
                  <div className="flex items-center gap-1 shrink-0">
                    {hasPrevious && (
                      <button
                        onClick={() => handleCompare(v)}
                        disabled={state?.loading}
                        className="btn-ghost text-xs px-2 py-1 text-cyan-300"
                      >
                        {state?.loading ? 'Comparing…' : state?.data ? 'Hide changes' : 'What changed'}
                      </button>
                    )}
                    {v.status === 'FAILED' && v.id !== document.id && (
                      <button
                        onClick={() => onRetry?.(v)}
                        disabled={retryingId === v.id}
                        className="btn-ghost text-xs px-2 py-1 text-amber-400"
                      >
                        {retryingId === v.id ? 'Retrying…' : 'Retry'}
                      </button>
                    )}
                    <button onClick={() => onDownload?.(v)} className="btn-ghost text-xs px-2 py-1">
                      Download
                    </button>
                  </div>
                </div>

                {state?.data && (
                  <div className="mt-2 rounded-lg border border-graphite-700 px-3 py-2">
                    <p className="font-mono text-[10px] text-ink-500 mb-1">
                      v{state.data.fromVersion} → v{state.data.toVersion} · {state.data.changedSections} changed
                      section{state.data.changedSections === 1 ? '' : 's'}
                    </p>
                    <p className="text-xs text-ink-200 whitespace-pre-wrap leading-relaxed">
                      {state.data.summary}
                    </p>
                    {state.data.truncated && (
                      <p className="text-[10px] text-amber-400 mt-1.5">
                        Large change: only the first part was analysed.
                      </p>
                    )}
                  </div>
                )}
                {state?.error && <p className="text-xs text-red-400 mt-2">{state.error}</p>}
              </div>
            )
          })}
        </div>
      )}
    </div>
  )
}