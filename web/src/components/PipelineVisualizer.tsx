import { Braces, Check, Code2, Database, Fingerprint, Globe, Workflow } from 'lucide-react'
import { motion } from 'framer-motion'
import contract from '../../../gno/r/realmlens/realmlens.gno?raw'
import type { Translation } from '../i18n'
import { REALM_PATH } from '../lib/config'
import type { Mode, Run } from '../lib/types'

const stages = [
  { key: 'sign', icon: Fingerprint },
  { key: 'execute', icon: Code2 },
  { key: 'persist', icon: Database },
  { key: 'render', icon: Globe },
] as const

const contractLines = contract.trimEnd().split('\n')
const tokenPattern = /(\/\/.*$|"(?:[^"\\]|\\.)*"|\b(?:func|for|range|if|else|return|panic|var|int|string|realm|nil)\b|\b\d+\b)/g

function syntax(line: string) {
  return line.split(tokenPattern).map((part, index) => {
    if (index % 2 === 0) return part
    return <span key={index} className={part.startsWith('//') ? 'syntax-comment' : part.startsWith('"') ? 'syntax-string' : 'syntax-keyword'}>{part}</span>
  })
}

function excerpt(step: number, vote: boolean) {
  let needles: string[]
  switch (step) {
    case 1:
      needles = vote ? ['if entries[i].ID == entryID'] : ['message = lensfmt.CleanText', 'panic("message cannot be empty")']
      break
    case 2:
      needles = vote ? ['entries[i].Upvotes++', 'totalVotes++'] : ['nextEntryID++', 'totalCalls++']
      break
    default:
      needles = ['out.WriteString("# RealmLens', 'out.WriteString("## Persistent globals']
  }
  const focus = contractLines.flatMap((line, index) => needles.some((needle) => line.includes(needle)) ? [index] : [])
  const start = Math.max(0, focus[0] - (step === 3 ? 2 : 1))
  return contractLines.slice(start, start + 7).map((line, index) => ({
    line, number: index + start + 1, focus: focus.includes(index + start),
  }))
}

interface Props {
  t: Translation
  mode: Mode
  run: Run | null
  selected: number
  onSelect: (index: number) => void
  busy: boolean
  account?: string
}

export function PipelineVisualizer({ t, mode, run, selected, onSelect, busy, account }: Props) {
  const selectedStage = t.stages[stages[selected].key]
  const vote = run?.action.method === 'UpvoteEntry'
  const callArgs = run ? run.action.method === 'UpvoteEntry' ? [String(run.action.entryId)] : [run.action.tag, run.action.message] : ['general', t.actions.demoNote]
  const lines = selected === 0 ? JSON.stringify({
    type: '/vm.m_call',
    caller: mode === 'sandbox' ? 'sandbox' : account ?? 'g1…',
    pkg_path: REALM_PATH,
    func: run?.action.method ?? 'RecordEntry',
    args: callArgs,
  }, null, 2).split('\n').map((line, index) => ({
    line, number: index + 1, focus: line.includes('"func"'),
  })) : excerpt(selected, vote)

  return (
    <section className="panel pipeline-panel" aria-labelledby="pipeline-title">
      <div className="panel-head between">
        <div className="panel-title">
          <span className="panel-icon"><Workflow size={18} /></span>
          <h3 id="pipeline-title">{t.pipeline.title}</h3>
        </div>
        <span className={'progress-pill ' + (run?.complete ? 'ok' : '')} role="status">
          {run?.complete ? <Check size={13} /> : <i />}
          {busy ? t.pipeline.running : run?.failed ? t.pipeline.stopped : run?.complete ? t.pipeline.done : t.pipeline.ready}
        </span>
      </div>
      <p className="panel-intro">{t.pipeline.intro}</p>
      <div className="pipeline-stages" aria-label={t.pipeline.title}>
        {stages.map(({ key, icon: Icon }, index) => {
          const completed = Boolean(run && (run.complete || run.stage > index))
          const current = Boolean(busy && run?.stage === index)
          return (
            <button key={key} type="button" aria-pressed={selected === index} aria-current={current ? 'step' : undefined}
              onClick={() => onSelect(index)} className={'stage' + (completed ? ' stage-complete' : '')}>
              <span className="stage-top">
                <Icon className="stage-icon" size={18} />
                <span className="stage-number">{completed ? <Check size={14} /> : '0' + (index + 1)}</span>
              </span>
              <strong>{t.stages[key].label}</strong>
              <small>{t.stages[key].description}</small>
            </button>
          )
        })}
      </div>
      <div className="code-window">
        <div className="code-head">
          <span><Braces size={15} />{selected === 0 ? t.pipeline.payload : 'realmlens.gno'}</span>
          <span className="code-lang">{selected === 0 ? 'JSON' : 'Gno'}</span>
        </div>
        <div className="code-body" tabIndex={0} role="region" aria-label={selected === 0 ? t.pipeline.payload : 'realmlens.gno'}>
          <pre>{lines.map(({ line, number, focus }) => (
            <span className={'code-line' + (focus ? ' code-focus' : '')} key={number}>
              <span className="code-number" aria-hidden>{number.toString().padStart(2, '0')}</span>
              <code>{syntax(line.replaceAll('\t', '  '))}</code>
              {focus && <motion.span key={String(selected) + number} className="code-scan" initial={{ opacity: 0 }} animate={{ opacity: 1 }} transition={{ duration: 0.3 }} />}
            </span>
          ))}</pre>
        </div>
      </div>
      <p className="stage-note">{selectedStage.note}</p>
    </section>
  )
}
