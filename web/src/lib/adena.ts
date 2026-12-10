import { CHAIN_ID, INDEXER_URL, REALM_PATH, WALLET_RPC } from './config'
import { normalizeHash } from './gnoClient'
import { LabError, type Action } from './types'

interface WalletReply<T = unknown> {
  status: 'success' | 'failure'
  code?: number
  type?: string
  data?: T
}

export interface AdenaAccount {
  address: string
  chainId: string
}

interface WalletNetwork {
  chainId: string
  rpcUrl: string
  chainName: string
  indexerUrl?: string
}

interface Wallet {
  AddEstablish(name: string): Promise<WalletReply>
  GetAccount(): Promise<WalletReply<AdenaAccount>>
  AddNetwork(network: WalletNetwork): Promise<WalletReply>
  SwitchNetwork(chainId: string): Promise<WalletReply>
  DoContract(request: {
    messages: {
      type: '/vm.m_call'
      value: { caller: string; send: string; pkg_path: string; func: string; args: string[] }
    }[]
    memo: string
    networkInfo: { chainId: string; rpcUrl: string }
  }): Promise<WalletReply<{ hash?: string }>>
}

declare global {
  interface Window {
    adena?: Wallet
  }
}

export function isAdenaInstalled() {
  return Boolean(window.adena)
}

function getWallet() {
  if (!window.adena) throw new LabError('walletMissing')
  return window.adena
}

async function getAccount(wallet: Wallet): Promise<AdenaAccount> {
  const result = await wallet.GetAccount()
  if (result.status !== 'success' || typeof result.data?.address !== 'string' || !result.data.chainId) {
    throw new LabError('walletConnection')
  }
  return { address: result.data.address, chainId: result.data.chainId }
}

export async function connectAdena() {
  const wallet = getWallet()
  const result = await wallet.AddEstablish('RealmLens')
  if (result.status !== 'success' && result.type !== 'ALREADY_CONNECTED' && result.code !== 4001) {
    throw new LabError('walletConnection')
  }
  return getAccount(wallet)
}

export async function switchAdenaNetwork() {
  const wallet = getWallet()
  let attempt = await wallet.SwitchNetwork(CHAIN_ID)
  if (attempt.status === 'success') return getAccount(wallet)
  if (attempt.type !== 'UNADDED_NETWORK' && attempt.code !== 4001) throw new LabError('wrongNetwork')
  const added = await wallet.AddNetwork({ chainId: CHAIN_ID, chainName: 'Onyx Testnet', rpcUrl: WALLET_RPC, indexerUrl: INDEXER_URL })
  if (added.status !== 'success') throw new LabError('wrongNetwork')
  attempt = await wallet.SwitchNetwork(CHAIN_ID)
  if (attempt.status !== 'success') throw new LabError('wrongNetwork')
  return getAccount(wallet)
}

export async function callRealm(account: AdenaAccount, action: Action) {
  const wallet = getWallet()
  const current = await getAccount(wallet)
  if (current.chainId !== CHAIN_ID) throw new LabError('wrongNetwork')
  if (current.address !== account.address) throw new LabError('walletChanged')

  const args = action.method === 'RecordEntry' ? [action.tag, action.message] : [String(action.entryId)]
  const reply = await wallet.DoContract({
    messages: [{
      type: '/vm.m_call',
      value: { caller: account.address, send: '', pkg_path: REALM_PATH, func: action.method, args },
    }],
    memo: 'RealmLens',
    networkInfo: { chainId: CHAIN_ID, rpcUrl: WALLET_RPC },
  })
  if (reply.status !== 'success') {
    if (reply.type?.includes('REJECT') || reply.type?.includes('CANCEL')) throw new LabError('walletRejected')
    throw new LabError('transactionFailed')
  }

  const hash = normalizeHash(reply.data?.hash || '')
  if (!hash) throw new LabError('missingHash')
  return hash
}
