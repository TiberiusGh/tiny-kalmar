const OUTLINE = '#2b2a33'

export const gameplayStyles = `
.tp-gameplay { position: fixed; inset: 0; z-index: 10; pointer-events: none; overflow: hidden;
  font-family: 'Trebuchet MS', 'Avenir Next', system-ui, sans-serif; font-weight: 700; color: ${OUTLINE}; }
.tp-card { background: #fffaf0; border: 3px solid ${OUTLINE}; border-radius: 16px; box-shadow: 0 4px 0 ${OUTLINE}; }

.tp-checklist { position: absolute; top: 16px; left: 16px; display: flex; flex-direction: column; gap: 10px; width: 250px; }
.tp-quest { padding: 8px 12px 10px; }
.tp-quest-header { display: flex; justify-content: space-between; font-size: 15px; }
.tp-quest-count { opacity: 0.55; }
.tp-quest ul { list-style: none; margin: 6px 0 0; padding: 0; font-size: 13px; }
.tp-quest li { padding: 2px 0; opacity: 0.8; }
.tp-quest li.done { text-decoration: line-through; opacity: 0.4; }
.tp-quest.done .tp-quest-header span:first-child { text-decoration: line-through; opacity: 0.5; }

.tp-toast { position: absolute; top: 20px; left: 50%; display: flex; align-items: center; gap: 12px; padding: 10px 20px;
  font-size: 20px; transform: translate(-50%, -140px); transition: transform 0.35s cubic-bezier(0.3, 1.4, 0.5, 1); }
.tp-toast.visible { transform: translate(-50%, 0); }
.tp-toast-icon { font-size: 30px; }

.tp-hint { position: absolute; bottom: 16px; left: 50%; transform: translateX(-50%); padding: 8px 16px; font-size: 14px;
  white-space: nowrap; transition: opacity 1s; }
.tp-hint.faded { opacity: 0; }

.tp-end-card { position: absolute; inset: 0; display: none; align-items: center; justify-content: center; background: rgba(43, 42, 51, 0.35);
  pointer-events: auto; }
.tp-end-card.visible { display: flex; }
.tp-end-card .tp-card { padding: 28px 40px; text-align: center; max-width: 380px; }
.tp-end-title { font-size: 28px; margin-bottom: 8px; }
.tp-end-body { font-size: 16px; opacity: 0.75; margin-bottom: 18px; }
.tp-button { font: inherit; font-size: 16px; padding: 8px 22px; background: #f2a65a; color: ${OUTLINE}; border: 3px solid ${OUTLINE};
  border-radius: 999px; box-shadow: 0 3px 0 ${OUTLINE}; cursor: pointer; }
.tp-button:active { transform: translateY(2px); box-shadow: 0 1px 0 ${OUTLINE}; }

.tp-dialog { position: absolute; left: 50%; bottom: 28px; width: min(720px, calc(100vw - 32px)); min-height: 120px;
  padding: 26px 24px 18px; pointer-events: auto; cursor: pointer; opacity: 0; transform: translate(-50%, 30px);
  transition: opacity 0.2s, transform 0.2s; visibility: hidden; }
.tp-dialog.open { opacity: 1; transform: translate(-50%, 0); visibility: visible; }
.tp-dialog-name { position: absolute; top: -18px; left: 20px; padding: 3px 16px; font-size: 18px; color: #fff;
  background: var(--npc-color); border: 3px solid ${OUTLINE}; border-radius: 999px; text-shadow: 0 2px 0 rgba(0, 0, 0, 0.35); }
.tp-dialog-text { font-size: 21px; line-height: 1.35; min-height: 56px; }
.tp-dialog-prompt { position: absolute; right: 18px; bottom: 10px; font-size: 14px; opacity: 0; }
.tp-dialog-prompt.ready { opacity: 0.6; animation: tp-blink 1s infinite; }

.tp-bubble, .tp-marker { position: absolute; left: 0; top: 0; opacity: 0; transition: opacity 0.2s; }
.tp-bubble.visible, .tp-marker.visible { opacity: 1; }
.tp-bubble { max-width: 220px; padding: 8px 14px; font-size: 15px; line-height: 1.3; }
.tp-bubble::after { content: ''; position: absolute; left: 50%; bottom: -11px; width: 14px; height: 14px; background: #fffaf0;
  border: solid ${OUTLINE}; border-width: 0 3px 3px 0; transform: translateX(-50%) rotate(45deg); }
.tp-marker.visible { pointer-events: auto; cursor: pointer; }
.tp-marker-body { display: flex; flex-direction: column; align-items: center; animation: tp-bob 1s ease-in-out infinite; }
.tp-marker-icon { width: 34px; height: 34px; line-height: 28px; text-align: center; font-size: 24px; background: #ffd23f;
  border: 3px solid ${OUTLINE}; border-radius: 50%; box-shadow: 0 3px 0 ${OUTLINE}; }
.tp-marker-key { margin-top: 5px; padding: 0 8px; font-size: 12px; background: #fffaf0; border: 2px solid ${OUTLINE};
  border-radius: 6px; display: none; }
.tp-marker.in-range .tp-marker-key { display: block; }

@keyframes tp-bob { 50% { transform: translateY(-6px); } }
@keyframes tp-blink { 50% { opacity: 0.15; } }
`

export function injectGameplayStyles() {
  const style = document.createElement('style')
  style.textContent = gameplayStyles
  document.head.appendChild(style)
}
