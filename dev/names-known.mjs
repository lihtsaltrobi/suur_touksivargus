const words=s=>new Set(s.trim().split(/\s+/))
export const language=words(`undefined NaN Infinity globalThis Object Function Array String Number Boolean Symbol BigInt Math JSON Reflect Proxy Date RegExp Promise
  Error TypeError RangeError SyntaxError EvalError ReferenceError URIError AggregateError Map Set WeakMap WeakSet WeakRef FinalizationRegistry
  ArrayBuffer SharedArrayBuffer Atomics DataView Int8Array Uint8Array Uint8ClampedArray Int16Array Uint16Array Int32Array Uint32Array
  BigInt64Array BigUint64Array Float16Array Float32Array Float64Array Intl WebAssembly Iterator parseInt parseFloat isNaN isFinite
  encodeURIComponent decodeURIComponent encodeURI decodeURI eval`)
// Where it runs. A name is here because the code uses it, not because the browser has it: window also holds name, event, top,
// status, parent, length, close, stop, open and hundreds more, and a forgotten const called name would pass for one of
// them. What is missing says so in the test; add it to the line it belongs to, if it was meant.
const everywhere=`console fetch performance setTimeout clearTimeout setInterval clearInterval queueMicrotask structuredClone btoa atob crypto
  URL URLSearchParams AbortController AbortSignal Blob Event EventTarget CustomEvent DOMException Headers Request Response
  ReadableStream DecompressionStream TextDecoder TextEncoder WebSocket navigator`
export const page=words(everywhere+` window self document location history localStorage sessionStorage indexedDB
  innerWidth innerHeight devicePixelRatio matchMedia getComputedStyle addEventListener removeEventListener dispatchEvent
  requestAnimationFrame cancelAnimationFrame requestIdleCallback cancelIdleCallback
  KeyboardEvent PointerEvent MouseEvent ProgressEvent MutationObserver ResizeObserver Worker DOMParser prompt
  Option Image Audio ImageData ImageBitmap Path2D OffscreenCanvas createImageBitmap VideoFrame MediaStream RTCPeerConnection AudioWorkletNode
  HTMLElement HTMLScriptElement HTMLCanvasElement HTMLImageElement HTMLVideoElement HTMLButtonElement CanvasRenderingContext2D OfflineAudioContext
  WebGLRenderingContext WebGL2RenderingContext WebGLProgram GPUBufferUsage GPUMapMode GPUTextureUsage GPUShaderStage
  XRWebGLBinding XRWebGLLayer XRRigidTransform __THREE_DEVTOOLS__`)
export const worker=words(everywhere+` self postMessage onmessage addEventListener Worker location OffscreenCanvas createImageBitmap ImageData`)
export const worklet=words(`AudioWorkletProcessor registerProcessor sampleRate currentTime console`)
export const node=words(everywhere+` process Buffer setImmediate clearImmediate`)
// Calls that send the function given to them into the page.
export const inPage=words(`evaluate evaluateHandle waitForFunction addInitScript $eval $$eval evaluateAll`)
// B2205: what runs in the browser's sound thread.
export const worklets=words(`public/voice-worklet.js`)
export const workers=words(`public/tile-worker.js public/readback-worker.js public/own/gl-text-worker.js`)
// Scripts of dev/ that a page loads: they stand beside the game's own files there.
export const pages=words(`dev/casino/hall.js dev/casino/meri.js dev/cover-ink.js dev/cover-shots.mjs dev/debug.js dev/debug-rules.js dev/film/cast.js dev/film/score.js dev/film/shots.js dev/film/sound.js dev/film/stage.js dev/film/ptk/01-kaadrid.js dev/trailer-cards.js dev/trailer-page.js dev/trailer-shots.mjs dev/trailer-sound.js dev/ui-mock/mock.js dev/ui-mock/a.js dev/ui-mock/parts.js`)
// Scripts of Node that keep functions for the page in a list, as text or for another file: a name of either will do there.
export const mixed=words(`dev/waste-check.mjs dev/lines-check.mjs dev/voice-check.mjs dev/physics-check.mjs dev/flight-check.mjs dev/shove-check.mjs dev/topple-check.mjs dev/test-street.mjs dev/skid-check.mjs dev/held-clock.mjs dev/door-work.mjs dev/facing.mjs dev/live.mjs dev/stalls.mjs dev/zfight.mjs dev/zfight-walls.mjs dev/luxury-check.mjs`)
// Not in the repo: the browser that dev/ and tools/ drive. file>package: only from there; three.tsl waits for row 3 of
// docs/webgpu-migration.md, nobody loads it yet, and it needs an import map before anybody can.
export const packages=words(`playwright public/vendor/three.tsl.min.js>three/webgpu`)
