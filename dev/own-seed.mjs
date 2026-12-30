// B2298, B2307: where the numbers stand that all programs of our own renderer share (public/own/seed.js, places.js). Goes to a few places
// in the game and into a room, takes the names that got a place there and are not in the seed yet, and adds them. Without it a name keeps
// its place from its second visit on only (localStorage ownPlaces), and the browser compiles that program once more.
//   node dev/own-seed.mjs --url http://127.0.0.1:8653 [--spots a,b]
import {parseArgs} from 'node:util'
import {writeFileSync,readFileSync,mkdirSync} from 'node:fs'
import {launch,open,shoot,readSpots} from './shots.mjs'
import {SEED,MANY} from '../public/own/seed.js'

const {values:o}=parseArgs({options:{url:{type:'string',default:'http://127.0.0.1:8653'},spots:{type:'string',default:'kesklinn-street,linnahall-shore,b1277-forest'}}})
const {browser}=await launch({webgpu:true})
try{
  const opts={size:[960,600],time:'22:00',season:'winter',weather:'snow',renderer:'own',hud:false},dir='.debug/own-seed',all=readSpots().spots
  const side=await open(browser,o.url,opts,'own-seed'),{page}=side;side.name='own-seed';page.setDefaultTimeout(600000);mkdirSync(dir,{recursive:true})
  for(const n of o.spots.split(',').filter(Boolean)){const s=all.find(s=>s.name===n);if(!s)throw Error('no spot '+n);await shoot(side,[s],opts,'own',dir)}
  const kept=await page.evaluate(()=>JSON.parse(localStorage.getItem('ownPlaces'))||{places:{},many:[]})
  const many=[...new Set([...MANY,...kept.many])].sort(),places=Object.entries({...SEED,...kept.places}).filter(([n])=>!many.includes(n)).sort(([a],[b])=>a<b?-1:1)
  const lines=[];for(const [n,q] of places){const r=`${n}:[${q}]`;if(!lines.length||lines.at(-1).length+r.length>150)lines.push('  '+r);else lines[lines.length-1]+=','+r}
  const file='public/own/seed.js',before=readFileSync(file,'utf8')
  writeFileSync(file,before.slice(0,before.indexOf('export const SEED'))+`export const SEED={\n${lines.join(',\n')}\n}\nexport const MANY=[${many.map(n=>`'${n}'`)}]\n`)
  console.log(places.length-Object.keys(SEED).length+' new places, '+places.length+' in all: '+file)
}finally{await browser.close()}
