const OUTLINE = '#2b2a33'

export const outfitMenuStyle = `
.outfit-toggle, .outfit-panel { position: fixed; right: 16px; z-index: 20; font-family: 'Trebuchet MS', 'Avenir Next', system-ui, sans-serif; font-weight: 700; color: ${OUTLINE}; }
.outfit-toggle { bottom: 16px; width: 46px; height: 46px; border-radius: 50%; font-size: 22px; cursor: pointer; background: #fffaf0; border: 3px solid ${OUTLINE}; box-shadow: 0 3px 0 ${OUTLINE}; display: grid; place-items: center; padding: 0; }
.outfit-toggle svg { width: 26px; height: 26px; display: block; margin: auto; }
.outfit-toggle:active { transform: translateY(2px); box-shadow: 0 1px 0 ${OUTLINE}; }
.outfit-panel { bottom: 76px; display: none; width: 280px; box-sizing: border-box; padding: 12px 14px 10px; border-radius: 16px; background: #fffaf0; border: 3px solid ${OUTLINE}; box-shadow: 0 4px 0 ${OUTLINE}; max-height: calc(100vh - 100px); overflow-y: auto; }
.outfit-panel.open { display: block; }
.outfit-title { margin: 0 0 8px; font-size: 18px; }
.outfit-section { margin-bottom: 10px; }
.outfit-label { margin-bottom: 4px; font-size: 13px; opacity: 0.7; }
.outfit-picker { display: flex; align-items: center; gap: 6px; margin-bottom: 6px; }
.outfit-value { flex: 1; min-height: 30px; line-height: 30px; text-align: center; border-radius: 10px; border: 2px solid ${OUTLINE}; background: #fff; font-size: 14px; }
.outfit-arrow, .outfit-random { font: inherit; color: ${OUTLINE}; border: 2px solid ${OUTLINE}; border-radius: 10px; cursor: pointer; background: #f2a65a; box-shadow: 0 2px 0 ${OUTLINE}; }
.outfit-arrow:active, .outfit-random:active { transform: translateY(1px); box-shadow: 0 1px 0 ${OUTLINE}; }
.outfit-arrow { width: 36px; height: 32px; font-size: 13px; }
.outfit-random { width: 100%; margin-top: 2px; padding: 8px; font-size: 15px; }
.outfit-swatches { display: flex; flex-wrap: wrap; gap: 6px; }
.outfit-swatch { width: 26px; height: 26px; padding: 0; border-radius: 50%; border: 2px solid ${OUTLINE}; cursor: pointer; }
.outfit-swatch.selected { outline: 3px solid ${OUTLINE}; outline-offset: 2px; }
.outfit-hint { margin-top: 8px; font-size: 11px; opacity: 0.6; text-align: center; }
html.touch .outfit-hint { display: none; }
.outfit-settings-row { display: flex; gap: 10px; align-items: center; flex-wrap: wrap; margin-top: 4px; }
.outfit-panel .mute-button { position: static !important; width: 40px; height: 40px; }
html.touch .outfit-toggle { top: calc(94px + env(safe-area-inset-top)); bottom: auto; right: calc(12px + env(safe-area-inset-right)); }
html.touch .outfit-panel { top: calc(148px + env(safe-area-inset-top)); bottom: auto; right: calc(12px + env(safe-area-inset-right));
  width: min(280px, calc(100vw - 24px)); max-height: calc(100vh - 126px); }
@media (max-width: 600px) {
  html.touch .outfit-toggle { top: calc(82px + env(safe-area-inset-top)); }
  html.touch .outfit-panel { top: calc(136px + env(safe-area-inset-top)); }
}
`
