import { ArrowDown, ArrowUpRight, Blocks, Braces, CircleDollarSign, Github, RefreshCw, RotateCcw } from 'lucide-react'
import { useEffect, useRef, useState } from 'react'
import { ActionPanel } from './components/ActionPanel'
import { Header, LabControls } from './components/Header'
import { PipelineVisualizer } from './components/PipelineVisualizer'
import { RenderPreview } from './components/RenderPreview'
import { StateInspector } from './components/StateInspector'
import { useLanguage } from './i18n'
import { callRealm, connectAdena, switchAdenaNetwork, type AdenaAccount } from './lib/adena'
import { ADENA_URL, asset, CHAIN_ID, FAUCET_URL, MAX_MESSAGE, REALM_URL, SOURCE_URL } from './lib/config'
import { confirmTransaction, fetchObservation, pause } from './lib/gnoClient'
import { cleanText, sample, simulate } from './lib/sandbox'
import { LabError, type Action, type IssueCode, type Mode, type Observation, type Run } from './lib/types'

const concepts = [
  { key: 'platform', icon: Blocks },
  { key: 'language', icon: Braces },
  { key: 'token', icon: CircleDollarSign },
] as const

type ChainHealth = 'syncing' | 'connected' | 'stale' | 'offline'

interface Pending {
  run: Run
  hash: string
}

function newer(current: Observation | null, next: Observation) {
  return current && current.height > next.height ? current : next
}

