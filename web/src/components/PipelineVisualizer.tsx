import { Braces, Check, Code2, Database, Fingerprint, Globe, Play } from 'lucide-react'
import { useEffect, useState } from 'react'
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
  const [replay, setReplay] = useState<{ run: Run; stage: number }>()
  const [sourceOpen, setSourceOpen] = useState(() => window.matchMedia('(min-width: 791px)').matches)
  const replaying = replay && replay.run === run ? replay : undefined
  const stageIndex = replaying?.stage ?? selected
  const progress = replaying?.stage ?? run?.stage ?? 0
  const selectedStage = t.stages[stages[stageIndex].key]

  useEffect(() => {
    if (!replaying) return
    const timer = window.setTimeout(() => {
      if (replaying.stage === stages.length - 1) {
        onSelect(replaying.stage)
        setReplay(undefined)
      } else {
        setReplay({ ...replaying, stage: replaying.stage + 1 })
      }
    }, 650)
    return () => window.clearTimeout(timer)
  }, [replaying, onSelect])
  const vote = run?.action.method === 'UpvoteEntry'
  const callArgs = run ? run.action.method === 'UpvoteEntry' ? [String(run.action.entryId)] : [run.action.tag, run.action.message] : ['general', t.actions.demoNote]
  const lines = stageIndex === 0 ? JSON.stringify({
    type: '/vm.m_call',
    caller: mode === 'sandbox' ? 'sandbox' : account ?? 'g1…',
    pkg_path: REALM_PATH,
    func: run?.action.method ?? 'RecordEntry',
    args: callArgs,
  }, null, 2).split('\n').map((line, index) => ({
    line, number: index + 1, focus: line.includes('"func"'),
  })) : excerpt(stageIndex, vote)

  return (
    <section className="panel pipeline-panel" aria-labelledby="pipeline-title">
      <div className="panel-head between">
        <h3 id="pipeline-title">{t.pipeline.title}</h3>
        {run?.complete && !busy && (
          <button type="button" className="replay-button" onClick={() => setReplay({ run, stage: 0 })} disabled={Boolean(replaying)}>
            <Play size={15} aria-hidden="true" />{t.pipeline.replay}
          </button>
        )}
      </div>
      <div className="pipeline-rail" aria-label={t.pipeline.title}>
        <div className="pipeline-line" aria-hidden="true"><i style={{ inlineSize: progress / (stages.length - 1) * 100 + '%' }} /></div>
        {stages.map(({ key, icon: Icon }, index) => {
          const completed = Boolean(replaying ? index < replaying.stage : run && (run.complete || run.stage > index))
          const current = Boolean((busy || replaying) && progress === index)
          return (
            <button key={key} type="button" aria-pressed={stageIndex === index} aria-current={current ? 'step' : undefined}
              onClick={() => { setReplay(undefined); onSelect(index) }} className="stage" data-complete={completed}>
              <span className="stage-node">{completed ? <Check size={18} aria-hidden="true" /> : <Icon size={18} aria-hidden="true" />}</span>
              <strong>{t.stages[key].label}</strong>
              <small>{t.stages[key].description}</small>
            </button>
          )
        })}
      </div>
      <div className="stage-explanation">
        <strong>{selectedStage.label}</strong>
        <p>{selectedStage.note}</p>
      </div>
      <details className="pipeline-source" open={sourceOpen} onToggle={(event) => setSourceOpen(event.currentTarget.open)}>
        <summary><Braces size={16} aria-hidden="true" />{t.pipeline.source}</summary>
        <div className="code-window" dir="ltr">
          <div className="code-head"><span>{stageIndex === 0 ? 'MsgCall' : 'realmlens.gno'}</span><span>{stageIndex === 0 ? 'JSON' : 'Gno'}</span></div>
          <div className="code-body" tabIndex={0} role="region" aria-label={stageIndex === 0 ? 'MsgCall' : 'realmlens.gno'}>
            <pre>{lines.map(({ line, number, focus }) => (
              <span className={'code-line' + (focus ? ' code-focus' : '')} key={number}>
                <span className="code-number" aria-hidden="true">{number.toString().padStart(2, '0')}</span>
                <code>{syntax(line.replaceAll('\\t', '  '))}</code>
              </span>
            ))}</pre>
          </div>
        </div>
      </details>
      <p className="pipeline-status" role="status">
        {busy || replaying ? t.pipeline.running : run?.failed ? t.pipeline.stopped : run?.complete ? t.pipeline.done : t.pipeline.ready}
      </p>
    </section>
  )
}
