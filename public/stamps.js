// B1982: how often the lists of numbers a shape is made of were put in, taken off or thrown away (geometry.stamp), for what is noted
// of a shape as the graphics card has it (straight.js, gathered.js). New numbers in the same list have its own version.
import {T} from './art.js'

const shape=T.BufferGeometry.prototype
for(const name of ['setIndex','setAttribute','deleteAttribute','dispose']){
  const own=shape[name]
  shape[name]=function(...q){this.stamp=(this.stamp||0)+1;return own.apply(this,q)}
}