export default function App() {
  const { language, t, select } = useLanguage()
  const [mode, setMode] = useState<Mode>('sandbox')
  const [chain, setChain] = useState<Observation | null>(null)
  const [health, setHealth] = useState<ChainHealth>('syncing')
  const [refreshIndex, setRefreshIndex] = useState(0)
  const [sandbox, setSandbox] = useState<Observation | null>(null)
  const [account, setAccount] = useState<AdenaAccount | null>(null)
  const [connecting, setConnecting] = useState(false)
  const [issue, setIssue] = useState<IssueCode>()
  const [run, setRun] = useState<Run | null>(null)
  const [pending, setPending] = useState<Pending | null>(null)
  const [busy, setBusy] = useState(false)
  const [chosenStage, setChosenStage] = useState<number>()
  const actionLock = useRef(false)
  const number = new Intl.NumberFormat(language)
  const networkLabel = CHAIN_ID === 'onyx-1' ? t.status.network : t.status.local

  useEffect(() => {
    const controller = new AbortController()
    let timer: number
    async function poll() {
      try {
        const observation = await fetchObservation(controller.signal)
        if (controller.signal.aborted) return
        setChain((previous) => newer(previous, observation))
        setHealth('connected')
      } catch {
        if (controller.signal.aborted) return
        setHealth('offline')
      }
      timer = window.setTimeout(poll, 14_000)
    }
    void poll()
    return () => {
      controller.abort()
      window.clearTimeout(timer)
    }
  }, [refreshIndex])

  const baseline = mode === 'sandbox' ? sandbox ?? chain ?? sample : chain
  const view = run?.after ?? run?.before ?? baseline
  const renderView = run?.stage === 2 && !run.complete ? run.before : view
  const walletReady = account?.chainId === CHAIN_ID
  const readyToWrite = mode === 'sandbox' || Boolean(walletReady && chain && !pending)
  const status = health === 'offline' && chain ? 'stale' : health

  function changeMode(next: Mode) {
    if (next === mode) return
    setMode(next)
    setRun(null)
    setIssue(undefined)
    setChosenStage(undefined)
  }

  async function wallet() {
    setConnecting(true)
    setIssue(undefined)
    try {
      const next = account && !walletReady ? await switchAdenaNetwork() : await connectAdena()
      setAccount(next)
      if (next.chainId !== CHAIN_ID) setIssue('wrongNetwork')
    } catch (error) {
      setIssue(error instanceof LabError ? error.code : 'walletConnection')
    } finally {
      setConnecting(false)
    }
  }

  function beginAction() {
    if (actionLock.current) return false
    actionLock.current = true
    setBusy(true)
    setIssue(undefined)
    setChosenStage(undefined)
    return true
  }

  function endAction() {
    actionLock.current = false
    setBusy(false)
  }

  async function finishLive(initial: Run, hash: string) {
    setRun({ ...initial, stage: 1, hash })
    const receipt = await confirmTransaction(hash, initial.action.method)
    setRun({ ...initial, stage: 2, hash, receipt })
    let after: Observation
    try {
      after = await fetchObservation(undefined, receipt.height)
    } catch {
      throw new LabError('confirmationPending')
    }
    const result = { ...initial, stage: 2, hash, receipt, after }
    setRun(result)
    setChain((previous) => newer(previous, after))
    await pause(360)
    setRun({ ...result, stage: 3 })
    await pause(330)
    setRun({ ...result, stage: 3, complete: true })
    setPending(null)
  }

  function reportFailure(error: unknown, fallback: IssueCode) {
    const reason = error instanceof LabError ? error.code : fallback
    setIssue(reason)
    setRun((previous) => previous ? { ...previous, failed: true } : null)
    if (reason !== 'confirmationPending') setPending(null)
    if (reason === 'walletChanged' || reason === 'walletConnection' || reason === 'wrongNetwork') setAccount(null)
  }

  async function execute(draft: Action) {
    if (!readyToWrite || !baseline || !beginAction()) return
    setRun(null)
    try {
      const action = draft.method === 'RecordEntry' ? { ...draft, message: cleanText(draft.message, MAX_MESSAGE) } : draft
      if (action.method === 'RecordEntry' && !action.message) throw new LabError('emptyMessage')
      let initial: Run = { action, mode, before: baseline, stage: 0, complete: false }
      setRun(initial)

      if (mode === 'sandbox') {
        const after = simulate(baseline, action)
        await pause(510)
        setRun({ ...initial, stage: 1 })
        await pause(650)
        setRun({ ...initial, stage: 2, after })
        await pause(680)
        setRun({ ...initial, stage: 3, after })
        await pause(520)
        setSandbox(after)
        setRun({ ...initial, stage: 3, after, complete: true })
        return
      }

      if (!account) throw new LabError('walletMissing')
      let before: Observation
      try {
        before = await fetchObservation()
      } catch {
        throw new LabError('stateUnavailable')
      }
      if (action.method === 'UpvoteEntry' && !before.state.entries.some(({ id }) => id === action.entryId)) {
        throw new LabError('entryMissing')
      }
      initial = { ...initial, before }
      setRun(initial)
      const hash = await callRealm(account, action)
      setPending({ run: initial, hash })
      await finishLive(initial, hash)
    } catch (error) {
      reportFailure(error, 'transactionFailed')
    } finally {
      endAction()
    }
  }

  async function retryConfirmation() {
    if (!pending || !beginAction()) return
    try {
      await finishLive(pending.run, pending.hash)
    } catch (error) {
      reportFailure(error, 'confirmationPending')
    } finally {
      endAction()
    }
  }

  function resetSandbox() {
    setSandbox(null)
    setRun(null)
    setIssue(undefined)
    setChosenStage(undefined)
  }

  return (
    <>
      <Header t={t} language={language} onLanguage={select} networkLabel={networkLabel} />

      <main id="main" className="container">
        <section className="hero" aria-labelledby="hero-title">
          <div className="hero-art" aria-hidden="true"><img src={asset('prism.jpg')} alt="" fetchPriority="high" /></div>
          <div className="hero-content">
            <p className="eyebrow"><span className="eyebrow-dot" />{t.hero.eyebrow}</p>
            <h1 id="hero-title">{t.hero.line1}<span>{t.hero.line2}</span></h1>
            <p className="hero-description">{t.hero.description}</p>
            <div className="hero-actions">
              <a className="button button-primary" href="#lab">{t.hero.try}<ArrowDown size={17} /></a>
              <a className="button button-outline" href={REALM_URL} target="_blank" rel="noreferrer">{t.hero.native}<ArrowUpRight size={16} /></a>
            </div>
          </div>
        </section>

        <section className="concept-strip" aria-label="Gno.land">
          {concepts.map(({ key, icon: Icon }) => (
            <div className="concept" key={key}>
              <span className="concept-icon"><Icon size={21} /></span>
              <div>
                <span className="concept-label">{t.concepts[key]}</span>
                <p><strong>{t.concepts[key + 'Value' as 'platformValue' | 'languageValue' | 'tokenValue']}</strong>
                  <span aria-hidden="true" className="concept-divider">·</span>
                  <span>{t.concepts[key + 'Description' as 'platformDescription' | 'languageDescription' | 'tokenDescription']}</span>
                </p>
              </div>
            </div>
          ))}
        </section>

        <section className="lab" id="lab" aria-labelledby="lab-title">
          <div className="lab-heading">
            <div>
              <h2 id="lab-title">{t.lab.title}</h2>
              <p>{t.lab.intro}</p>
            </div>
            <LabControls t={t} mode={mode} onMode={changeMode} locked={busy || connecting} connecting={connecting} account={account} onWallet={() => void wallet()} />
          </div>

          <div className="status-line">
            <div className={'connection-state ' + status}>
              <i /> <span>{t.status[status]}</span>
              {chain && <span className="block-height">{t.status.height.replace('{height}', number.format(chain.height))}</span>}
              <button type="button" className="icon-button" aria-label={t.status.refresh} title={t.status.refresh} onClick={() => setRefreshIndex((value) => value + 1)}>
                <RefreshCw size={14} />
              </button>
            </div>
            {mode === 'sandbox' && sandbox &&
              <button type="button" className="text-link reset-link" onClick={resetSandbox} disabled={busy}><RotateCcw size={14} />{t.actions.reset}</button>}
            {mode === 'live' && <>
              <a className="text-link" href={FAUCET_URL} target="_blank" rel="noreferrer">{t.lab.faucet}<ArrowUpRight size={14} /></a>
              {(!account || issue === 'walletMissing') && <a className="text-link" href={ADENA_URL} target="_blank" rel="noreferrer">{t.lab.install}<ArrowUpRight size={14} /></a>}
            </>}
          </div>

          {(issue || (pending && mode === 'live' && !busy)) && (
            <div className="lab-issue" role="alert">
              <span>{t.errors[issue ?? 'confirmationPending'].replace('{chain}', CHAIN_ID)}</span>
              {pending && mode === 'live' && (
                <button type="button" className="button button-small button-outline" onClick={() => void retryConfirmation()} disabled={busy}>{t.actions.retry}</button>
              )}
            </div>
          )}

          <div className="lab-grid">
            <ActionPanel t={t} mode={mode} readyToWrite={readyToWrite} entries={baseline?.state.entries ?? []} busy={busy} onSubmit={(action) => void execute(action)} />
            <PipelineVisualizer t={t} mode={mode} run={run} busy={busy} selected={chosenStage ?? run?.stage ?? 0} onSelect={setChosenStage} account={account?.address} />
          </div>
          <div className="result-grid">
            <StateInspector t={t} observation={view} run={run} number={number} />
            <RenderPreview t={t} observation={renderView} run={run?.stage === 2 && !run.complete ? null : run} />
          </div>
          {run?.hash && <div className="receipt-line"><span>{t.status.receipt}</span><code>{run.hash}</code></div>}
        </section>

        <section className="guide panel" id="how-it-works" aria-labelledby="guide-title">
          <img src={asset('pipeline.jpg')} width="1440" height="810" loading="lazy" alt={t.guide.image} />
          <div>
            <h2 id="guide-title">{t.guide.title}</h2>
            <p>{t.guide.description}</p>
            <div className="guide-links">
              <a className="text-link" href={SOURCE_URL + '#readme'} target="_blank" rel="noreferrer">{t.guide.docs}<ArrowUpRight size={15} /></a>
              <a className="text-link" href={REALM_URL} target="_blank" rel="noreferrer">{t.guide.native}<ArrowUpRight size={15} /></a>
            </div>
          </div>
        </section>
      </main>

      <footer className="container footer">
        <a href="#top" className="wordmark"><img src={asset('favicon.png')} alt="" width="26" height="26" /><span>Realm<span>Lens</span></span></a>
        <p>{t.footer.text}</p>
        <a className="text-link" href={SOURCE_URL} target="_blank" rel="noreferrer"><Github size={17} />{t.footer.source}<ArrowUpRight size={14} /></a>
      </footer>
    </>
  )
}
