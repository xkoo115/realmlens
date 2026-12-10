import { ArrowUpRight, Braces, Database, Minus, Plus } from 'lucide-react'
import { useState } from 'react'
import type { Translation } from '../i18n'
import { MAX_ENTRIES } from '../lib/config'
import type { Observation, Run, Snapshot } from '../lib/types'

function diff(before: Snapshot, after: Snapshot, t: Translation) {
  const globals = ['totalCalls', 'totalVotes', 'nextEntryID', 'lastCaller', 'lastAction'] as const
  const rows: { label: string; from: string; to: string }[] = []
  for (const key of globals) {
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
    if (!current.has(entry.id)) rows.push({ label: 'entries[#' + entry.id + ']', from: t.state.removed, to: '' })
  }
  return rows
}

interface Props {
  t: Translation
  observation: Observation | null
  run: Run | null
  number: Intl.NumberFormat
}

export function StateInspector({ t, observation, run, number }: Props) {
  const [tab, setTab] = useState<'changes' | 'json'>('changes')
  const state = observation?.state
  const data = run?.after ? diff(run.before.state, run.after.state, t) : []
  const tier = observation?.tier
  const marker = tier === 'chain' ? t.status.chain : tier === 'simulation' ? t.status.simulation : t.status.sample

  return (
    <section className="panel state-panel" aria-labelledby="state-title">
      <div className="panel-head between">
        <div className="panel-title">
          <span className="panel-icon"><Database size={18} /></span>
          <h3 id="state-title">{t.state.title}</h3>
        </div>
        {observation && <span className={'data-chip ' + tier}><i />{marker}</span>}
      </div>
      <div className="state-metrics">
        <div><span>{t.state.calls}</span><strong>{state ? number.format(state.totalCalls) : '—'}</strong></div>
        <div><span>{t.state.votes}</span><strong>{state ? number.format(state.totalVotes) : '—'}</strong></div>
        <div><span>{t.state.entries}</span><strong>{state ? state.entries.length : '—'}<small> / {MAX_ENTRIES}</small></strong></div>
      </div>
      <div className="segment-row">
        <div className="segmented compact" aria-label={t.state.title}>
          <button type="button" aria-pressed={tab === 'changes'} onClick={() => setTab('changes')}>{t.state.changes}</button>
          <button type="button" aria-pressed={tab === 'json'} onClick={() => setTab('json')}>{t.state.json}</button>
        </div>
        {tier === 'chain' && observation && <small className="mono muted">{t.status.height.replace('{height}', number.format(observation.height))}</small>}
      </div>
      {tab === 'json' && state ? (
        <pre className="raw-panel" tabIndex={0} aria-label={t.state.json}>{JSON.stringify(state, null, 2)}</pre>
      ) : data.length && tab === 'changes' ? (
        <div className="diff-scroll" tabIndex={0} role="region" aria-label={t.state.changes}>
          <table className="diff-table">
            <thead><tr><th>{t.state.variable}</th><th>{t.state.before}</th><th>{t.state.after}</th></tr></thead>
            <tbody>{data.map(({ label, from, to }) => (
              <tr key={label}>
                <td><code>{label}</code></td>
                <td title={from}><span className="diff-from"><Minus size={12} />{from || '—'}</span></td>
                <td title={to}><span className="diff-to"><Plus size={12} />{to || '—'}</span></td>
              </tr>
            ))}</tbody>
          </table>
        </div>
      ) : (
        <div className="panel-empty">
          <Braces size={23} />
          <p>{!state ? t.state.fetching : run?.failed ? t.state.runFailed : t.state.empty}</p>
        </div>
      )}
      {run?.after && (
        <div className="snapshot-caption">
          <ArrowUpRight size={14} aria-hidden />
          {run.receipt ? t.status.confirmed.replace('{height}', number.format(run.receipt.height)).replace('{entry}', String(run.receipt.entryId)) : t.status.simulated}
        </div>
      )}
    </section>
  )
}
