import { ArrowUpRight, ThumbsUp } from 'lucide-react'
import { useState } from 'react'
import type { Translation } from '../i18n'
import { REALM_URL } from '../lib/config'
import type { Observation, Run } from '../lib/types'

interface Props {
  t: Translation
  observation: Observation | null
  run: Run | null
  number: Intl.NumberFormat
}

export function RenderPreview({ t, observation, run, number }: Props) {
  const [tab, setTab] = useState<'notes' | 'markdown'>('notes')
  const [beforeFor, setBeforeFor] = useState<Observation>()
  const [showAll, setShowAll] = useState(false)
  const showBefore = Boolean(run?.after && beforeFor === run.before)
  const selected = showBefore ? run?.before : observation
  const entries = (selected?.state.entries ?? []).slice().reverse()
  const affected = run?.receipt?.entryId ?? (run?.after && (
    run.action.method === 'UpvoteEntry' ? run.action.entryId : run.after.state.nextEntryID - 1
  ))

  return (
    <section className="panel render-panel" aria-labelledby="render-title">
      <div className="panel-head between">
        <div>
          <h3 id="render-title">{t.render.title}</h3>
          <a className="text-link" href={REALM_URL} target="_blank" rel="noreferrer">
            {t.render.native}<ArrowUpRight size={14} aria-hidden="true" />
          </a>
        </div>
        <div className="segmented compact" aria-label={t.render.title}>
          <button type="button" aria-pressed={tab === 'notes'} onClick={() => setTab('notes')}>{t.render.notes}</button>
          <button type="button" aria-pressed={tab === 'markdown'} onClick={() => setTab('markdown')}>Markdown</button>
        </div>
      </div>
      {run?.after && (
        <div className="version-row" aria-label={t.state.changes}>
          <button type="button" aria-pressed={showBefore} onClick={() => setBeforeFor(run.before)}>{t.state.before}</button>
          <button type="button" aria-pressed={!showBefore} onClick={() => setBeforeFor(undefined)}>{t.state.after}</button>
        </div>
      )}
      {!selected ? (
        <p className="small-hint">{t.render.waiting}</p>
      ) : tab === 'markdown' ? (
        <pre className="raw-panel" dir="ltr" lang="en" tabIndex={0} aria-label="Markdown">{selected.markdown}</pre>
      ) : entries.length > 0 ? (
        <>
          <ul className="realm-notes">
            {entries.slice(0, showAll ? entries.length : 4).map((entry) => (
              <li key={entry.id} className={!showBefore && entry.id === affected ? 'note-affected' : undefined}>
                <bdi className="note-id">#{number.format(entry.id)}</bdi>
                <div>
                  <strong dir="auto">{Object.hasOwn(t.tags, entry.tag) ? t.tags[entry.tag as keyof typeof t.tags] : entry.tag}</strong>
                  <p dir="auto">{entry.message}</p>
                  <span className="note-block">{t.status.height.replace('{height}', number.format(entry.blockHeight))}</span>
                </div>
                <span className="note-votes" aria-label={t.state.votes + ' ' + number.format(entry.upvotes)}>
                  <ThumbsUp size={15} aria-hidden="true" /> <bdi>{number.format(entry.upvotes)}</bdi>
                </span>
              </li>
            ))}
          </ul>
          {entries.length > 4 && (
            <button type="button" className="text-button" aria-expanded={showAll} onClick={() => setShowAll(!showAll)}>
              {showAll ? t.render.fewer : t.render.more}
            </button>
          )}
        </>
      ) : <p className="small-hint">{t.actions.emptyEntries}</p>}
    </section>
  )
}
