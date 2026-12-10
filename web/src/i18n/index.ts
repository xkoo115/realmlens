import { useEffect, useState } from 'react'
import en from './en.json'
import zh from './zh.json'
import ja from './ja.json'

export type Language = 'en' | 'zh' | 'ja'
export type Translation = typeof en

const dictionaries: Record<Language, Translation> = { en, zh, ja }
const storageKey = 'realmlens_lang'

export const languages = [
  { id: 'en', label: 'English' },
  { id: 'zh', label: '简体中文' },
  { id: 'ja', label: '日本語' },
] as const

function isLanguage(value: string | null): value is Language {
  return value === 'en' || value === 'zh' || value === 'ja'
}

function initialLanguage(): Language {
  const query = new URL(window.location.href).searchParams.get('lang')
  if (isLanguage(query)) return query
  try {
    const saved = localStorage.getItem(storageKey)
    if (isLanguage(saved)) return saved
  } catch {
    // The URL and English default also work when storage is unavailable.
  }
  return 'en'
}

export function useLanguage() {
  const [language, setLanguage] = useState<Language>(initialLanguage)
  useEffect(() => {
    document.documentElement.lang = language === 'zh' ? 'zh-CN' : language
    try {
      localStorage.setItem(storageKey, language)
    } catch {
      // The active language is retained in React state.
    }
  }, [language])

  function select(next: Language) {
    const url = new URL(window.location.href)
    url.searchParams.set('lang', next)
    window.history.replaceState(null, '', url)
    setLanguage(next)
  }

  return { language, t: dictionaries[language], select }
}
