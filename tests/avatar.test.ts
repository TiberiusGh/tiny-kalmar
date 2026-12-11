import { readFile } from 'node:fs/promises'
import { beforeAll, describe, expect, test } from 'vitest'
import { createAvatar } from '../src/character/avatar'
import { avatarAssets, loadAvatarAssets } from '../src/character/avatarAssets'
import { PART_SLOTS, partsFor } from '../src/character/avatarCatalog'
import { parseOutfitJson, randomOutfit, sanitizeOutfit, DEFAULT_OUTFIT, SKIN_COLORS } from '../src/character/outfit'

const ROLES = ['skin', 'skinShade', 'hair', 'primary', 'fixed']

function readAvatarFile(fileName: string) {
  return readFile(`public/avatar/${fileName}`).then((buffer) => buffer.buffer.slice(buffer.byteOffset, buffer.byteOffset + buffer.byteLength) as ArrayBuffer)
}

beforeAll(() => loadAvatarAssets(readAvatarFile))

describe('avatar parts', () => {
  const parts = PART_SLOTS.flatMap((slot) => partsFor(slot).map((part) => ({ slot, part })))

  test.each(parts.map(({ slot, part }) => [slot, part.id] as const))('%s %s has meshes with known material roles', (_slot, partId) => {
    const part = parts.find((entry) => entry.part.id === partId)!.part
    const meshes = avatarAssets().partMeshes.get(partId)!
    expect(meshes.length).toBeGreaterThan(0)
    meshes.forEach((mesh) => {
      const material = part.materials[mesh.materialName]
      expect(material, `${partId} material ${mesh.materialName}`).toBeDefined()
      expect(ROLES).toContain(material.role)
      if (material.role === 'fixed') expect(material.color).toMatch(/^#[0-9a-f]{6}$/)
      const jointIndex = mesh.geometry.getAttribute('skinIndex')
      for (let vertex = 0; vertex < jointIndex.count; vertex++) expect(jointIndex.getX(vertex)).toBeLessThan(avatarAssets().boneNames.length)
    })
  })

  test('every slot offers at least four options', () => {
    PART_SLOTS.forEach((slot) => expect(partsFor(slot).length).toBeGreaterThanOrEqual(4))
  })

  test('every animation library clip only moves bones the avatar skeleton has', () => {
    const libraryClips = ['SitIdle', 'JumpAir', 'Dance', 'Talk'].map((name) => avatarAssets().clips.get(name))
    expect(libraryClips.every(Boolean)).toBe(true)
    const unknownBones = libraryClips.flatMap((clip) =>
      clip!.tracks.map((track) => track.name.split('.')[0]).filter((bone) => !avatarAssets().boneNames.includes(bone)),
    )
    expect(unknownBones).toEqual([])
  })

  test('the shared skeleton has the expected joints and clips', () => {
    expect(avatarAssets().boneNames).toContain('Head')
    ;['Idle', 'Idle_Neutral', 'Walk', 'Run', 'Wave', 'Interact'].forEach((name) => expect(avatarAssets().clips.has(name)).toBe(true))
  })
})

describe('outfits', () => {
  test('random outfits survive sanitizing unchanged', () => {
    const outfit = randomOutfit()
    expect(sanitizeOutfit(outfit, DEFAULT_OUTFIT)).toEqual(outfit)
  })

  test('legacy and broken outfits fall back safely', () => {
    expect(parseOutfitJson('not json')).toEqual(DEFAULT_OUTFIT)
    const legacy = parseOutfitJson(JSON.stringify({ skinColor: '#d9a066', hairStyle: 3, shirtColor: '#e8524a' }))
    expect(legacy.skinColor).toBe(SKIN_COLORS[2])
    expect(legacy.topColor).toBe('#e8524a')
    expect(legacy.head).toBe(DEFAULT_OUTFIT.head)
  })

  test('avatars build, animate and change outfit', () => {
    const avatar = createAvatar(randomOutfit())
    avatar.update({ deltaSeconds: 0.016, horizontalSpeed: 3, inAir: false })
    avatar.setOutfit(randomOutfit())
    avatar.update({ deltaSeconds: 0.016, horizontalSpeed: 0, inAir: true })
    avatar.dispose()
  })
})
