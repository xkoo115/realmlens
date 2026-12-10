import type { VercelRequest, VercelResponse } from '@vercel/node'
import { ONYX_REALM_PATH, ONYX_RPC } from '../network.js'

const target = process.env.ONYX_RPC_URL || ONYX_RPC
const realm = process.env.VITE_REALM_PATH || ONYX_REALM_PATH

function allowed(input: unknown) {
  if (!input || typeof input !== 'object' || Array.isArray(input)) return false
  const { jsonrpc, id, method, params } = input as {
    jsonrpc?: unknown
    id?: unknown
    method?: unknown
    params?: Record<string, unknown>
  }
  if (jsonrpc !== '2.0' || typeof id !== 'number' || !params || typeof params !== 'object') return false
  if (Array.isArray(params)) return false
  if (method === 'abci_info') return Object.keys(params).length === 0
  if (method === 'blockchain') {
    const { minHeight, maxHeight } = params
    if (Object.keys(params).length !== 2 ||
      typeof minHeight !== 'string' || !/^[1-9]\d{0,14}$/.test(minHeight) ||
      typeof maxHeight !== 'string' || !/^[1-9]\d{0,14}$/.test(maxHeight)) return false
    const distance = Number(maxHeight) - Number(minHeight)
    return distance >= 0 && distance < 4
  }
  if (method === 'tx') {
    return Object.keys(params).length === 1 &&
      typeof params.hash === 'string' && /^[A-Za-z0-9+/]{43}=$/.test(params.hash)
  }
  if (method !== 'abci_query') return false
  if (Object.keys(params).some((key) => !['path', 'data', 'height'].includes(key))) return false
  const { path, data, height } = params
  if (typeof data !== 'string' || (height !== undefined && (typeof height !== 'string' || !/^\d{1,15}$/.test(height)))) return false
  if (path === 'vm/qeval_json') {
    return data === Buffer.from(realm + '.GetSnapshotJSON()').toString('base64')
  }
  if (path === 'vm/qrender') return data === Buffer.from(realm + ':').toString('base64')
  return false
}

export default async function handler(req: VercelRequest, res: VercelResponse) {
  res.setHeader('Cache-Control', 'no-store')
  if (req.method !== 'POST') {
    res.setHeader('Allow', 'POST')
    return res.status(405).json({ error: 'Method not allowed' })
  }

  let body: unknown
  try {
    body = typeof req.body === 'string' ? JSON.parse(req.body) : req.body
  } catch {
    return res.status(400).json({ error: 'Invalid JSON' })
  }
  if (!allowed(body)) return res.status(400).json({ error: 'Unsupported RealmLens RPC request' })

  try {
    const upstream = await fetch(target, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(body),
      signal: AbortSignal.timeout(10_000),
    })
    if (!upstream.ok) return res.status(502).json({ error: 'RPC query unavailable' })
    return res.status(200).json(await upstream.json())
  } catch {
    return res.status(502).json({ error: 'RPC query unavailable' })
  }
}
