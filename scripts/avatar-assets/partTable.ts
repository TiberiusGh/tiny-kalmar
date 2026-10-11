export type PartSlot = 'head' | 'top' | 'bottom' | 'shoes'
export type MaterialRole = 'skin' | 'skinShade' | 'hair' | 'primary' | 'fixed'
export type Gender = 'men' | 'women'

export interface SourcePart {
  slot: PartSlot
  id: string
  label: { sv: string; en: string }
  gender: Gender
  character: string
  meshSuffix: 'Head' | 'Body' | 'Legs' | 'Feet'
  roles: Record<string, MaterialRole>
  npcOnly?: boolean
}

export const sourceParts: SourcePart[] = [
  { slot: 'head', id: 'head-short', label: { sv: 'Kort', en: 'Short' }, gender: 'men', character: 'Casual_2', meshSuffix: 'Head', roles: { Skin: 'skin', Skin_Darker: 'skinShade', Eyebrows: 'hair', Hair: 'hair', Eye: 'fixed' } },
  { slot: 'head', id: 'head-spiky', label: { sv: 'Spretigt', en: 'Spiky' }, gender: 'men', character: 'Beach', meshSuffix: 'Head', roles: { Skin: 'skin', Eyebrows: 'hair', Hair: 'hair', Eye: 'fixed', Earrings: 'fixed' } },
  { slot: 'head', id: 'head-beard', label: { sv: 'Skägg', en: 'Beard' }, gender: 'men', character: 'Adventurer', meshSuffix: 'Head', roles: { Skin: 'skin', Eyebrows: 'hair', Hair: 'hair', Eye: 'fixed' } },
  { slot: 'head', id: 'head-bob', label: { sv: 'Page', en: 'Bob' }, gender: 'women', character: 'Casual', meshSuffix: 'Head', roles: { Skin: 'skin', Hair_Brown: 'hair', Hair_Blond: 'hair', Brown: 'fixed' } },
  { slot: 'head', id: 'head-updo', label: { sv: 'Uppsatt', en: 'Updo' }, gender: 'women', character: 'Formal', meshSuffix: 'Head', roles: { Skin: 'skin', Red: 'hair', Brown: 'fixed' } },
  { slot: 'head', id: 'head-mohawk', label: { sv: 'Tuppkam', en: 'Mohawk' }, gender: 'women', character: 'Punk', meshSuffix: 'Head', roles: { Skin: 'skin', Pink: 'hair', Black: 'hair', Hair_Brown: 'hair', Brown: 'fixed' } },

  { slot: 'top', id: 'top-tee', label: { sv: 'T-shirt', en: 'T-shirt' }, gender: 'men', character: 'Casual_2', meshSuffix: 'Body', roles: { Skin: 'skin', LightBrown: 'primary' } },
  { slot: 'top', id: 'top-hoodie', label: { sv: 'Huvtröja', en: 'Hoodie' }, gender: 'men', character: 'Casual_Hoodie', meshSuffix: 'Body', roles: { Skin: 'skin', Purple: 'primary' } },
  { slot: 'top', id: 'top-tank', label: { sv: 'Linne', en: 'Tank top' }, gender: 'men', character: 'Beach', meshSuffix: 'Body', roles: { Skin: 'skin', LightBrown: 'primary' } },
  { slot: 'top', id: 'top-vest', label: { sv: 'Väst', en: 'Vest' }, gender: 'men', character: 'Punk', meshSuffix: 'Body', roles: { Skin: 'skin', White: 'primary', Black: 'fixed' } },
  { slot: 'top', id: 'top-jacket', label: { sv: 'Kavaj', en: 'Jacket' }, gender: 'men', character: 'Suit', meshSuffix: 'Body', roles: { Skin: 'skin', Suit: 'primary', Tie: 'fixed', White: 'fixed' } },
  { slot: 'top', id: 'top-crop', label: { sv: 'Kort topp', en: 'Crop top' }, gender: 'women', character: 'Punk', meshSuffix: 'Body', roles: { Skin: 'skin', Pink: 'primary', Black: 'fixed' } },

  { slot: 'bottom', id: 'bottom-jeans', label: { sv: 'Jeans', en: 'Jeans' }, gender: 'men', character: 'Casual_2', meshSuffix: 'Legs', roles: { LightBlue: 'primary' } },
  { slot: 'bottom', id: 'bottom-shorts', label: { sv: 'Shorts', en: 'Shorts' }, gender: 'men', character: 'Casual_Hoodie', meshSuffix: 'Legs', roles: { Skin: 'skin', LightBlue: 'primary' } },
  { slot: 'bottom', id: 'bottom-swim', label: { sv: 'Badshorts', en: 'Swim shorts' }, gender: 'men', character: 'Beach', meshSuffix: 'Legs', roles: { Skin: 'skin', Red_Dark: 'primary', White: 'fixed' } },
  { slot: 'bottom', id: 'bottom-ripped', label: { sv: 'Slitna jeans', en: 'Ripped jeans' }, gender: 'men', character: 'Punk', meshSuffix: 'Legs', roles: { Skin: 'skin', LightBlue: 'primary' } },
  { slot: 'bottom', id: 'bottom-skirt', label: { sv: 'Kjol', en: 'Skirt' }, gender: 'women', character: 'Formal', meshSuffix: 'Legs', roles: { Skin: 'skin', LimeGreen: 'primary' } },

  { slot: 'shoes', id: 'shoes-sneakers', label: { sv: 'Gympaskor', en: 'Sneakers' }, gender: 'men', character: 'Casual_2', meshSuffix: 'Feet', roles: { Red_Dark: 'primary', White: 'fixed' } },
  { slot: 'shoes', id: 'shoes-sandals', label: { sv: 'Flip-flops', en: 'Flip-flops' }, gender: 'men', character: 'Beach', meshSuffix: 'Feet', roles: { Skin: 'skin', Red_Dark: 'primary' } },
  { slot: 'shoes', id: 'shoes-boots', label: { sv: 'Kängor', en: 'Boots' }, gender: 'men', character: 'Farmer', meshSuffix: 'Feet', roles: { Brown: 'primary', Brown2: 'fixed' } },
  { slot: 'shoes', id: 'shoes-loafers', label: { sv: 'Finskor', en: 'Dress shoes' }, gender: 'men', character: 'Punk', meshSuffix: 'Feet', roles: { Skin: 'skin', Black: 'primary' } },
  { slot: 'head', id: 'head-farmer', label: { sv: 'Halmhatt', en: 'Straw hat' }, gender: 'men', character: 'Farmer', meshSuffix: 'Head', roles: { Skin: 'skin', Eyebrows: 'hair', Beige: 'fixed', Red: 'fixed', Eye: 'fixed' }, npcOnly: true },
  { slot: 'top', id: 'top-gown', label: { sv: 'Klänning', en: 'Gown' }, gender: 'women', character: 'Formal', meshSuffix: 'Body', roles: { Skin: 'skin', LimeGreen: 'primary', Gold: 'fixed' }, npcOnly: true },
  { slot: 'bottom', id: 'bottom-gown', label: { sv: 'Klänning', en: 'Gown' }, gender: 'women', character: 'Formal', meshSuffix: 'Legs', roles: { Skin: 'skin', LimeGreen: 'primary' }, npcOnly: true },
  { slot: 'top', id: 'top-tunic', label: { sv: 'Livrock', en: 'Tunic' }, gender: 'women', character: 'Medieval', meshSuffix: 'Body', roles: { Skin: 'skin', DarkBrown: 'primary', Gold: 'fixed', LightBrown: 'fixed', Black: 'fixed', Metal: 'fixed' }, npcOnly: true },
  { slot: 'top', id: 'top-overalls', label: { sv: 'Hängselbyxor', en: 'Overalls' }, gender: 'men', character: 'Farmer', meshSuffix: 'Body', roles: { Skin: 'skin', LightBlue: 'primary', Brown: 'fixed', Beige: 'fixed' }, npcOnly: true },
]

export const KEPT_ANIMATIONS = ['Idle', 'Idle_Neutral', 'Walk', 'Run', 'Wave', 'Interact']
export const REFERENCE_CHARACTER = { gender: 'men' as Gender, character: 'Casual_2' }
