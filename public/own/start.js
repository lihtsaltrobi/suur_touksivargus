// own/start.js (B2299, docs/own-renderer.md): starts the game's own renderer on a graphics card the browser gave (renderer.js, ?renderer=own). It joins the three
// parts: what lies on the card (store.js), the programs (text.js) and the picture (frame.js), and gives the rest of the game the names it knows three.js's by.
import {makeStore} from './store.js'
import {makeRenderer} from './frame.js'
import {sunShadows} from './shadows.js'
import {makeText,text,remember} from './text.js'
import {made,noted} from '../gpu-patient.js'
import {patience} from '../patient-rules.js'

// The canvas as something the card draws on (gl-device.js has its own way: a WebGL2 context is one canvas's). 1: copied from too (readback.js, snaps.js); opaque: the page never shines through.
function windowOn(canvas,device){
  if(device.isGl)return device.windowOn(canvas)
  const context=canvas.getContext('webgpu')
  context.configure({device,format:navigator.gpu.getPreferredCanvasFormat(),alphaMode:'opaque',usage:16|1})
  return context
}
// A renderer for a small canvas of its own on the same card (a clip on the phone, vilks-art.js). What the two draw both have on the card for themselves.
// Its pictures begin with next() and go out with flush(), by whoever draws them.
function second(canvas,device){
  const context=windowOn(canvas,device),card=context.device??device,store=makeStore(card,{context}),renderer=makeRenderer({canvas,context,device:card,store,text:makeText()})
  if(card!==device)renderer.forceContextLoss=()=>card.destroy() // (a browser has only so many contexts: whoever is done with it says so)
  return renderer
}
export async function start(canvas,adapter){
  // More than the least a card must have, where it has it: the city's larger arrays and pictures.
  const wish={};for(const k of ['maxTextureDimension2D','maxBufferSize','maxStorageBufferBindingSize','maxSampledTexturesPerShaderStage','maxVertexBuffers','maxInterStageShaderVariables'])if(adapter.limits?.[k])wish[k]=k==='maxVertexBuffers'?8:adapter.limits[k]
  const device=await adapter.requestDevice({requiredLimits:wish,requiredFeatures:['float32-filterable','rg11b10ufloat-renderable'].filter(f=>adapter.features?.has(f))})
  const context=windowOn(canvas,device)
  const store=makeStore(device,{context}),renderer=makeRenderer({canvas,context,device,store,text:{...text(),remember},counts:made,noted,patience})
  store.prepare(['rgba8unorm-srgb','rgba8unorm','rg8unorm','r8unorm'])
  renderer.sunShadows=parts=>renderer.shade=sunShadows(renderer,parts)
  renderer.oneSubmit={send:renderer.flush}
  renderer.second=c=>second(c,device)
  // A picture of the page begins: before the game's own loop, which asks for its turn later.
  const tick=()=>{requestAnimationFrame(tick);renderer.next()};requestAnimationFrame(tick)
  return renderer
}
