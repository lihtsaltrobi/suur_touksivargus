// B2299: three.js's WebGL renderer, 200 kB, fetched only where it is to draw: a browser without WebGPU, a phone, or when WebGPU has failed.
export let three=null
export const webgl=async()=>three??=await import('./vendor/three.module.min.js')
