import { writeFileSync } from 'node:fs'

const [, , port, pocketId, outputFile, url = 'http://localhost:5199/'] = process.argv
if (!pocketId || !outputFile) {
  console.log('usage: node scripts/pocket-views.mjs <chromePort> <pocketId> <output.png> [url]')
  process.exit(1)
}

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
await new Promise((resolve) => (socket.onopen = resolve))
await send('Runtime.enable')
await send('Page.enable')
await send('Page.navigate', { url })
await wait(7000)

const setupCamera = `(async () => {
  const globe = await import('/src/kalmar/world/globe.ts')
  const layout = await import('/src/kalmar/world/layout.ts')
  const pocket = layout.pockets['${pocketId}']
  if (!pocket) return 'unknown pocket ${pocketId}'
  for (const element of document.body.children) if (element.id !== 'app') element.style.display = 'none'
  const world = window.tinyPlanet
  const camera = world.camera
  world.scene.fog = null
  camera.far = 1000
  camera.updateProjectionMatrix()
  const axes = globe.placementAxes(pocket)
  const projection = await import('/src/kalmar/projection.ts')
  const centre = axes.up.clone().multiplyScalar(projection.LAND_TOP_RADIUS)
  world.controller.teleport(world.planet.surfacePosition(axes.up).addScaledVector(axes.up, 0.3))
  const distance = Math.max(8, pocket.kit.flatRadius * 1.9)
  window.__pocketView = { axes, centre, distance, bearing: 0 }
  if (!camera.__originalUpdate) camera.__originalUpdate = camera.updateMatrixWorld.bind(camera)
  camera.updateMatrixWorld = function () {
    const view = window.__pocketView
    const horizontal = view.axes.north.clone().multiplyScalar(-Math.cos(view.bearing)).addScaledVector(view.axes.east, -Math.sin(view.bearing))
    const offset = horizontal.multiplyScalar(view.distance * 0.62).addScaledVector(view.axes.up, view.distance * 0.78)
    camera.position.copy(view.centre).add(offset)
    camera.up.copy(view.axes.up)
    camera.lookAt(view.centre)
    camera.__originalUpdate(true)
    world.scene.traverse((object) => { if (object.name && object.name.startsWith('pocket-')) object.visible = true })
  }
  return 'ok'
})()`
const setup = await send('Runtime.evaluate', { expression: setupCamera, awaitPromise: true, returnByValue: true })
if (setup.result?.result?.value !== 'ok') {
  console.log('setup failed:', JSON.stringify(setup.result).slice(0, 400))
  process.exit(1)
}

const shots = []
for (const bearing of [0, 90, 180, 270]) {
  await send('Runtime.evaluate', { expression: `window.__pocketView.bearing = ${(bearing * Math.PI) / 180}` })
  await wait(900)
  const shot = await send('Page.captureScreenshot', { format: 'png' })
  shots.push(shot.result.data)
}

const composeGrid = `(async (images) => {
  const canvas = document.createElement('canvas')
  canvas.width = 1280
  canvas.height = 800
  const context = canvas.getContext('2d')
  for (const [index, data] of images.entries()) {
    const image = new Image()
    image.src = 'data:image/png;base64,' + data
    await image.decode()
    context.drawImage(image, (index % 2) * 640, Math.floor(index / 2) * 400, 640, 400)
  }
  return canvas.toDataURL('image/png').split(',')[1]
})(${JSON.stringify(shots)})`
const grid = await send('Runtime.evaluate', { expression: composeGrid, awaitPromise: true, returnByValue: true })
writeFileSync(outputFile, Buffer.from(grid.result.result.value, 'base64'))
console.log(`saved ${outputFile} (views from south, west, north, east of ${pocketId})`)
process.exit(0)
