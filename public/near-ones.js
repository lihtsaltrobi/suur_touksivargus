// B1982: the walkers and the cars of the town within some 70 m of the camera or of the player (near-ones-rules.js), for those who
// ask in every picture. Read at once: the lists are filled anew. Who asks measures for itself, as from town.about.
import {G,p,camera,town} from './game.js'
import {nearOnes} from './near-ones-rules.js'

const find=nearOnes()
export const close=()=>find(town.about,G.elapsed,town.changes,camera.position,p)
