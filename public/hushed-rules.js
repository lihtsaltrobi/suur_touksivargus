// B2378: places of remembrance where the game keeps still: no small jobs, nobody who asks for a favour, no paint on its walls. [x, z, metres]. Pure.
export const hushed=[[-122814,37984,120]] // the memorial to the children lost with the ferry Estonia, Tahkuna
export const still=(x,z)=>hushed.some(([a,b,r])=>Math.hypot(x-a,z-b)<r)
