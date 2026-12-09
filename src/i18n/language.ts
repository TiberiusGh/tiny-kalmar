export type Language = 'sv' | 'en'

let currentLang: Language = 'sv'

export function currentLanguage(): Language {
  return currentLang
}

export function setLanguage(language: Language): void {
  currentLang = language
  try {
    localStorage.setItem('tinyPlanet.language', language)
  } catch {
    // localStorage may be unavailable
  }
  document.documentElement.lang = language
  window.location.reload()
}

export function initLanguage(): void {
  const urlParams = new URLSearchParams(window.location.search)
  const urlLang = urlParams.get('lang')
  if (urlLang === 'en' || urlLang === 'sv') {
    currentLang = urlLang
    document.documentElement.lang = urlLang
    return
  }

  try {
    const stored = localStorage.getItem('tinyPlanet.language')
    if (stored === 'en' || stored === 'sv') {
      currentLang = stored
      document.documentElement.lang = stored
      return
    }
  } catch {
    // localStorage may be unavailable
  }

  const preferred = browserLanguage()
  currentLang = preferred
  document.documentElement.lang = preferred
}

function browserLanguage(): Language {
  const languages = navigator.languages?.length ? navigator.languages : [navigator.language ?? '']
  const prefersSwedish = languages.some((language) => language.toLowerCase().startsWith('sv'))
  return prefersSwedish ? 'sv' : 'en'
}
