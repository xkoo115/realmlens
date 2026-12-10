import { MAX_ENTRIES, MAX_MESSAGE, MAX_TAG } from './config'
import { LabError, type Action, type Entry, type Observation, type Snapshot } from './types'

export function cleanText(input: string, limit: number) {
  const words = input.replace(/[\p{White_Space}\p{Cc}]+/gu, ' ').replace(/^ | $/g, '')
  return Array.from(words).slice(0, limit).join('').replace(/ $/, '')
}

function escapeMarkdown(value: string) {
  return value
    .replaceAll('&', '&amp;')
    .replaceAll('<', '&lt;')
    .replaceAll('>', '&gt;')
    .replace(/[\\|\x60*_[\]()~:.@!]/g, (char) => '\\' + char)
}

export function renderSandbox(state: Snapshot) {
  const tick = '\x60'
  const code = (value: string) => value ? tick + value + tick : '—'
  const base = [
    '# RealmLens — On-chain State Lab',
    '',
    'This notebook is rendered by Gno from persistent realm state.',
    '',
    '## Persistent globals',
    '',
    '| Variable | Current value |',
    '| :--- | :--- |',
    '| ' + code('totalCalls') + ' | **' + state.totalCalls + '** |',
    '| ' + code('totalVotes') + ' | **' + state.totalVotes + '** |',
    '| ' + code('entries') + ' capacity | ' + code('[' + state.entries.length + '/' + MAX_ENTRIES + ']') + ' |',
    '| ' + code('lastAction') + ' | ' + code(state.lastAction) + ' |',
    '| ' + code('lastCaller') + ' | ' + code(state.lastCaller) + ' |',
    '',
    '## Recent entries',
    '',
  ]
  if (state.entries.length === 0) {
    return [...base, '_No entries yet. Call ' + code('RecordEntry(tag, message)') + ' to add a note._'].join('\n') + '\n'
  }
  const rows = [...state.entries].reverse().map((entry) =>
    ['#' + entry.id, escapeMarkdown(entry.tag), escapeMarkdown(entry.message), entry.blockHeight, entry.upvotes],
  )
  return [...base, '| ID | Tag | Message | Block | Upvotes |', '| :--- | :--- | :--- | ---: | ---: |',
    ...rows.map((row) => '| ' + row.join(' | ') + ' |'),
  ].join('\n') + '\n'
}

const sandboxCaller = 'sandbox'
const examples = [
  { tag: 'gno', message: 'A Gno transaction calls a public crossing function.' },
  { tag: 'state', message: 'Package-level globals are saved after a successful call.' },
  { tag: 'render', message: 'Render reads the same state and serves a Markdown page.' },
]
const initialEntries: Entry[] = examples.map(({ tag, message }, index) => ({
  id: index + 1,
  author: sandboxCaller,
  tag,
  message,
  blockHeight: 101 + index,
  upvotes: 0,
}))
const initialState: Snapshot = {
  entries: initialEntries,
  totalCalls: 3,
  totalVotes: 0,
  lastCaller: sandboxCaller,
  lastAction: 'RecordEntry(#3)',
  nextEntryID: 4,
}

export const sample: Observation = {
  state: initialState,
  markdown: renderSandbox(initialState),
  height: 103,
  tier: 'sample',
}

export function simulate(before: Observation, action: Action): Observation {
  const state = { ...before.state }
  const height = before.height + 1
  let id: number
  if (action.method === 'RecordEntry') {
    const message = cleanText(action.message, MAX_MESSAGE)
    if (!message) throw new LabError('emptyMessage')

    id = state.nextEntryID++
    const tag = cleanText(action.tag, MAX_TAG) || 'general'
    state.entries = [...state.entries, {
      id, tag, message, author: sandboxCaller, blockHeight: height, upvotes: 0,
    }].slice(-MAX_ENTRIES)
  } else {
    id = action.entryId
    if (!state.entries.some((entry) => entry.id === id)) throw new LabError('entryMissing')
    state.entries = state.entries.map((entry) => entry.id === id ? { ...entry, upvotes: entry.upvotes + 1 } : entry)
    state.totalVotes++
  }
  state.totalCalls++
  state.lastCaller = sandboxCaller
  state.lastAction = action.method + '(#' + id + ')'
  return { state, markdown: renderSandbox(state), height, tier: 'simulation' }
}
