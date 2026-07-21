import React from 'react'
import { Link } from 'react-router-dom'

const pipelineStages = [
  { id: '01', label: 'Ingest', detail: 'PDF, DOCX, TXT parsed and chunked' },
  { id: '02', label: 'Embed', detail: 'Chunks converted to vector embeddings' },
  { id: '03', label: 'Retrieve', detail: 'Qdrant finds the nearest matching chunks' },
  { id: '04', label: 'Answer', detail: 'Gemini generates a grounded response' },
]

const features = [
  {
    title: 'Project workspaces',
    body: 'Group requirement docs, API specs, and design files by project so retrieval never mixes contexts.',
  },
  {
    title: 'Grounded answers',
    body: 'Every response cites the source document it was pulled from — no guessing where an answer came from.',
  },
  {
    title: 'Built for engineering docs',
    body: 'Tuned for architecture notes, API references, and meeting notes, not generic web content.',
  },
]

export default function Home() {
  return (
    <div className="min-h-screen blueprint-bg text-ink-100 font-body">
      {/* Nav */}
      <header className="flex items-center justify-between px-6 md:px-10 h-20">
        <div className="flex items-center gap-2.5">
          <span className="w-8 h-8 rounded-md bg-amber-500 flex items-center justify-center font-mono text-sm font-bold text-graphite-950">
            E
          </span>
          <span className="font-display font-semibold text-lg tracking-tight">EEIP</span>
        </div>
        <nav className="flex items-center gap-3">
          <Link to="/login" className="btn-ghost text-sm">
            Log in
          </Link>
          <Link to="/register" className="btn-primary text-sm">
            Get started
          </Link>
        </nav>
      </header>

      {/* Hero */}
      <section className="px-6 md:px-10 pt-16 pb-24 max-w-7xl mx-auto grid lg:grid-cols-2 gap-16 items-center">
        <div>
          <div className="label-eyebrow mb-5">Engineering knowledge, queryable</div>
          <h1 className="font-display font-semibold text-4xl md:text-5xl leading-[1.08] tracking-tight text-ink-100">
            Your team's docs, <span className="text-amber-500">indexed</span> and{' '}
            <span className="text-cyan-300">answerable</span>.
          </h1>
          <p className="mt-6 text-ink-400 text-base leading-relaxed max-w-lg">
            Upload requirement docs, architecture notes, and API references. Ask a question in plain
            language and get an answer grounded in the exact document it came from — not a guess.
          </p>
          <div className="mt-9 flex items-center gap-4">
            <Link to="/register" className="btn-primary">
              Create your workspace
            </Link>
            <Link to="/login" className="btn-secondary">
              I have an account
            </Link>
          </div>
          <div className="mt-10 flex items-center gap-6 font-mono text-xs text-ink-500">
            <span>React</span>
            <span className="w-1 h-1 rounded-full bg-graphite-600" />
            <span>Spring Boot</span>
            <span className="w-1 h-1 rounded-full bg-graphite-600" />
            <span>FastAPI + RAG</span>
          </div>
        </div>

        {/* Signature element: RAG pipeline schematic */}
        <div className="card p-6 md:p-8 relative">
          <div className="label-eyebrow mb-6">Retrieval pipeline</div>
          <div className="flex flex-col gap-0">
            {pipelineStages.map((stage, idx) => (
              <div key={stage.id} className="relative pl-10 pb-8 last:pb-0">
                {idx !== pipelineStages.length - 1 && (
                  <span className="absolute left-[15px] top-6 bottom-0 w-px bg-graphite-700" />
                )}
                <span className="absolute left-0 top-0 w-8 h-8 rounded-md bg-graphite-800 border border-graphite-600 flex items-center justify-center font-mono text-[11px] text-cyan-300">
                  {stage.id}
                </span>
                <p className="font-display font-medium text-ink-100">{stage.label}</p>
                <p className="text-sm text-ink-500 mt-1">{stage.detail}</p>
              </div>
            ))}
          </div>
          <div className="absolute -bottom-3 -right-3 w-16 h-16 border-r border-b border-cyan-400/20 rounded-br-2xl pointer-events-none" />
        </div>
      </section>

      {/* Features */}
      <section className="px-6 md:px-10 py-20 border-t border-graphite-800">
        <div className="max-w-7xl mx-auto">
          <div className="label-eyebrow mb-3">Why EEIP</div>
          <h2 className="font-display font-semibold text-2xl md:text-3xl text-ink-100 max-w-xl">
            Built for engineering docs, not another chatbot.
          </h2>

          <div className="mt-12 grid md:grid-cols-3 gap-6">
            {features.map((f) => (
              <div key={f.title} className="card p-6">
                <h3 className="font-display font-medium text-ink-100 mb-2">{f.title}</h3>
                <p className="text-sm text-ink-400 leading-relaxed">{f.body}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      <footer className="px-6 md:px-10 py-10 border-t border-graphite-800 flex items-center justify-between text-xs text-ink-500 font-mono">
        <span>EEIP — Enterprise Engineering Intelligence Platform</span>
        <span>Phase 1 · Core platform</span>
      </footer>
    </div>
  )
}
