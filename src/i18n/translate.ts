import { currentLanguage } from './language'
import { en } from './en'
import { sv } from './sv'

function getNestedValue(obj: any, path: string): any {
  const keys = path.split('.')
  let current = obj
  for (const key of keys) {
    current = current[key]
    if (current === undefined) return ''
  }
  return current
}

function replacePlaceholders(text: string, parameters?: Record<string, string | number>): string {
  if (!parameters) return text
  return text.replace(/{(\w+)}/g, (match, key) => {
    const value = parameters[key]
    return value !== undefined ? String(value) : match
  })
}

export function t(key: string, parameters?: Record<string, string | number>): string {
  const language = currentLanguage()
  const dictionary = language === 'en' ? en : sv
  const value = getNestedValue(dictionary, key)

  if (Array.isArray(value)) {
    return value.join(', ')
  }

  const text = String(value)
  return replacePlaceholders(text, parameters)
}

export function tArray(key: string): string[] {
  const language = currentLanguage()
  const dictionary = language === 'en' ? en : sv
  const value = getNestedValue(dictionary, key)

  if (Array.isArray(value)) {
    return value
  }

  return []
}
