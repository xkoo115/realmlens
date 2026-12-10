import { Box, ChevronLeft, ChevronRight } from 'lucide-react'
import { useEffect, useState } from 'react'
import type { Translation } from '../i18n'
import demoBlocks from '../lib/demoBlocks.json'
import { BLOCK_WINDOW, fetchBlocks } from '../lib/gnoClient'
import { CHAIN_ID } from '../lib/config'
import type { BlockSummary, Observation } from '../lib/types'

const demoHeight = 1760909

function BlockHash({ hash }: { hash: string | null }) {
  if (!hash) return <span>—</span>
  return (
    <details className="block-hash">
      <summary dir="ltr"><code>{hash.slice(0, 10)}…{hash.slice(-6)}</code></summary>
      <code dir="ltr">{hash}</code>
    </details>
  )
}

interface Props {
  t: Translation
  snapshot: Observation | null
  receiptHeight?: number
  refreshIndex: number
  onRefresh: () => void
  number: Intl.NumberFormat
  locale: string
  networkLabel: string
  unavailable: boolean
}

export function BlockExplorer({ t, snapshot, receiptHeight, refreshIndex, onRefresh, number, locale, networkLabel, unavailable }: Props) {
  const [end, setEnd] = useState<number | 'latest'>()
  const [loaded, setLoaded] = useState<{ end: number; blocks: BlockSummary[] }>()
  const [failedAt, setFailedAt] = useState<number>()
  const [selectedHeight, setSelectedHeight] = useState<number>()
  const [requestedState, setRequestedState] = useState<number>()

  const head = snapshot?.height
  const anchor = end === 'latest' ? head : end ?? receiptHeight ?? head
  const usingSample = !loaded
  const blocks = loaded?.blocks ?? demoBlocks
  const current = blocks.find((block) => block.height === selectedHeight) ??
    (usingSample ? demoBlocks.find((block) => block.transactions > 0) : undefined) ?? blocks.at(-1)
  const failed = anchor !== undefined && failedAt === anchor && loaded?.end !== anchor
  const loading = anchor !== undefined && loaded?.end !== anchor && !failed
  // A recorded local window includes states captured before and after its transaction.
  const sampleState = usingSample ? demoBlocks.find((block) => block.height === current?.height)?.state : undefined
  const liveState = !usingSample && snapshot?.height === current?.height ? snapshot?.state : undefined
  const state = sampleState ?? (liveState && {
    calls: liveState.totalCalls, notes: liveState.entries.length, votes: liveState.totalVotes,
  })
  const date = new Intl.DateTimeFormat(locale, {
    month: 'short', day: 'numeric', hour: '2-digit', minute: '2-digit', second: '2-digit', timeZone: 'UTC',
  })

  useEffect(() => {
    if (anchor === undefined) return
    const controller = new AbortController()
    fetchBlocks(anchor, controller.signal).then(
      (next) => {
        if (!controller.signal.aborted) {
          setLoaded({ end: anchor, blocks: next })
          setFailedAt(undefined)
        }
      },
      () => {
        if (!controller.signal.aborted) setFailedAt(anchor)
      },
    )
    return () => controller.abort()
  }, [anchor, refreshIndex])

  function openWindow(next: number | 'latest') {
    setEnd(next)
    setSelectedHeight(undefined)
    setRequestedState(undefined)
  }

  return (
    <section id="blocks" className="chain-board" aria-labelledby="blocks-title" data-source={usingSample ? 'sample' : 'chain'}>
      <div className="chain-heading">
        <h2 id="blocks-title">{t.blocks.title}</h2>
        <span className="chain-network" data-online={!usingSample && !unavailable}>
          <i />{usingSample ? t.status.sample : networkLabel}
        </span>
      </div>
      <div className="chain-tools">
        <button type="button" aria-label={t.blocks.earlier} title={t.blocks.earlier} className="chain-earlier"
          disabled={loading || !loaded || loaded.end <= BLOCK_WINDOW}
          onClick={() => loaded && openWindow(loaded.end - BLOCK_WINDOW)}>
          <ChevronLeft size={17} /><span>{t.blocks.earlier}</span>
        </button>
        <div className="chain-views">
          <button type="button" aria-pressed={!usingSample && loaded.end === head}
            onClick={() => { openWindow('latest'); if (!head || failed || unavailable) onRefresh() }}>{t.blocks.latest}</button>
          {CHAIN_ID === 'onyx-1' && (
            <button type="button" aria-pressed={end === demoHeight} onClick={() => openWindow(demoHeight)}>
              {t.blocks.demo}
            </button>
          )}
        </div>
      </div>

      <div className="chain-track" aria-busy={loading}>
          <ol aria-label={t.blocks.title}>
            {blocks.map((block, index) => {
              const linked = index > 0 && block.parentHash === blocks[index - 1].hash
              const active = block.height === current?.height
              const shortHash = block.hash.slice(0, 6)
              return (
                <li key={block.height} data-linked={linked} data-active={active}>
                  <button type="button" aria-pressed={active}
                    onClick={() => { setSelectedHeight(block.height); setRequestedState(undefined) }}>
                    <Box size={19} aria-hidden="true" />
                    <strong>
                      <span className="sr-only">{t.status.height.replace('{height}', number.format(block.height))}</span>
                      <bdi aria-hidden="true">{number.format(block.height)}</bdi>
                    </strong>{' '}
                    <code dir="ltr">{shortHash}</code>
                  </button>
                </li>
              )
            })}
          </ol>
      </div>

      {current && (
        <>
          <div className="chain-detail">
            <dl>
              <div><dt>{t.blocks.transactions}</dt><dd>{number.format(current.transactions)}</dd></div>
              <div><dt>{t.blocks.time}</dt><dd><time dateTime={current.time}>{date.format(new Date(current.time))} UTC</time></dd></div>
              <div><dt>{t.blocks.hash}</dt><dd><BlockHash hash={current.hash} /></dd></div>
              <div><dt>{t.blocks.parent}</dt><dd><BlockHash hash={current.parentHash} /></dd></div>
            </dl>
            {state && (
              <button type="button" className="chain-inspect" aria-expanded={requestedState === current.height}
                onClick={() => setRequestedState(requestedState === current.height ? undefined : current.height)}>
                {t.blocks.inspect}<ChevronRight size={16} />
              </button>
            )}
          </div>
          {state && requestedState === current.height && (
            <div className="block-state" role="status">
              <strong>{t.status.height.replace('{height}', number.format(current.height))}</strong>
              <span>{t.state.calls} <bdi>{number.format(state.calls)}</bdi></span>
              <span>{t.state.entries} <bdi>{number.format(state.notes)}</bdi></span>
              <span>{t.state.votes} <bdi>{number.format(state.votes)}</bdi></span>
            </div>
          )}
        </>
      )}
      <p className="chain-note">{usingSample ? t.blocks.sampleHint : t.blocks.hint}</p>
      {(failed || (usingSample && !unavailable)) && (
        <p className="chain-warning" role="status">{failed ? t.blocks.unavailable : t.blocks.loading}</p>
      )}
    </section>
  )
}
