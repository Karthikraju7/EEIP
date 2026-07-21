import React, { useEffect, useRef, useState } from 'react'
import { useParams } from 'react-router-dom'
import ChatMessage from '../components/ChatMessage'
import LoadingSpinner from '../components/LoadingSpinner'
import * as chatService from '../services/chatService'

const EXAMPLE_QUESTIONS = [
  'Explain JWT Authentication.',
  'Summarize this document.',
  'What does this API do?',
  'Explain the authentication flow.',
]

export default function AIChat() {
  const { projectId } = useParams()
  const [messages, setMessages] = useState([])
  const [input, setInput] = useState('')
  const [loadingHistory, setLoadingHistory] = useState(true)
  const [sending, setSending] = useState(false)
  const [error, setError] = useState(null)
  const bottomRef = useRef(null)

  useEffect(() => {
    setLoadingHistory(true)
    chatService
      .getChatHistory(projectId)
      .then((data) => {
        const history = Array.isArray(data) ? data : data.conversations || []
        const flattened = history.flatMap((c) => [
          { role: 'user', content: c.question, timestamp: c.timestamp },
          { role: 'assistant', content: c.answer, referencedDocument: c.referencedDocument },
        ])
        setMessages(flattened)
      })
      .catch(() => {
        // No history yet, or backend not wired up — start with an empty thread.
        setMessages([])
      })
      .finally(() => setLoadingHistory(false))
  }, [projectId])

  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: 'smooth' })
  }, [messages, sending])

  const sendQuestion = async (question) => {
    if (!question.trim() || sending) return
    setError(null)
    setMessages((prev) => [...prev, { role: 'user', content: question }])
    setInput('')
    setSending(true)
    try {
      const data = await chatService.askQuestion(projectId, question)
      setMessages((prev) => [
        ...prev,
        {
          role: 'assistant',
          content: data.answer,
          referencedDocument: data.referencedDocument || data.referenced_document,
        },
      ])
    } catch (err) {
      setError('The AI service is not reachable yet. This will work once Phase 2 (RAG) is wired in.')
    } finally {
      setSending(false)
    }
  }

  const handleSubmit = (e) => {
    e.preventDefault()
    sendQuestion(input)
  }

  return (
    <div className="flex flex-col h-[calc(100vh-14rem)] min-h-[420px]">
      <div className="flex-1 overflow-y-auto flex flex-col gap-4 pr-1">
        {loadingHistory ? (
          <LoadingSpinner label="Loading conversation" />
        ) : messages.length === 0 ? (
          <div className="card p-8 text-center m-auto max-w-md">
            <p className="font-display text-ink-200 mb-2">Ask something about this project</p>
            <p className="text-sm text-ink-500 mb-5">
              Answers are grounded in the documents uploaded to this project.
            </p>
            <div className="flex flex-col gap-2">
              {EXAMPLE_QUESTIONS.map((q) => (
                <button
                  key={q}
                  onClick={() => sendQuestion(q)}
                  className="text-left text-sm px-3 py-2 rounded-lg border border-graphite-700 text-ink-400 hover:border-cyan-400/50 hover:text-ink-100 transition-colors font-mono"
                >
                  {q}
                </button>
              ))}
            </div>
          </div>
        ) : (
          messages.map((m, i) => <ChatMessage key={i} {...m} />)
        )}
        {sending && <ChatMessage role="assistant" content="Thinking…" />}
        <div ref={bottomRef} />
      </div>

      {error && (
        <p className="text-sm text-amber-400 bg-amber-500/10 border border-amber-500/20 rounded-lg px-4 py-3 my-4">
          {error}
        </p>
      )}

      <form onSubmit={handleSubmit} className="flex gap-3 pt-4 border-t border-graphite-700 mt-4">
        <input
          value={input}
          onChange={(e) => setInput(e.target.value)}
          placeholder="Ask a question about this project's documents…"
          className="input-field flex-1"
          disabled={sending}
        />
        <button type="submit" disabled={sending || !input.trim()} className="btn-primary shrink-0">
          Send
        </button>
      </form>
    </div>
  )
}
