import { ArrowRight, Check } from 'lucide-react'
import { useState } from 'react'
import type { Translation } from '../i18n'
import { MAX_ENTRIES } from '../lib/config'
import type { Observation, Run, Snapshot } from '../lib/types'

function changedVariables(before: Snapshot, after: Snapshot, t: Translation) {
  const rows: { label: string; from: string; to: string }[] = []
  for (const key of ['nextEntryID', 'lastAction', 'lastCaller'] as const) {
    if (before[key] !== after[key]) rows.push({ label: key, from: String(before[key]), to: String(after[key]) })
  }
  const previous = new Map(before.entries.map((entry) => [entry.id, entry]))
  const current = new Map(after.entries.map((entry) => [entry.id, entry]))
  for (const entry of after.entries) {
    const old = previous.get(entry.id)
    if (!old) rows.push({ label: 'entries[#' + entry.id + ']', from: '', to: t.state.added })
    else if (old.upvotes !== entry.upvotes) {
      rows.push({ label: 'entries[#' + entry.id + '].upvotes', from: String(old.upvotes), to: String(entry.upvotes) })
    }
  }
  for (const entry of before.entries) {
    if (!current.has(entry.id)) rows.push({ label: 'entries[#' + entry.id + ']', from: '', to: t.state.removed })
  }
  return rows
}

interface Props {
  t: Translation
  observation: Observation | null
  run: Run | null
  number: Intl.NumberFormat
}

interface MetricProps {
  label: string
  before?: number
  after: number
  limit?: number
  beforeLabel: string
  afterLabel: string
  format: (value: number) => string
}

function Metric({ label, before, after, limit, beforeLabel, afterLabel, format }: MetricProps) {
  const scale = limit ?? Math.max(5, Math.ceil(Math.max(before ?? 0, after) / 5) * 5)
  const comparison = before !== undefined
  const delta = after - (before ?? after)
  return (
    <li className="metric">
      <div className="metric-label">
        <strong>{label}</strong>
        {comparison && delta !== 0 && <span className="metric-delta"><bdi>{delta > 0 ? '+' : ''}{format(delta)}</bdi></span>}
      </div>
      <div className="metric-tracks">
        {comparison && (
          <div className="metric-row metric-before">
            <span>{beforeLabel}</span>
            <div className="metric-track" aria-hidden="true"><i style={{ inlineSize: (before / scale) * 100 + '%' }} /></div>
            <bdi>{format(before)}</bdi>
          </div>
        )}
        <div className="metric-row metric-after">
          {comparison && <span>{afterLabel}</span>}
          <div className="metric-track" aria-hidden="true"><i style={{ inlineSize: (after / scale) * 100 + '%' }} /></div>
          <bdi>{format(after)}{limit ? ' / ' + format(limit) : ''}</bdi>
        </div>
      </div>
    </li>
  )
}

export function StateInspector({ t, observation, run, number }: Props) {
  const [tab, setTab] = useState<'changes' | 'json'>('changes')
  const state = observation?.state
  const before = run?.after ? run.before.state : undefined
  const changes = before && state ? changedVariables(before, state, t) : []
  const tier = observation?.tier
  const marker = tier ? t.status[tier] : undefined

  return (
    <section className="panel state-panel" aria-labelledby="state-title">
      <div className="panel-head between">
        <div>
          <h3 id="state-title">{t.state.title}</h3>
          {marker && <p className="panel-context">
            {marker}{tier === 'chain' && observation && ' / ' + t.status.height.replace('{height}', number.format(observation.height))}
          </p>}
        </div>
        <div className="segmented compact" aria-label={t.state.title}>
          <button type="button" aria-pressed={tab === 'changes'} onClick={() => setTab('changes')}>{t.state.changes}</button>
          <button type="button" aria-pressed={tab === 'json'} onClick={() => setTab('json')}>JSON</button>
        </div>
      </div>

      {tab === 'json' && state ? (
        <pre className="raw-panel" dir="ltr" tabIndex={0} aria-label="JSON">{JSON.stringify(state, null, 2)}</pre>
      ) : state ? (
        <>
          <ul className="metrics" aria-label={t.state.title}>
            <Metric label={t.state.calls} before={before?.totalCalls} after={state.totalCalls}
              beforeLabel={t.state.before} afterLabel={t.state.after} format={number.format} />
            <Metric label={t.state.votes} before={before?.totalVotes} after={state.totalVotes}
              beforeLabel={t.state.before} afterLabel={t.state.after} format={number.format} />
            <Metric label={t.state.entries} before={before?.entries.length} after={state.entries.length} limit={MAX_ENTRIES}
              beforeLabel={t.state.before} afterLabel={t.state.after} format={number.format} />
          </ul>
          {changes.length > 0 ? (
            <details className="state-variables">
              <summary>{t.state.variables}</summary>
              <ul>{changes.map((row) => (
                <li key={row.label}>
                  <code dir="ltr">{row.label}</code>
                  {row.from && <><bdi dir="auto">{row.from}</bdi><ArrowRight className="directional" size={14} aria-hidden="true" /></>}
                  <bdi dir="auto">{row.to}</bdi>
                </li>
              ))}</ul>
            </details>
          ) : <p className="small-hint">{run?.failed ? t.state.runFailed : t.state.empty}</p>}
        </>
      ) : <p className="small-hint">{t.state.fetching}</p>}

      {run?.after && (
        <p className="snapshot-caption" role="status">
          <Check size={16} aria-hidden="true" />
          {run.receipt ? t.status.confirmed.replace('{height}', number.format(run.receipt.height)).replace('{entry}', number.format(run.receipt.entryId)) : t.status.simulated}
        </p>
      )}
    </section>
  )
}
