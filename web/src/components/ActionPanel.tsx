import { ArrowRight, ChevronDown, FlaskConical, LoaderCircle, SquarePen, ThumbsUp } from 'lucide-react'
import { useState, type FormEvent } from 'react'
import type { Translation } from '../i18n'
import { MAX_MESSAGE } from '../lib/config'
import type { Action, Entry, Method, Mode } from '../lib/types'

interface Props {
  t: Translation
  mode: Mode
  entries: Entry[]
  readyToWrite: boolean
  busy: boolean
  onSubmit: (action: Action) => void
}

const tags = ['general', 'gno', 'state', 'render'] as const

export function ActionPanel({ t, mode, entries, readyToWrite, busy, onSubmit }: Props) {
  const [method, setMethod] = useState<Method>('RecordEntry')
  const [message, setMessage] = useState('')
  const [tag, setTag] = useState<(typeof tags)[number]>('general')
  const [requestedId, setRequestedId] = useState<number>()
  const options = [...entries].reverse()
  const entryId = options.some(({ id }) => id === requestedId) ? requestedId : options[0]?.id
  const vote = method === 'UpvoteEntry'

  function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    if (!readyToWrite || busy) return
    if (method === 'RecordEntry') onSubmit({ method, tag, message })
    else if (entryId !== undefined) onSubmit({ method, entryId })
  }

  return (
    <section className="panel action-panel" aria-labelledby="action-title">
      <div className="panel-head">
        <span className="panel-icon"><FlaskConical size={18} aria-hidden="true" /></span>
        <h3 id="action-title">{t.actions.title}</h3>
      </div>
      <form onSubmit={submit} className="action-form">
        <div className="segmented action-tabs" role="group" aria-label={t.actions.title}>
          <button type="button" aria-pressed={!vote} disabled={busy} onClick={() => setMethod('RecordEntry')}>
            <SquarePen size={15} />{t.actions.record}
          </button>
          <button type="button" aria-pressed={vote} disabled={busy} onClick={() => setMethod('UpvoteEntry')}>
            <ThumbsUp size={15} />{t.actions.vote}
          </button>
        </div>
        {vote ? (
          <div className="vote-field">
            <label className="field-label" htmlFor="entry">{t.actions.entry}</label>
            {options.length ? (
              <div className="select-wrap">
                <select id="entry" value={entryId} disabled={busy} onChange={(event) => setRequestedId(Number(event.target.value))}>
                  {options.map((entry) => <option value={entry.id} key={entry.id}>#{entry.id} · {entry.message}</option>)}
                </select>
                <ChevronDown size={15} aria-hidden />
              </div>
            ) : <p className="small-hint">{t.actions.emptyEntries}</p>}
            {!!options.length && <p className="entry-excerpt" dir="auto">{options.find(({ id }) => id === entryId)?.message}</p>}
          </div>
        ) : (
          <>
            <div>
              <label className="field-label" htmlFor="category">{t.actions.category}</label>
              <div className="select-wrap">
                <select id="category" value={tag} disabled={busy} onChange={(event) => setTag(event.target.value as typeof tag)}>
                  {tags.map((value) => <option value={value} key={value}>{t.tags[value]}</option>)}
                </select>
                <ChevronDown size={15} aria-hidden />
              </div>
            </div>
            <div>
              <div className="field-heading">
                <label className="field-label" htmlFor="message">{t.actions.message}</label>
                <button type="button" className="text-button" disabled={busy} onClick={() => { setMessage(t.actions.demoNote); setTag('state') }}>
                  {t.actions.example}
                </button>
              </div>
              <textarea id="message" value={message} placeholder={t.actions.placeholder} disabled={busy} dir="auto"
                onChange={(event) => setMessage(Array.from(event.target.value).slice(0, MAX_MESSAGE).join(''))} rows={3} />
              <span className="char-count">{Array.from(message).length}/{MAX_MESSAGE}</span>
            </div>
          </>
        )}
        <div className="form-footer">
          <button type="submit" className="button button-primary action-send" disabled={busy || !readyToWrite || (vote && entryId === undefined)}>
            {busy ? t.actions.processing : mode === 'sandbox' ? t.actions.run : t.actions.send}
            {busy ? <LoaderCircle size={16} className="spinner" /> : <ArrowRight size={16} className="directional" />}
          </button>
          <p className="small-hint">{mode === 'sandbox' ? t.actions.sandboxHint : t.actions.liveHint}</p>
        </div>
      </form>
    </section>
  )
}
