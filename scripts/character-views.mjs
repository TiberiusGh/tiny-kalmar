import { writeFileSync } from 'node:fs'

const DEFAULT_SPOTS = [
  ['gamlaStan', 0, 0],
  ['gamlaStan', 3, -3],
  ['slottet', 0, -6],
  ['kattrumpan', 0, 0],
  ['ovreStaden', 0, 0],
  ['olandsbron', 0, 0],
]

const [, , port, outputFile, time = '0.3', spotsJson, url = 'http://localhost:5199/'] = process.argv
if (!port || !outputFile) {
  console.log('usage: node scripts/character-views.mjs <chromePort> <output.png> [timeFraction] [spotsJson] [url]')
  console.log('spotsJson: [["pocketId", east, north], ...]; each spot is shot facing forward and backward')
  process.exit(1)
}
const spots = spotsJson ? JSON.parse(spotsJson) : DEFAULT_SPOTS

const targets = await (await fetch(`http://127.0.0.1:${port}/json/list`)).json()
const page = targets.find((target) => target.type === 'page' && !target.url.startsWith('chrome://'))
const socket = new WebSocket(page.webSocketDebuggerUrl)
let nextId = 1
const pending = new Map()
socket.onmessage = (event) => {
  const message = JSON.parse(event.data)
  if (message.id && pending.has(message.id)) {
    pending.get(message.id)(message)
    pending.delete(message.id)
  }
}
const send = (method, params = {}) =>
  new Promise((resolve) => {
    const id = nextId++
    pending.set(id, resolve)
    socket.send(JSON.stringify({ id, method, params }))
  })
const wait = (milliseconds) => new Promise((resolve) => setTimeout(resolve, milliseconds))
const evaluate = async (expression) => (await send('Runtime.evaluate', { expression, awaitPromise: true, returnByValue: true })).result

await new Promise((resolve) => (socket.onopen = resolve))
await send('Runtime.enable')
await send('Page.enable')
const pageUrl = new URL(url)
pageUrl.searchParams.set('time', time)
await send('Page.navigate', { url: pageUrl.href })
await wait(7000)
await evaluate(`document.querySelector('.tp-title-begin')?.click()`)
await wait(4000)
await evaluate(`document.querySelectorAll('body > *:not(#app)').forEach((element) => (element.style.display = 'none'))`)

const shots = []
for (const [pocketId, east, north] of spots) {
  const result = await evaluate(
    `(() => { try { window.tinyPlanet.teleportToPocket('${pocketId}', ${east}, ${north}); return 'ok' } catch (error) { return String(error) } })()`,
  )
  if (result?.result?.value !== 'ok') console.log(`spot ${pocketId} ${east},${north}: ${JSON.stringify(result?.result?.value)}`)
  await wait(1800)
  shots.push((await send('Page.captureScreenshot', { format: 'png' })).result.data)
  await evaluate(`window.tinyPlanet.followCamera.turn(Math.PI)`)
  await wait(1800)
  shots.push((await send('Page.captureScreenshot', { format: 'png' })).result.data)
}

const columns = Number(process.env.COLUMNS ?? 2)
const cellWidth = 1280 / columns
const cellHeight = 800 / columns
const rows = Math.ceil(shots.length / columns)
const composeGrid = `(async (images) => {
  const canvas = document.createElement('canvas')
  canvas.width = 1280
  canvas.height = ${rows * cellHeight}
  const context = canvas.getContext('2d')
  for (const [index, data] of images.entries()) {
    const image = new Image()
    image.src = 'data:image/png;base64,' + data
    await image.decode()
    context.drawImage(image, (index % ${columns}) * ${cellWidth}, Math.floor(index / ${columns}) * ${cellHeight}, ${cellWidth}, ${cellHeight})
  }
  return canvas.toDataURL('image/png').split(',')[1]
})(${JSON.stringify(shots)})`
const grid = await send('Runtime.evaluate', { expression: composeGrid, awaitPromise: true, returnByValue: true })
writeFileSync(outputFile, Buffer.from(grid.result.result.value, 'base64'))
console.log(`saved ${outputFile} (${spots.length} spots, forward and backward, time ${time})`)
process.exit(0)
