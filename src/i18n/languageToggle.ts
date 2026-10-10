import { currentLanguage, setLanguage } from './language'

const TOGGLE_STYLE = `
.tp-language-toggle {
  position: fixed;
  top: calc(48px + env(safe-area-inset-top));
  right: calc(12px + env(safe-area-inset-right));
  z-index: 11;
  padding: 6px 12px;
  border-radius: 999px;
  background: rgba(255, 255, 255, 0.92);
  font-family: system-ui, sans-serif;
  font-size: 13px;
  font-weight: 600;
  color: #2b2b36;
  border: none;
  cursor: pointer;
  box-shadow: 0 2px 8px rgba(0, 0, 0, 0.25);
  pointer-events: auto;
}

.tp-language-toggle:hover {
  background: rgba(255, 255, 255, 0.98);
}

.tp-language-toggle .lang-button {
  background: none;
  border: none;
  padding: 0;
  margin: 0 4px;
  cursor: pointer;
  color: #2b2b36;
  font-weight: 600;
  font-size: 13px;
}

.tp-language-toggle .lang-button.active {
  text-decoration: underline;
}

.tp-language-toggle .lang-separator {
  margin: 0 2px;
  color: #9b9bab;
}
`

export function mountLanguageToggle(): void {
  const styleElement = document.createElement('style')
  styleElement.textContent = TOGGLE_STYLE
  document.head.appendChild(styleElement)

  const container = document.createElement('div')
  container.className = 'tp-language-toggle'

  const svButton = document.createElement('button')
  svButton.className = 'lang-button'
  svButton.textContent = 'SV'
  svButton.onclick = () => setLanguage('sv')

  const separator = document.createElement('span')
  separator.className = 'lang-separator'
  separator.textContent = '|'

  const enButton = document.createElement('button')
  enButton.className = 'lang-button'
  enButton.textContent = 'EN'
  enButton.onclick = () => setLanguage('en')

  container.appendChild(svButton)
  container.appendChild(separator)
  container.appendChild(enButton)

  function updateActiveState() {
    const lang = currentLanguage()
    svButton.classList.toggle('active', lang === 'sv')
    enButton.classList.toggle('active', lang === 'en')
  }

  updateActiveState()
  document.body.appendChild(container)
}
