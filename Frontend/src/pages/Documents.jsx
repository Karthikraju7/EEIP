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
  const fileInputRef = useRef(null)

  const loadDocuments = async () => {
    setLoading(true)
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

  const handleFileSelect = async (e) => {
    const file = e.target.files?.[0]
    if (!file) return
    setUploading(true)
    setProgress(0)
    setError(null)
    try {
      await documentService.uploadDocument(projectId, file, setProgress)
      await loadDocuments()
    } catch (err) {
      setError('Upload failed. Only PDF, DOCX, and TXT are supported.')
    } finally {
      setUploading(false)
      setProgress(0)
      if (fileInputRef.current) fileInputRef.current.value = ''
    }
  }

  const handleDelete = async (doc) => {
    const id = doc.id
    setDocuments((prev) => prev.filter((d) => d.id !== id))
    try {
      await documentService.deleteDocument(id)
    } catch (err) {
      setError('Could not delete the document.')
      loadDocuments()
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

  return (
    <div>
      <div className="flex items-center justify-between mb-6">
        <div>
          <h2 className="font-display font-medium text-lg text-ink-100">Documents</h2>
          <p className="text-xs text-ink-500 mt-1">Supports PDF, DOCX, and TXT</p>
        </div>
        <label className="btn-primary cursor-pointer">
          {uploading ? `Uploading… ${progress}%` : 'Upload document'}
          <input
            ref={fileInputRef}
            type="file"
            accept={ACCEPTED}
            className="hidden"
            onChange={handleFileSelect}
            disabled={uploading}
          />
        </label>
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
            <DocumentCard key={doc.id} document={doc} onDelete={handleDelete} onDownload={handleDownload} />
          ))}
        </div>
      )}
    </div>
  )
}
