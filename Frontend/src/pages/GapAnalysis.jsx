import React, { useEffect, useState } from 'react'
import { useParams } from 'react-router-dom'
import LoadingSpinner from '../components/LoadingSpinner'
import * as documentService from '../services/documentService'
import * as gapService from '../services/gapService'

const STATUS = {
  covered: { label: 'Covered', badge: 'text-cyan-300 border-cyan-400/30' },
  ambiguous: { label: 'Ambiguous', badge: 'text-amber-400 border-amber-500/30' },
  possible_gap: { label: 'Possible gap', badge: 'text-red-400 border-red-500/30' },
}

export default function GapAnalysis() {
  const { projectId } = useParams()
  const [documents, setDocuments] = useState([])
  const [loadingDocs, setLoadingDocs] = useState(true)
  const [selectedId, setSelectedId] = useState('')
  const [running, setRunning] = useState(false)
  const [result, setResult] = useState(null)
  const [error, setError] = useState(null)
  const [filter, setFilter] = useState('all')

  useEffect(() => {
    setLoadingDocs(true)
    documentService
      .getDocuments(projectId)
      .then((data) => {
        const list = Array.isArray(data) ? data : data.documents || []
        const usable = list.filter((d) => (d.versions || []).some((v) => v.current))
        setDocuments(usable)
        const guess = usable.find((d) => /requirement|srs/i.test(d.documentName || ''))
        setSelectedId(guess ? String(guess.id) : '')
      })
      .catch(() => setError('Could not load documents.'))
      .finally(() => setLoadingDocs(false))
  }, [projectId])

  const handleRun = async () => {
    setRunning(true)
    setError(null)
    setResult(null)
    setFilter('all')
    try {
      setResult(await gapService.runGapAnalysis(projectId, Number(selectedId)))
    } catch (err) {
      setError(err.response?.data?.message || 'Could not run the analysis. Please try again.')
    } finally {
      setRunning(false)
    }
  }

  const canRun = documents.length >= 2 && selectedId && !running
  const results = result?.results || []
  const visible = results.filter((r) => filter === 'all' || r.status === filter)

  const filters = [
    { key: 'all', label: 'All', count: results.length },
    { key: 'covered', label: 'Covered', count: result?.covered ?? 0 },
    { key: 'ambiguous', label: 'Ambiguous', count: result?.ambiguous ?? 0 },
    { key: 'possible_gap', label: 'Possible gaps', count: result?.possibleGaps ?? 0 },
  ]

  if (loadingDocs) return <LoadingSpinner label="Loading documents" />

  return (
    <div>
      <div className="mb-6">
        <h2 className="font-display font-medium text-lg text-ink-100">Requirement gap analysis</h2>
        <p className="text-xs text-ink-500 mt-1 max-w-2xl">
          Pick your requirements document. Each requirement is checked against the live versions of your
          other documents, with citations.
        </p>
      </div>

      {documents.length < 2 ? (
        <div className="card p-8 text-center">
          <p className="font-display text-ink-200 mb-2">Not enough documents yet</p>
          <p className="text-sm text-ink-500">
            Upload and index at least two documents, a requirements document plus something to check it
            against, such as an API spec.
          </p>
        </div>
      ) : (
        <div className="flex flex-col sm:flex-row gap-3 mb-6">
          <select
            value={selectedId}
            onChange={(e) => setSelectedId(e.target.value)}
            className="input-field flex-1"
            disabled={running}
          >
            {documents.map((d) => (
              <option key={d.id} value={d.id}>
                {d.documentName}
              </option>
            ))}
          </select>
          <button onClick={handleRun} disabled={!canRun} className="btn-primary shrink-0">
            {running ? 'Analysing…' : 'Run analysis'}
          </button>
        </div>
      )}

      {error && (
        <p className="text-sm text-red-400 bg-red-500/10 border border-red-500/20 rounded-lg px-4 py-3 mb-6">
          {error}
        </p>
      )}

      {running && <LoadingSpinner label="Analysing requirements. This can take a minute or two" />}

      {result && !running && (
        <div>
          <p className="font-mono text-[11px] text-ink-500 mb-3">{result.requirementsDocument}</p>

          <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 mb-4">
            <div className="card p-4">
              <p className="font-display font-semibold text-2xl text-ink-100">{result.totalRequirements}</p>
              <p className="text-[10px] text-ink-500 mt-1 font-mono uppercase tracking-wide">Analysed</p>
            </div>
            <div className="card p-4">
              <p className="font-display font-semibold text-2xl text-cyan-300">{result.covered}</p>
              <p className="text-[10px] text-ink-500 mt-1 font-mono uppercase tracking-wide">Covered</p>
            </div>
            <div className="card p-4">
              <p className="font-display font-semibold text-2xl text-amber-400">{result.ambiguous}</p>
              <p className="text-[10px] text-ink-500 mt-1 font-mono uppercase tracking-wide">Ambiguous</p>
            </div>
            <div className="card p-4">
              <p className="font-display font-semibold text-2xl text-red-400">{result.possibleGaps}</p>
              <p className="text-[10px] text-ink-500 mt-1 font-mono uppercase tracking-wide">Possible gaps</p>
            </div>
          </div>

          <p className="text-xs text-ink-500 mb-1">
            A possible gap means the requirement was not found in the retrieved text of your other documents.
            Verify these manually before treating them as missing.
          </p>
          {result.truncated && (
            <p className="text-xs text-amber-400 mb-1">
              This document has more requirements than one run covers, so only the first {result.totalRequirements}{' '}
              were analysed.
            </p>
          )}

          <div className="flex flex-wrap gap-2 my-4">
            {filters.map((f) => (
              <button
                key={f.key}
                onClick={() => setFilter(f.key)}
                className={`text-xs px-3 py-1.5 rounded-lg border transition-colors ${
                  filter === f.key
                    ? 'border-amber-500 text-ink-100'
                    : 'border-graphite-700 text-ink-400 hover:text-ink-100'
                }`}
              >
                {f.label} ({f.count})
              </button>
            ))}
          </div>

          <div className="flex flex-col gap-3">
            {visible.map((r, i) => {
              const cfg = STATUS[r.status] || STATUS.ambiguous
              return (
                <div key={`${r.requirement}-${i}`} className="card p-4">
                  <div className="flex items-start justify-between gap-3">
                    <p className="text-sm text-ink-100 leading-snug">{r.requirement}</p>
                    <span className={`font-mono text-[10px] px-2 py-1 rounded border shrink-0 ${cfg.badge}`}>
                      {cfg.label}
                    </span>
                  </div>
                  <p className="text-xs text-ink-400 mt-2 leading-relaxed">{r.explanation}</p>
                  {r.evidence?.length > 0 && (
                    <div className="mt-3 pt-3 border-t border-graphite-700 flex flex-col gap-2">
                      {r.evidence.map((e, j) => (
                        <div key={j}>
                          <p className="font-mono text-[10px] text-cyan-300">
                            {e.documentName}
                            {e.version ? ` v${e.version}` : ''}
                            {e.page ? ` · p${e.page}` : ''}
                          </p>
                          <p className="text-xs text-ink-500 mt-0.5 line-clamp-3">{e.excerpt}</p>
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              )
            })}
          </div>
        </div>
      )}
    </div>
  )
}