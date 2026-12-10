import { ArrowUpRight, ChevronDown, Github, Globe2, TestTube2, Wallet } from 'lucide-react'
import { languages, type Language, type Translation } from '../i18n'
import { asset, CHAIN_ID, SOURCE_URL } from '../lib/config'
import type { AdenaAccount } from '../lib/adena'
import type { Mode } from '../lib/types'

interface HeaderProps {
  t: Translation
  language: Language
  onLanguage: (lang: Language) => void
  networkLabel: string
}

export function Header({ t, language, onLanguage, networkLabel }: HeaderProps) {
  return (
    <>
      <a className="skip-link" href="#lab">{t.nav.skip}</a>
      <header className="site-header" id="top">
        <div className="container header-inner">
          <a href="#top" className="wordmark" aria-label="RealmLens">
            <img src={asset('favicon.png')} alt="" width="36" height="36" />
            <span>Realm<span>Lens</span></span>
          </a>
          <nav aria-label="RealmLens" className="main-nav">
            <a href="#lab">{t.nav.lab}</a>
            <a href="#how-it-works">{t.nav.guide}</a>
            <a href={SOURCE_URL} target="_blank" rel="noreferrer">
              <Github size={15} /> {t.nav.source} <ArrowUpRight size={12} />
            </a>
          </nav>
          <div className="header-tools">
            <span className="network-chip"><i />{networkLabel}</span>
            <label className="language-control">
              <Globe2 aria-hidden size={15} />
              <select aria-label={t.nav.language} value={language} onChange={(event) => onLanguage(event.target.value as Language)}>
                {languages.map(({ id, label }) => <option key={id} value={id}>{label}</option>)}
              </select>
              <ChevronDown aria-hidden size={13} />
            </label>
          </div>
        </div>
      </header>
    </>
  )
}

interface LabControlsProps {
  t: Translation
  mode: Mode
  onMode: (mode: Mode) => void
  locked: boolean
  connecting: boolean
  account: AdenaAccount | null
  onWallet: () => void
}

export function LabControls({ t, mode, onMode, locked, connecting, account, onWallet }: LabControlsProps) {
  const wrongNetwork = account && account.chainId !== CHAIN_ID
  const walletLabel = account ? account.address.slice(0, 8) + '…' + account.address.slice(-4) : t.lab.connect
  return (
    <div className="lab-controls">
      <div className="segmented modes" aria-label={t.lab.mode}>
        <button type="button" aria-pressed={mode === 'sandbox'} disabled={locked} onClick={() => onMode('sandbox')}>
          <TestTube2 size={15} />{t.lab.sandbox}
        </button>
        <button type="button" aria-pressed={mode === 'live'} disabled={locked} onClick={() => onMode('live')}>
          <span className="mode-dot" />{t.lab.live}
        </button>
      </div>
      {mode === 'live' && (
        <button type="button" className="button button-small button-outline" disabled={locked || connecting} title={account?.address} onClick={onWallet}>
          <Wallet size={15} />
          {connecting ? t.lab.connecting : wrongNetwork ? t.lab.switchNetwork.replace('{chain}', CHAIN_ID) : walletLabel}
        </button>
      )}
    </div>
  )
}
