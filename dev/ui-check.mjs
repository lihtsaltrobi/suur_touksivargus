#!/usr/bin/env node
// B2050: what npm test can see of docs/ui.md without a browser. It reads style.css, window.css and the styles written into the
// modules, and counts for each window (the first id or class of a rule, or the file):
//   small   letters under 12 px              low     a button, field or × under 44 px
//   colour  a colour that is not one of the names in window.css (white and black, and any transparency, are free)
//   corner  a round corner other than a full circle     blur   a blurred city behind a window
//   window  a dialog of its own, not made by windowFrame()
// and in the windows made of the parts, every word that is wider than its place on a phone of 360 px (edge).
// The phone (phone.css) has its rules in docs/phone.md. What was there on 28.12.2026 is in dev/ui-old.json: a window may not have
// more than that, and the list may only get shorter.
//   node dev/ui-check.mjs           what is worse than the list, and what is better
//   node dev/ui-check.mjs --write   makes the list shorter; it never makes it longer
import {readFileSync,readdirSync,writeFileSync} from 'node:fs'
import {pathToFileURL} from 'node:url'
import {textWidth} from './ui-text.mjs'
const dir=new URL('../public/',import.meta.url),read=f=>readFileSync(new URL(f,dir),'utf8')
export const oldFile=new URL('./ui-old.json',import.meta.url)
const named={white:'ffffff',black:'000000'}
export const hex=c=>{const n=c.replace('#','').toLowerCase();return named[n]||(n.length<6?[...n.slice(0,3)].map(x=>x+x).join(''):n.slice(0,6))}
export const palette=css=>new Set(['ffffff','000000',...[...css.matchAll(/--[\w-]+:\s*(#[0-9a-f]{3,8})\b/gi)].map(m=>hex(m[1]))])
// Every colour of a value: #…, rgb(…).
export const colours=v=>[...v.matchAll(/#[0-9a-f]{8}\b|#[0-9a-f]{6}\b|#[0-9a-f]{3,4}\b/gi)].map(m=>hex(m[0])).concat([...v.matchAll(/rgba?\(\s*(\d+)[\s,]+(\d+)[\s,]+(\d+)/g)].map(m=>[1,2,3].map(i=>(+m[i]).toString(16).padStart(2,'0')).join('')))
export function rules(css){
  const out=[],text=css.replace(/\/\*[\s\S]*?\*\//g,'').replace(/url\((['"]?)[\s\S]*?\1\)/g,'url()')
  for(const m of text.matchAll(/([^{}]+)\{([^{}]*)\}/g)){const sel=m[1].trim();if(!/^(@|from\b|to\b|\d)/.test(sel))out.push([sel,m[2]])}
  return out
}
export const owner=sel=>sel.match(/#panel:has\((#[\w-]+)/)?.[1]||sel.match(/#[\w-]+/)?.[0]||sel.match(/\.[\w-]+/)?.[0]||sel.match(/[\w-]+/)?.[0]||sel
const pressed=/(^|[\s>+~(,])(button|select|input|textarea|summary)(?![\w-])[^\s>+~]*$|\.(close|key)(?![\w-])[^\s>+~]*$/
const px=v=>{const n=[...v.matchAll(/(\d*\.?\d+)px/g)].map(m=>+m[1]);return n.length?n[0]:null}
export function faults(body,sel,known){
  const out=[],press=sel.split(',').some(s=>pressed.test(s.trim())&&!/::|\[type="?(range|checkbox|radio|color)/.test(s))
  for(const d of body.split(';')){
    const i=d.indexOf(':');if(i<0)continue
    const k=d.slice(0,i).trim(),v=d.slice(i+1).trim()
    if(k==='font-size'||k==='font'){const n=px(v);if(n!==null&&n>0&&n<12)out.push('small')}
    if(press&&/^(min-)?(height|width)$/.test(k)){const n=px(v);if(/^\d*\.?\d+px/.test(v)&&n<44&&n>0)out.push('low')}
    if(/radius$/.test(k)&&/(^|[\s(])(?!0px)\d*\.?\d+px/.test(v)&&!/^(9{2,}|1000)px$/.test(v))out.push('corner')
    if(/^(-webkit-)?backdrop-filter$/.test(k)&&/blur/.test(v))out.push('blur')
    for(const c of colours(v))if(!known.has(c))out.push('colour')
  }
  return out
}
// The arguments of every call of name(…) in a source, brackets and strings respected.
export function calls(src,name){
  const out=[];for(const m of src.matchAll(new RegExp('(?<![\\w.])'+name+'\\(','g'))){
    let i=m.index+m[0].length,deep=1,q='';const from=i
    for(;i<src.length&&deep;i++){const c=src[i];if(q){if(c==='\\')i++;else if(c===q)q=''}else if(/['"`]/.test(c))q=c;else if(/[([{]/.test(c))deep++;else if(/[)\]}]/.test(c))deep--}
    out.push(src.slice(from,i-1))
  }
  return out
}
const strings=s=>[...s.matchAll(/'((?:[^'\\]|\\.)*)'/g)].map(m=>m[1])
// The places of a line on a phone 360 px wide, in px, and the letters there (window.css).
export const PLACE={name:{room:138,size:16},arrows:{room:106,size:16},value:{room:150,size:16},title:{room:290,size:34}}
export function wide(src){
  const out=[],look=(text,p)=>{for(const w of String(text).split(/[\s-]+/))if(textWidth(w,p.size)>p.room)out.push(w)}
  for(const part of ['choice','toggle','slider','entry','fact'])for(const c of calls(src,part)){
    const s=strings(c);if(!/^\s*'/.test(c)||!s.length)continue
    look(s[0],PLACE.name)
    if(part==='choice')for(const m of c.matchAll(/\[\s*[^\[\],]+,\s*'((?:[^'\\]|\\.)*)'\s*\]/g))look(m[1],PLACE.arrows)
    if(part==='entry'||part==='fact')if(/^\s*'(?:[^'\\]|\\.)*'\s*,\s*'/.test(c))look(s[1],PLACE.value)
  }
  // B2040: the lines of the settings (settings-list.js).
  if(/from '\.\/settings-list\.js'/.test(src))for(const m of src.matchAll(/\bname:\s*'((?:[^'\\]|\\.)*)'/g))look(m[1],PLACE.name)
  for(const c of calls(src,'windowFrame')){const t=c.match(/title:\s*'((?:[^'\\]|\\.)*)'/);if(t)look(t[1],PLACE.title)}
  return out
}
export function scan(files){ // files: {name: text}
  const known=palette(rules(files['window.css']).find(([s])=>s==='.win')[1].replace(/;/g,';\n')),found={}
  const add=(who,kind)=>{const w=found[who]??={};w[kind]=(w[kind]||0)+1}
  for(const [f,text] of Object.entries(files)){
    if(f.endsWith('.css')){for(const [sel,body] of rules(text))for(const k of faults(body,sel,known))add(owner(sel),k);continue}
    for(const m of text.matchAll(/cssText\s*=\s*((?:'(?:[^'\\]|\\.)*'|`[^`]*`|\s*\+\s*)+)/g))for(const k of faults(m[1].replace(/['`+]/g,''),'div',known))add(f,k)
    if(f!=='window-ui.js'){
      for(const m of text.matchAll(/(createElement|\bel|\bmake|\btag)\('dialog'/g))add(f,'window')
      if(/from '\.\/(window-ui|settings-list)\.js'/.test(text))for(const w of wide(text))add(f,'edge')
    }
  }
  return found
}
export const sources=()=>Object.fromEntries(['style.css','window.css','screen.css',...readdirSync(dir).filter(f=>f.endsWith('.js'))].map(f=>[f,read(f)]))
// What is worse and what is better than the list: [who, kind, now, before].
export function compare(now,old){
  const worse=[],better=[]
  for(const who of new Set([...Object.keys(now),...Object.keys(old)]))for(const kind of new Set([...Object.keys(now[who]||{}),...Object.keys(old[who]||{})])){
    const a=now[who]?.[kind]||0,b=old[who]?.[kind]||0;if(a>b)worse.push([who,kind,a,b]);else if(a<b)better.push([who,kind,a,b])
  }
  return {worse,better}
}
export const written=list=>'{\n'+Object.keys(list).filter(k=>Object.keys(list[k]).length).sort().map(k=>JSON.stringify(k)+':'+JSON.stringify(Object.fromEntries(Object.entries(list[k]).sort()))).join(',\n')+'\n}\n'
if(import.meta.url===pathToFileURL(process.argv[1]||'').href){
  let old;try{old=JSON.parse(readFileSync(oldFile,'utf8'))}catch{old=null}
  const now=scan(sources()),{worse,better}=compare(now,old||now),say=l=>l.map(([w,k,a,b])=>'  '+w+' '+k+': '+a+', '+b+' on the list').join('\n')
  if(worse.length)console.log('Worse than the list (docs/ui.md):\n'+say(worse))
  if(better.length)console.log('Better than the list:\n'+say(better))
  if(process.argv.includes('--write')&&(better.length||!old)){
    const next=old||now
    for(const [w,k,a] of better)if(a)next[w][k]=a;else delete next[w][k]
    writeFileSync(oldFile,written(next));console.log('dev/ui-old.json written')
  }
  if(!worse.length&&!better.length)console.log('KORRAS '+Object.keys(old||now).length+' old windows and parts on the list')
  process.exitCode=worse.length?1:0
}
