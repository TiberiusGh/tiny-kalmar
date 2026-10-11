import { currentLanguage, setLanguage } from './language'

const LANGUAGE_SWITCH_STYLE = `
.language-switch { display: inline-flex; gap: 6px; }
.language-switch .lang-button { font: inherit; font-size: 14px; padding: 5px 14px; border-radius: 999px; border: 3px solid #2b2a33; background: #fffaf0; color: #2b2a33; box-shadow: 0 2px 0 #2b2a33; cursor: pointer; }
.language-switch .lang-button.active { background: #f2a65a; }
`

let languageSwitchStyleInjected = false

function injectLanguageSwitchStyle() {
  if (languageSwitchStyleInjected) return
  languageSwitchStyleInjected = true
  const styleElement = document.createElement('style')
  styleElement.textContent = LANGUAGE_SWITCH_STYLE
  document.head.appendChild(styleElement)
}

export function createLanguageSwitch(): HTMLElement {
  injectLanguageSwitchStyle()
  const container = document.createElement('div')
  container.className = 'language-switch'

  const swedishButton = document.createElement('button')
  swedishButton.className = 'lang-button'
  swedishButton.textContent = 'SV'
  swedishButton.onclick = () => setLanguage('sv')

  const englishButton = document.createElement('button')
  englishButton.className = 'lang-button'
  englishButton.textContent = 'EN'
  englishButton.onclick = () => setLanguage('en')

  container.append(swedishButton, englishButton)

  function updateActiveState() {
    const language = currentLanguage()
    swedishButton.classList.toggle('active', language === 'sv')
    englishButton.classList.toggle('active', language === 'en')
  }

  updateActiveState()
  return container
}
