// B2299: three.js's WebGL renderer, 200 kB, fetched only where it is to draw: a browser without WebGPU, a phone, or when WebGPU has failed.
// shaders: its own pieces of shader text and their values, as the game has changed them (kit/shaders.js forWebGL).
import {webglCame} from './kit/shaders.js'
export let three=null,shaders=null
export async function webgl(){
  if(three)return three
  const [renderer,texts]=await Promise.all([import('./vendor/three.module.min.js'),import('./vendor/three.shaders.min.js')])
  shaders=texts;webglCame(texts);return three=renderer
}
