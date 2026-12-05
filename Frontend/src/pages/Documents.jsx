import React, { useEffect, useRef, useState } from 'react'
import { useParams } from 'react-router-dom'
import DocumentCard from '../components/DocumentCard'
import LoadingSpinner from '../components/LoadingSpinner'
import * as documentService from '../services/documentService'

const ACCEPTED = '.pdf,.docx,.txt'

export default function Documents() {
  const { projectId } = useParams()
  const [documents, setDocuments] = useState([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState(null)
  const [uploading, setUploading] = useState(false)
  const [progress, setProgress] = useState(0)
  const [retryingId, setRetryingId] = useState(null)
  const fileInputRef = useRef(null)
  const versionInputRef = useRef(null)
  const versionTargetRef = useRef(null)

  const loadDocuments = async (silent = false) => {
    if (!silent) setLoading(true)
    setError(null)
    try {
      const data = await documentService.getDocuments(projectId)
      setDocuments(Array.isArray(data) ? data : data.documents || [])
    } catch (err) {
      setError('Could not load documents.')
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => {
    loadDocuments()
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [projectId])

  const errorMessage = (err, fallback) =>
    err.response?.data?.message || err.response?.data?.error || fallback

  const reportIfFailed = (created) => {
    if (created?.status === 'FAILED') {
      setError(
        `${created.documentName} was uploaded but could not be indexed${
          created.failureReason ? `: ${created.failureReason}` : '.'
        } Use Retry on the document.`
      )
    }
  }

  const handleFileSelect = async (e) => {
    const file = e.target.files?.[0]
    if (!file) return
    setUploading(true)
    setProgress(0)
    setError(null)
    try {
      const created = await documentService.uploadDocument(projectId, file, setProgress)
      await loadDocuments(true)
      reportIfFailed(created)
    } catch (err) {
      setError(errorMessage(err, 'Upload failed. Only PDF, DOCX, and TXT are supported.'))
    } finally {
      setUploading(false)
      setProgress(0)
      if (fileInputRef.current) fileInputRef.current.value = ''
    }
  }

  const handleUploadVersionClick = (doc) => {
    if (uploading) return
    versionTargetRef.current = doc
    versionInputRef.current?.click()
  }

  const handleVersionSelect = async (e) => {
    const file = e.target.files?.[0]
    const target = versionTargetRef.current
    if (versionInputRef.current) versionInputRef.current.value = ''
    if (!file || !target) return

    const note = window.prompt('What changed in this version? (optional)', '')
    if (note === null) return

    setUploading(true)
    setProgress(0)
    setError(null)
    try {
      const created = await documentService.uploadNewVersion(target.id, file, note.trim(), setProgress)
      await loadDocuments(true)
      reportIfFailed(created)
    } catch (err) {
      setError(errorMessage(err, 'Could not upload the new version.'))
    } finally {
      setUploading(false)
      setProgress(0)
      versionTargetRef.current = null
    }
  }

  const handleRetry = async (doc) => {
    setRetryingId(doc.id)
    setError(null)
    try {
      const updated = await documentService.retryDocument(doc.id)
      await loadDocuments(true)
      if (updated.status === 'FAILED') {
        setError(updated.failureReason || 'Indexing failed again. Please try later.')
      }
    } catch (err) {
      setError('Retry failed. Please try again.')
    } finally {
      setRetryingId(null)
    }
  }

  const handleDelete = async (doc) => {
    const name = doc.documentName || doc.document_name
    const count = doc.versions?.length || 1
    const message =
      count > 1
        ? `Delete "${name}" and all ${count} versions? This cannot be undone.`
        : `Delete "${name}"? This cannot be undone.`
    if (!window.confirm(message)) return

    const id = doc.id
    setDocuments((prev) => prev.filter((d) => d.id !== id))
    try {
      await documentService.deleteDocument(id)
    } catch (err) {
      setError('Could not delete the document.')
      loadDocuments(true)
    }
  }

  const handleDownload = async (doc) => {
    try {
      const blob = await documentService.downloadDocument(doc.id, doc.documentName || doc.document_name)
      const url = window.URL.createObjectURL(blob)
      const a = document.createElement('a')
      a.href = url
      a.download = doc.documentName || doc.document_name || 'document'
      a.click()
      window.URL.revokeObjectURL(url)
    } catch (err) {
      setError('Could not download the document.')
    }
  }

  const uploadLabel = !uploading
    ? 'Upload document'
    : progress >= 100
      ? 'Processing…'
      : `Uploading… ${progress}%`

  return (
    <div>
      <div className="flex items-center justify-between mb-6">
        <div>
          <h2 className="font-display font-medium text-lg text-ink-100">Documents</h2>
          <p className="text-xs text-ink-500 mt-1">Supports PDF, DOCX, and TXT</p>
        </div>
        <label className="btn-primary cursor-pointer">
          {uploadLabel}
          <input
            ref={fileInputRef}
            type="file"
            accept={ACCEPTED}
            className="hidden"
            onChange={handleFileSelect}
            disabled={uploading}
          />
        </label>
        <input
          ref={versionInputRef}
          type="file"
          accept={ACCEPTED}
          className="hidden"
          onChange={handleVersionSelect}
        />
      </div>

      {error && (
        <p className="text-sm text-red-400 bg-red-500/10 border border-red-500/20 rounded-lg px-4 py-3 mb-6">
          {error}
        </p>
      )}

      {loading ? (
        <LoadingSpinner label="Loading documents" />
      ) : documents.length === 0 ? (
        <div className="card p-12 text-center">
          <p className="font-display text-ink-200 mb-2">No documents yet</p>
          <p className="text-sm text-ink-500">Upload a PDF, DOCX, or TXT file to get started.</p>
        </div>
      ) : (
        <div className="flex flex-col gap-3">
          {documents.map((doc) => (
            <DocumentCard
              key={doc.familyId ?? doc.id}
              document={doc}
              onDelete={handleDelete}
              onDownload={handleDownload}
              onRetry={handleRetry}
              onUploadVersion={handleUploadVersionClick}
              onCompare={(version) => documentService.getVersionChanges(version.id)}
              retryingId={retryingId}
            />
          ))}
        </div>
      )}
    </div>
  )
}