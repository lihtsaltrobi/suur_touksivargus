// B1982: the lists of piles.js as three.js takes them; piles.js itself is for a tile worker too.
import {BufferAttribute} from './vendor/three.module.min.js'
import {float32,corners} from './piles.js'

export const floats=(pile,size)=>new BufferAttribute(float32(pile),size)
export const indexed=pile=>new BufferAttribute(corners(pile),1)
