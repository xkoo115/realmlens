import { useEffect, useState } from 'react'
import en from './en.json'
import zh from './zh.json'
import zhTW from './zh-TW.json'
import ja from './ja.json'
import es from './es.json'
import pt from './pt.json'
import ar from './ar.json'
import fr from './fr.json'
import it from './it.json'
import ru from './ru.json'
import ko from './ko.json'

export const languages = [
  { id: 'en', tag: 'en', label: 'English', dir: 'ltr' },
  { id: 'zh', tag: 'zh-Hans', label: '简体中文', dir: 'ltr' },
  { id: 'zh-TW', tag: 'zh-Hant', label: '繁體中文', dir: 'ltr' },
  { id: 'ja', tag: 'ja', label: '日本語', dir: 'ltr' },
  { id: 'ko', tag: 'ko', label: '한국어', dir: 'ltr' },
  { id: 'es', tag: 'es', label: 'Español', dir: 'ltr' },
  { id: 'pt', tag: 'pt-BR', label: 'Português', dir: 'ltr' },
  { id: 'fr', tag: 'fr', label: 'Français', dir: 'ltr' },
  { id: 'it', tag: 'it', label: 'Italiano', dir: 'ltr' },
  { id: 'ru', tag: 'ru', label: 'Русский', dir: 'ltr' },
  { id: 'ar', tag: 'ar', label: 'العربية', dir: 'rtl' },
] as const

export type Language = (typeof languages)[number]['id']
export type Translation = typeof en

const dictionaries: Record<Language, Translation> = { en, zh, 'zh-TW': zhTW, ja, es, pt, ar, fr, it, ru, ko }
const storageKey = 'realmlens_lang'

function preferredLanguage(value: string | null): Language | undefined {
  if (!value) return
  const parts = value.toLowerCase().split('-')
  if (parts[0] === 'zh' && parts.slice(1).some((part) => ['hant', 'tw', 'hk', 'mo'].includes(part))) return 'zh-TW'
  return languages.find(({ id }) => id === parts[0])?.id
}

function initialLanguage(): Language {
  const query = preferredLanguage(new URL(window.location.href).searchParams.get('lang'))
  if (query) return query
  try {
    return preferredLanguage(localStorage.getItem(storageKey)) ?? 'en'
  } catch {
    return 'en'
  }
}

export function useLanguage() {
  const [language, setLanguage] = useState<Language>(initialLanguage)
  const metadata = languages.find(({ id }) => id === language) ?? languages[0]

  useEffect(() => {
    document.documentElement.lang = metadata.tag
    document.documentElement.dir = metadata.dir
    document.title = 'RealmLens · ' + dictionaries[metadata.id].nav.lab
    try {
      localStorage.setItem(storageKey, metadata.id)
    } catch {
      // The active language is retained in React state.
    }
  }, [metadata])

  function select(next: Language) {
    const url = new URL(window.location.href)
    url.searchParams.set('lang', next)
    window.history.replaceState(null, '', url)
    setLanguage(next)
  }

  return { language, locale: metadata.tag, t: dictionaries[language], select }
}
