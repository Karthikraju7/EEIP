import React from 'react'

export default function ChatMessage({ role, content, referencedDocument, timestamp }) {
  const isUser = role === 'user'

  return (
    <div className={`flex ${isUser ? 'justify-end' : 'justify-start'}`}>
      <div className={`max-w-[75%] flex flex-col gap-1.5 ${isUser ? 'items-end' : 'items-start'}`}>
        <div
          className={`px-4 py-3 rounded-2xl text-sm leading-relaxed ${
            isUser
              ? 'bg-amber-500 text-graphite-950 rounded-br-sm font-medium'
              : 'bg-graphite-850 border border-graphite-700 text-ink-200 rounded-bl-sm'
          }`}
        >
          {content}
        </div>
        {referencedDocument && (
          <span className="font-mono text-[10px] text-cyan-400 px-1">
            source: {referencedDocument}
          </span>
        )}
        {timestamp && <span className="text-[10px] text-ink-500 px-1">{timestamp}</span>}
      </div>
    </div>
  )
}
