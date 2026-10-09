function hash(x: number, y: number, z: number, seed: number) {
  let value = x * 374761393 + y * 668265263 + z * 2147483647 + seed * 144269504
  value = (value ^ (value >>> 13)) * 1274126177
  value = value ^ (value >>> 16)
  return (value & 0xffff) / 0xffff
}

function smoothstep(t: number) {
  return t * t * (3 - 2 * t)
}

function lerp(a: number, b: number, t: number) {
  return a + (b - a) * t
}

export function valueNoise(x: number, y: number, z: number, seed: number) {
  const cellX = Math.floor(x)
  const cellY = Math.floor(y)
  const cellZ = Math.floor(z)
  const fractionX = smoothstep(x - cellX)
  const fractionY = smoothstep(y - cellY)
  const fractionZ = smoothstep(z - cellZ)

  const corner = (offsetX: number, offsetY: number, offsetZ: number) =>
    hash(cellX + offsetX, cellY + offsetY, cellZ + offsetZ, seed)

  const bottom = lerp(
    lerp(corner(0, 0, 0), corner(1, 0, 0), fractionX),
    lerp(corner(0, 1, 0), corner(1, 1, 0), fractionX),
    fractionY,
  )
  const top = lerp(
    lerp(corner(0, 0, 1), corner(1, 0, 1), fractionX),
    lerp(corner(0, 1, 1), corner(1, 1, 1), fractionX),
    fractionY,
  )
  return lerp(bottom, top, fractionZ) * 2 - 1
}

export function fractalNoise(x: number, y: number, z: number, seed: number, octaves: number) {
  let total = 0
  let amplitude = 1
  let frequency = 1
  let amplitudeSum = 0
  for (let octave = 0; octave < octaves; octave++) {
    total += valueNoise(x * frequency, y * frequency, z * frequency, seed + octave * 31) * amplitude
    amplitudeSum += amplitude
    amplitude *= 0.5
    frequency *= 2
  }
  return total / amplitudeSum
}
