// B2352: public/voice/times.json: {id: ms} of the clips of the missions that take longer to say than to read (scene-rules.js readMs), for the
// server's timetable of the talk (server/mission-film.mjs). Only the lines marked `tight` in voice/lines.json. Run it after tools/voice-gen.py.
import {existsSync,readFileSync,writeFileSync} from 'node:fs'
import {fileURLToPath} from 'node:url'
import {readMs} from '../public/scene-rules.js'

export const margin=150
// The length of an Ogg Opus file: where its last page ends, less what a player skips at the start.
export function oggMs(b){const i=b.lastIndexOf('OggS'),h=b.indexOf('OpusHead');return i<0||h<0?0:Math.round((Number(b.readBigUInt64LE(i+6))-b.readUInt16LE(h+10))/48)}
// A worker's line has two clips, his and hers, and one place in the timetable: the longer of them.
export function times(root=new URL('../',import.meta.url)){
  const out={}
  for(const r of JSON.parse(readFileSync(new URL('voice/lines.json',root),'utf8'))){
    const f=new URL('public/voice/'+r.id+'.ogg',root);if(!r.tight||!existsSync(f))continue
    const ms=oggMs(readFileSync(f))+margin,id=r.speaker==='prygi:tootaja'&&r.voice==='w'?r.id.slice(0,-1):r.id
    if(ms>readMs(r.text)&&ms>(out[id]||0))out[id]=ms
  }
  return Object.fromEntries(Object.entries(out).sort(([a],[b])=>a<b?-1:1))
}
if(process.argv[1]===fileURLToPath(import.meta.url)){const t=times();writeFileSync(new URL('../public/voice/times.json',import.meta.url),JSON.stringify(t)+'\n');console.log(Object.keys(t).length+' clips longer than their reading time')}
