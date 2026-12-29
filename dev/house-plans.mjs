// B2074: draws the plans of the luxury homes from the data they are built of: docs/luxury-<id>.svg, every floor beside the other.
//   node dev/house-plans.mjs [--check]   (--check: only says whether the files are as the homes are now)
import {readFileSync,writeFileSync} from 'node:fs'
import {homes} from '../public/luxury-rules.js'
import {levelAt} from '../public/luxury-kit.js'
import {furnishedHouse} from '../public/luxury-homes.js'
import {catalog,bounds} from '../public/plugins/home/layout.js'
const S=16,r=v=>Math.round(v*S*10)/10
const fills={terrass:'#e4cfae',garaaž:'#d8d8d6',vannituba:'#cfe3ea',spaa:'#cfe3ea',saun:'#dcb98c'}
export function drawn(h){
  const W=h.half.w*2+2,D=h.half.d*2+3.4,out=[],items=furnishedHouse(h.id).items,rect=(x,z,w,d,fill,more='')=>`<rect x="${r(x-w/2)}" y="${r(z-d/2)}" width="${r(w)}" height="${r(d)}" fill="${fill}"${more}/>`
  h.floors.forEach((f,n)=>{
    out.push(`<g transform="translate(${r(W*n+W/2)} ${r(D/2+1)})"><text x="${r(-h.half.w)}" y="${r(-h.half.d-.8)}" font-size="20" font-weight="700">${h.title} · ${f.name}</text>`)
    for(const z of f.zones)out.push(rect(z.x,z.z,z.w,z.d,fills[z.kind]||'#f4ecdc'))
    for(const p of h.pools.filter(p=>levelAt(h,p.y+.3)===n))out.push(rect(p.x,p.z,p.w,p.d,'#4fc3cf'),`<text x="${r(p.x)}" y="${r(p.z)}" text-anchor="middle" font-size="12"${p.w<5?` transform="rotate(-90 ${r(p.x)} ${r(p.z)})"`:''}>Bassein</text>`)
    for(const o of items)if((o.f||0)===n&&catalog[o.t].at==='floor'){const b=bounds(o);out.push(rect(o.x,o.z,b.w,b.d,catalog[o.t].flat?'#d9a59a':'#b9a88c',catalog[o.t].flat?' opacity=".5"':' stroke="#7c6d55" stroke-width=".6"'))}
    if(!n)for(const c of h.cars){const side=Math.abs(Math.sin(c.a))>.7;out.push(rect(c.x,c.z,side?4.4:1.9,side?1.9:4.4,'#5f83b5',' rx="5"'))}
    for(const s of h.stairs.filter(s=>s.f===n||s.f===n-1)){out.push(rect(s.x,s.z,s.w,s.d,'#fff',' stroke="#333"'));const long=s.way==='x'?s.w:s.d;for(let k=.3;k<long;k+=.3)out.push(s.way==='x'?rect(s.x-s.w/2+k,s.z,.03,s.d,'#333'):rect(s.x,s.z-s.d/2+k,s.w,.03,'#333'))}
    for(const q of h.parts)if((q.f||0)===n&&q.solid&&q.y0<f.y+1.5&&q.y1>f.y+.5)out.push(rect(q.x,q.z,Math.max(q.w,.1),Math.max(q.d,.1),q.m==='pane'?'#7db4d8':'#26303f'))
    for(const z of f.zones){const small=Math.min(z.w,z.d)<3.5;out.push(`<text x="${r(z.x)+(z.kind==="terrass"&&z.d>12&&z.w<10?20:0)}" y="${r(z.z)+(z.w*z.d>300?-60:z.kind==='terrass'&&z.d>12?-80:0)}" text-anchor="middle" font-size="${small?11:14}" font-weight="700" stroke="#fff" stroke-width="3" paint-order="stroke">${z.name}</text>`)}
    if(!n)out.push(`<path d="M${r(h.door.x)} ${r(h.door.z+.4)}l-7 12h14z" fill="#d8412f"/>`)
    out.push('</g>')
  })
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${r(W*h.floors.length)} ${r(D)}" font-family="sans-serif" fill="#1b2330"><rect width="100%" height="100%" fill="#fff"/>${out.join('')}</svg>\n`
}
if(import.meta.main){let old=0
  for(const h of Object.values(homes)){const f=new URL(`../docs/luxury-${h.id}.svg`,import.meta.url),s=drawn(h);if(process.argv.includes('--check')){if(readFileSync(f,'utf8')!==s){old++;console.log(h.id+' is drawn anew: node dev/house-plans.mjs')}}else writeFileSync(f,s)}
  process.exitCode=old?1:0
}
