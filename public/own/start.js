// own/start.js (B2299, docs/own-renderer.md): starts the game's own renderer on a graphics card the browser gave (renderer.js, ?renderer=own). It joins the three
// parts: what lies on the card (store.js), the programs (text.js) and the picture (frame.js), and gives the rest of the game the names it knows three.js's by.
import {makeStore} from './store.js'
import {makeRenderer} from './frame.js'
import {sunShadows} from './shadows.js'
import {text,remember} from './text.js'
import {made,noted} from '../gpu-patient.js'
import {patience} from '../patient-rules.js'

export async function start(canvas,adapter){
  // More than the least a card must have, where it has it: the city's larger arrays and pictures.
  const wish={};for(const k of ['maxTextureDimension2D','maxBufferSize','maxStorageBufferBindingSize','maxSampledTexturesPerShaderStage','maxVertexBuffers','maxInterStageShaderVariables'])if(adapter.limits?.[k])wish[k]=k==='maxVertexBuffers'?8:adapter.limits[k]
  const device=await adapter.requestDevice({requiredLimits:wish,requiredFeatures:['float32-filterable','rg11b10ufloat-renderable'].filter(f=>adapter.features?.has(f))})
  const format=navigator.gpu.getPreferredCanvasFormat(),context=canvas.getContext('webgpu')
  // 1: copied from too (readback.js, snaps.js); opaque: the page never shines through.
  context.configure({device,format,alphaMode:'opaque',usage:16|1})
  const store=makeStore(device,{context}),renderer=makeRenderer({canvas,context,device,store,text:{...text(),remember},counts:made,noted,patience})
  renderer.sunShadows=parts=>renderer.shade=sunShadows(renderer,parts)
  renderer.oneSubmit={send:renderer.flush}
  // A picture of the page begins: before the game's own loop, which asks for its turn later.
  const tick=()=>{requestAnimationFrame(tick);renderer.next()};requestAnimationFrame(tick)
  return renderer
}
