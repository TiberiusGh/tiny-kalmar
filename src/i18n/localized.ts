import { currentLanguage } from './language'

export interface Localized {
  sv: string
  en: string
}

export function localized(text: Localized): string {
  const language = currentLanguage()
  return language === 'en' ? text.en : text.sv
}
