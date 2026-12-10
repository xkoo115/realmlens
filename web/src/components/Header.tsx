import { ChevronDown, Github, Globe2, TestTube2, Wallet } from 'lucide-react'
import { languages, type Language, type Translation } from '../i18n'
import { asset, CHAIN_ID, SOURCE_URL } from '../lib/config'
import type { AdenaAccount } from '../lib/adena'
import type { Mode } from '../lib/types'

interface HeaderProps {
  t: Translation
  language: Language
  onLanguage: (lang: Language) => void
}

export function Header({ t, language, onLanguage }: HeaderProps) {
  return (
    <>
      <a className="skip-link" href="#lab">{t.nav.skip}</a>
      <header className="site-header" id="top">
        <div className="container header-inner">
          <a href="#top" className="wordmark" aria-label="RealmLens">
            <img src={asset('favicon.png')} alt="" width="37" height="37" />
            <span>RealmLens</span>
          </a>
          <nav aria-label="RealmLens" className="main-nav">
            <a href="#blocks">{t.nav.blocks}</a>
            <a href="#lab">{t.nav.lab}</a>
            <a href={asset('demo/')}>{t.nav.demo}</a>
          </nav>
          <div className="header-tools">
            <a className="source-link" href={SOURCE_URL} target="_blank" rel="noreferrer" aria-label={t.nav.source}>
              <Github size={19} aria-hidden="true" />
            </a>
            <label className="language-control">
              <Globe2 aria-hidden="true" size={16} />
              <select aria-label={t.nav.language} value={language} onChange={(event) => onLanguage(event.target.value as Language)}>
                {languages.map(({ id, label, tag, dir }) => <option key={id} value={id} lang={tag} dir={dir}>{label}</option>)}
              </select>
              <ChevronDown aria-hidden="true" size={15} />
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
      <div className="segmented modes" role="group" aria-label={t.lab.mode}>
        <button type="button" aria-pressed={mode === 'sandbox'} disabled={locked} onClick={() => onMode('sandbox')}>
          <TestTube2 size={15} aria-hidden="true" />{t.lab.sandbox}
        </button>
        <button type="button" aria-pressed={mode === 'live'} disabled={locked} onClick={() => onMode('live')}>
          <span className="mode-dot" />{t.lab.live}
        </button>
      </div>
      {mode === 'live' && (
        <button type="button" className="button button-small button-outline" disabled={locked || connecting} title={account?.address} onClick={onWallet}>
          <Wallet size={16} aria-hidden="true" />
          {connecting ? t.lab.connecting : wrongNetwork ? t.lab.switchNetwork.replace('{chain}', CHAIN_ID) : <bdi>{walletLabel}</bdi>}
        </button>
      )}
    </div>
  )
}
