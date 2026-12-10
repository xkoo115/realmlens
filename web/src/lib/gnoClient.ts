import { REALM_PATH, RPC_URL } from './config'
import { LabError, type Method, type Observation, type Receipt, type Snapshot } from './types'

interface RpcEnvelope<T> {
  result?: T
  error?: { code: number; message: string; data?: unknown }
}

interface QueryResponse {
  response: {
    ResponseBase: { Data: string | null; Error: unknown }
  }
}

class RpcError extends Error {
  constructor(readonly detail: unknown) {
    super('RPC request failed')
  }
}

function toBase64(value: string) {
  return btoa(Array.from(new TextEncoder().encode(value), (byte) => String.fromCharCode(byte)).join(''))
}

function fromBase64(value: string) {
  return new TextDecoder('utf-8', { fatal: true }).decode(Uint8Array.from(atob(value), (char) => char.charCodeAt(0)))
}

export function normalizeHash(value: string) {
  const hash = value.replace(/^0x/i, '')
  if (/^[0-9a-f]{64}$/i.test(hash)) {
    const pairs = hash.match(/../g) ?? []
    return btoa(pairs.map((pair) => String.fromCharCode(parseInt(pair, 16))).join(''))
  }
  if (/^[A-Za-z0-9+/]{43}=$/.test(hash)) return hash
  return null
}

async function rpc<T>(method: string, params: object, signal?: AbortSignal): Promise<T> {
  const timeout = AbortSignal.timeout(12_000)
  const response = await fetch(RPC_URL, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ jsonrpc: '2.0', id: 1, method, params }),
    signal: signal ? AbortSignal.any([signal, timeout]) : timeout,
    cache: 'no-store',
  })
  if (!response.ok) throw new RpcError(response.status)
  const payload: RpcEnvelope<T> = await response.json()
  if (payload.error || !payload.result) throw new RpcError(payload.error)
  return payload.result
}

async function abciQuery(path: string, data: string, height: number, signal?: AbortSignal) {
  const result = await rpc<QueryResponse>('abci_query', {
    path,
    data: toBase64(data),
    height: String(height),
  }, signal)
  const { Data, Error: error } = result.response.ResponseBase
  if (error || Data === null) throw new RpcError(error)
  return fromBase64(Data)
}

function unsignedInteger(value: unknown): value is number {
  return typeof value === 'number' && Number.isSafeInteger(value) && value >= 0
}

function isSnapshot(state: unknown): state is Snapshot {
  if (!state || typeof state !== 'object') return false
  const { totalCalls, totalVotes, nextEntryID, lastCaller, lastAction, entries } = state as Partial<Snapshot>
  return unsignedInteger(totalCalls) && unsignedInteger(totalVotes) && unsignedInteger(nextEntryID) &&
    typeof lastCaller === 'string' && typeof lastAction === 'string' && Array.isArray(entries) &&
    entries.every((entry) => entry && unsignedInteger(entry.id) && unsignedInteger(entry.upvotes) &&
      unsignedInteger(entry.blockHeight) && typeof entry.author === 'string' &&
      typeof entry.tag === 'string' && typeof entry.message === 'string')
}

export async function fetchObservation(signal?: AbortSignal, atHeight?: number): Promise<Observation> {
  const height = atHeight ?? Number((await rpc<{ response: { LastBlockHeight: string } }>(
    'abci_info', {}, signal,
  )).response.LastBlockHeight)
  if (!unsignedInteger(height) || height === 0) throw new RpcError('Missing block height')

  // SDK queries read the post-commit version identified by this height.
  const [evaluation, markdown] = await Promise.all([
    abciQuery('vm/qeval_json', REALM_PATH + '.GetSnapshotJSON()', height, signal),
    abciQuery('vm/qrender', REALM_PATH + ':', height, signal),
  ])
  const packed = JSON.parse(evaluation).results?.[0]?.V?.value
  if (typeof packed !== 'string') throw new RpcError('Missing realm snapshot')
  const state: unknown = JSON.parse(packed)
  if (!isSnapshot(state)) throw new RpcError('Invalid realm snapshot')
  return { height, state, markdown, tier: 'chain' }
}

interface GnoEvent {
  type: string
  pkg_path: string
  attrs: { key: string; value: string }[]
}

interface TxResult {
  height: string
  tx_result: {
    ResponseBase: { Error: unknown; Events: GnoEvent[] | null }
  }
}

export function pause(ms: number) {
  return new Promise<void>((resolve) => window.setTimeout(resolve, ms))
}

export async function confirmTransaction(hash: string, method: Method): Promise<Receipt> {
  const eventType = method === 'RecordEntry' ? 'RealmLensRecord' : 'RealmLensVote'
  const deadline = Date.now() + 24_000
  do {
    let result: TxResult | undefined
    try {
      result = await rpc<TxResult>('tx', { hash })
    } catch {
      // A freshly broadcast hash may not be indexed yet.
    }
    if (result) {
      const { Error: error, Events } = result.tx_result.ResponseBase
      if (error) throw new LabError('transactionFailed')
      const event = Events?.find((value) => value.type === eventType && value.pkg_path === REALM_PATH)
      const entryId = Number(event?.attrs.find(({ key }) => key === 'entry_id')?.value)
      const height = Number(result.height)
      if (!unsignedInteger(entryId) || entryId === 0 || !unsignedInteger(height) || height === 0) {
        throw new LabError('transactionFailed')
      }
      return { hash, height, entryId }
    }
    await pause(1300)
  } while (Date.now() < deadline)
  throw new LabError('confirmationPending')
}
