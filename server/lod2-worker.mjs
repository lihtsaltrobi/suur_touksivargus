// B1548: indexes one municipal LoD2 zip off the main thread (server/lod2.mjs) and posts [tile key, blocks JSON].
import {parentPort,workerData} from 'node:worker_threads'
import {indexZip} from './land.mjs'
import {countryside} from './settled.mjs' // B2262

const {buf,E,N}=workerData
const tiles=await indexZip(Buffer.from(buf),E,N,countryside)
parentPort.postMessage([...tiles].map(([key,blocks])=>[key,JSON.stringify(blocks)]))
