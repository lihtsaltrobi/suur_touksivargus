// B2008: before the game reads this browser's storage: the change of player asked for on the last page (link-rules.js settle).
import {settle} from './link-rules.js'
try{settle(localStorage,sessionStorage)}catch{} // blocked storage: there is no player here to change
