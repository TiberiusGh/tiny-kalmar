import { writeFileSync } from 'node:fs'
const [, , port, url, outPrefix, ...steps] = process.argv
const targets = await (await fetch(`http://127.0.0.1:${port}/json/list`)).json()
let page = targets.find((t) => t.type === 'page' && !t.url.startsWith('chrome://'))
const socket = new WebSocket(page.webSocketDebuggerUrl)
let nextId = 1
const pending = new Map()
const logs = []
socket.onmessage = (event) => {
  const message = JSON.parse(event.data)
  if (message.id && pending.has(message.id)) {
    pending.get(message.id)(message)
    pending.delete(message.id)
  }
  if (message.method === 'Runtime.consoleAPICalled')
    logs.push(
      `[${message.params.type}] ` +
        message.params.args
          .map((a) => a.value ?? a.description ?? '')
          .join(' ')
          .slice(0, 400),
    )
  if (message.method === 'Runtime.exceptionThrown')
    logs.push('[exception] ' + (message.params.exceptionDetails.exception?.description ?? message.params.exceptionDetails.text).slice(0, 600))
  if (message.method === 'Log.entryAdded') logs.push(`[log:${message.params.entry.level}] ${message.params.entry.text.slice(0, 400)}`)
}
const send = (method, params = {}) =>
  new Promise((resolve) => {
    const id = nextId++
    pending.set(id, resolve)
    socket.send(JSON.stringify({ id, method, params }))
  })
const wait = (ms) => new Promise((r) => setTimeout(r, ms))
await new Promise((r) => (socket.onopen = r))
await send('Runtime.enable')
await send('Log.enable')
await send('Page.enable')
if (url !== '-') {
  await send('Page.navigate', { url })
  await wait(6000)
}
const keyInfo = {
  w: ['w', 'KeyW', 87],
  a: ['a', 'KeyA', 65],
  s: ['s', 'KeyS', 83],
  d: ['d', 'KeyD', 68],
  space: [' ', 'Space', 32],
  e: ['e', 'KeyE', 69],
  shift: ['Shift', 'ShiftLeft', 16],
  l: ['l', 'KeyL', 76],
  1: ['1', 'Digit1', 49],
  6: ['6', 'Digit6', 54],
  7: ['7', 'Digit7', 55],
  8: ['8', 'Digit8', 56],
  9: ['9', 'Digit9', 57],
  0: ['0', 'Digit0', 48],
  esc: ['Escape', 'Escape', 27],
}
let shotIndex = 0
for (const step of steps) {
  const [kind, argument, duration] = step.split(':')
  if (kind === 'wait') await wait(Number(argument))
  if (kind === 'shot') {
    const r = await send('Page.captureScreenshot', { format: 'png' })
    writeFileSync(`${outPrefix}-${shotIndex++}-${argument ?? ''}.png`, Buffer.from(r.result.data, 'base64'))
  }
  if (kind === 'key' || kind === 'hold') {
    const keys = argument.split('+').map((k) => keyInfo[k])
    for (const [key, code, keyCode] of keys)
      await send('Input.dispatchKeyEvent', { type: 'keyDown', key, code, windowsVirtualKeyCode: keyCode, text: key.length === 1 ? key : undefined })
    await wait(Number(duration ?? 80))
    for (const [key, code, keyCode] of keys.reverse()) await send('Input.dispatchKeyEvent', { type: 'keyUp', key, code, windowsVirtualKeyCode: keyCode })
  }
  if (kind === 'eval') {
    const r = await send('Runtime.evaluate', { expression: decodeURIComponent(argument), returnByValue: true, awaitPromise: true })
    logs.push('[eval] ' + JSON.stringify(r.result?.result?.value ?? r.result).slice(0, 40000))
  }
  if (kind === 'drag') {
    const [dx, dy] = [Number(argument), Number(duration ?? 0)]
    await send('Input.dispatchMouseEvent', { type: 'mousePressed', x: 700, y: 400, button: 'left', clickCount: 1 })
    for (let i = 1; i <= 10; i++)
      await send('Input.dispatchMouseEvent', { type: 'mouseMoved', x: 700 + (dx * i) / 10, y: 400 + (dy * i) / 10, button: 'left', buttons: 1 })
    await send('Input.dispatchMouseEvent', { type: 'mouseReleased', x: 700 + dx, y: 400 + dy, button: 'left', clickCount: 1 })
  }
}
writeFileSync(`${outPrefix}-log.txt`, logs.join('\n'))
console.log(logs.slice(0, 60).join('\n'))
process.exit(0)
