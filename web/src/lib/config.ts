import { ONYX_CHAIN_ID, ONYX_GNOWEB, ONYX_REALM_PATH, ONYX_RPC, ONYX_INDEXER } from '../../network'

export const REALM_PATH = import.meta.env.VITE_REALM_PATH || ONYX_REALM_PATH
export const CHAIN_ID = import.meta.env.VITE_CHAIN_ID || ONYX_CHAIN_ID
export const GNO_WEB_URL = import.meta.env.VITE_GNOWEB_URL || ONYX_GNOWEB
export const WALLET_RPC = import.meta.env.VITE_WALLET_RPC_URL || ONYX_RPC
export const RPC_URL = import.meta.env.VITE_RPC_URL || '/api/rpc'
export const REALM_URL = new URL(REALM_PATH.slice('gno.land'.length), GNO_WEB_URL).href
export const INDEXER_URL = import.meta.env.VITE_INDEXER_URL || ONYX_INDEXER
export const SOURCE_URL = 'https://github.com/xkoo115/realmlens'
export const FAUCET_URL = 'https://faucet.gno.land/'
export const ADENA_URL = 'https://www.adena.app/'
export const MAX_ENTRIES = 50
export const MAX_MESSAGE = 140
export const MAX_TAG = 24

export function asset(name: string) {
  return import.meta.env.BASE_URL + name
}
