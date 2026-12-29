// B2127: the game with 65 cars in all: made-up ones beside those of car-types.js, each with a present car's numbers and file. For the tests of
// what many cars cost: call before anything of the game is imported.
import {register} from 'node:module'

const lives=[['suburb','flats','small','country'],['centre','suburb','rich'],['small','country'],['flats','small'],['suburb','rich'],['centre','suburb','flats'],['country'],['suburb','flats','small'],['centre','rich'],['suburb','flats','country']]
// The text of car-types.js with made-up rows up to n in all.
export const grown=(text,n=65)=>text.replace('export const cars=rows.map(complete)',()=>`{const lives=${JSON.stringify(lives)},all=rows.filter(c=>!c.early)
rows.push(...Array.from({length:${n}-rows.length},(_,i)=>{const {price,line,street,exotic,...c}=all[i%all.length];return {...c,file:c.file||c.type.toLowerCase()+'.glb',type:'M'+i,make:'Proov '+i,lives:lives[i%lives.length],many:1+i%4,rare:i%9===8}}))}
export const cars=rows.map(complete)`)
export function moreCars(){
  const hook=`import {readFile} from 'node:fs/promises'
const grown=${grown},lives=${JSON.stringify(lives)}
export async function load(url,context,next){return url.endsWith('/public/car-types.js')?{format:'module',shortCircuit:true,source:grown(await readFile(new URL(url),'utf8'))}:next(url,context)}`
  register('data:text/javascript,'+encodeURIComponent(hook))
}
