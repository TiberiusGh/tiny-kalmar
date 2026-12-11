import { LINKEDIN_URL, REPOSITORY_URL } from './authorLinks'

const OUTLINE = '#2b2a33'
const GREETING_STYLE = `padding: 4px 16px; font: 700 22px/1.2 'Trebuchet MS', 'Avenir Next', system-ui, sans-serif; color: ${OUTLINE};
  background: #ffd23f; border: 3px solid ${OUTLINE}; border-radius: 999px;`
const NOTE_STYLE = `padding: 4px 12px; font: 700 14px/1.4 'Trebuchet MS', 'Avenir Next', system-ui, sans-serif; color: ${OUTLINE};
  background: #fffaf0; border-radius: 8px;`

export function logConsoleGreeting() {
  console.log('%cHi 👋', GREETING_STYLE)
  console.log('%cNice that you noticed this message. Tiny Kalmar is open source, so feel free to look around.', NOTE_STYLE)
  console.log(`Source code: ${REPOSITORY_URL}`)
  console.log(`Say hi on LinkedIn: ${LINKEDIN_URL}`)
}
