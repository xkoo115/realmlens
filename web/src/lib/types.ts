export type Mode = 'sandbox' | 'live'
export type Tier = 'chain' | 'sample' | 'simulation'
export type Method = 'RecordEntry' | 'UpvoteEntry'

export interface Entry {
  id: number
  author: string
  tag: string
  message: string
  blockHeight: number
  upvotes: number
}

export interface Snapshot {
  totalCalls: number
  totalVotes: number
  nextEntryID: number
  lastCaller: string
  lastAction: string
  entries: Entry[]
}

export interface Observation {
  state: Snapshot
  markdown: string
  height: number
  tier: Tier
}

export interface BlockSummary {
  height: number
  hash: string
  parentHash: string | null
  time: string
  transactions: number
}

export type Action =
  | { method: 'RecordEntry'; tag: string; message: string }
  | { method: 'UpvoteEntry'; entryId: number }

export interface Receipt {
  hash: string
  height: number
  entryId: number
}

export interface Run {
  mode: Mode
  action: Action
  before: Observation
  after?: Observation
  stage: number
  complete: boolean
  failed?: boolean
  hash?: string
  receipt?: Receipt
}

export type IssueCode =
  | 'emptyMessage'
  | 'entryMissing'
  | 'walletMissing'
  | 'walletConnection'
  | 'wrongNetwork'
  | 'walletChanged'
  | 'walletRejected'
  | 'transactionFailed'
  | 'missingHash'
  | 'confirmationPending'
  | 'stateUnavailable'

export class LabError extends Error {
  constructor(readonly code: IssueCode) {
    super(code)
  }
}
