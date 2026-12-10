import { ArrowUpRight, Globe, PanelTop } from 'lucide-react'
import { useState } from 'react'
import ReactMarkdown from 'react-markdown'
import remarkGfm from 'remark-gfm'
import type { Translation } from '../i18n'
import { REALM_URL } from '../lib/config'
import type { Observation, Run } from '../lib/types'

export function RenderPreview({ t, observation, run }: { t: Translation; observation: Observation | null; run: Run | null }) {
  const [tab, setTab] = useState<'page' | 'markdown'>('page')
  const [beforeFor, setBeforeFor] = useState<Observation>()
  const showBefore = Boolean(run?.after && beforeFor === run.before)
  const selected = showBefore ? run?.before : observation

  return (
    <section className="panel render-panel" aria-labelledby="render-title">
      <div className="panel-head between">
        <div className="panel-title">
          <span className="panel-icon"><PanelTop size={18} /></span>
          <h3 id="render-title">{t.render.title}</h3>
        </div>
        <a className="text-link native-link" href={REALM_URL} target="_blank" rel="noreferrer">
          {t.render.native}<ArrowUpRight size={13} />
        </a>
      </div>
      <div className="segment-row">
        <div className="segmented compact" aria-label={t.render.title}>
          <button type="button" aria-pressed={tab === 'page'} onClick={() => setTab('page')}>{t.render.rendered}</button>
          <button type="button" aria-pressed={tab === 'markdown'} onClick={() => setTab('markdown')}>{t.render.markdown}</button>
        </div>
        {run?.after && (
          <div className="segmented compact" aria-label={t.state.changes}>
            <button type="button" aria-pressed={showBefore} onClick={() => setBeforeFor(run.before)}>{t.render.before}</button>
            <button type="button" aria-pressed={!showBefore} onClick={() => setBeforeFor(undefined)}>{t.render.after}</button>
          </div>
        )}
      </div>
      {!selected ? (
        <div className="panel-empty"><Globe size={23} /><p>{t.render.waiting}</p></div>
      ) : tab === 'page' ? (
        <div className="markdown-preview" tabIndex={0} role="region" aria-label={t.render.rendered}>
          <ReactMarkdown remarkPlugins={[remarkGfm]} skipHtml components={{
            h1: ({ children }) => <h4>{children}</h4>,
            h2: ({ children }) => <h5>{children}</h5>,
            table: ({ children }) => <div className="render-table-wrap"><table>{children}</table></div>,
          }}>{selected.markdown}</ReactMarkdown>
        </div>
      ) : (
        <pre className="raw-panel render-raw" tabIndex={0} aria-label={t.render.markdown}>{selected.markdown}</pre>
      )}
    </section>
  )
}
