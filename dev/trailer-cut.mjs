// B1960: cuts the trailer's shots, texts and sound into the film with ffmpeg, and the sheet of one picture a shot.
import {spawnSync} from 'node:child_process'
import {existsSync,mkdirSync,readFileSync,rmSync,writeFileSync,statSync} from 'node:fs'
import {join} from 'node:path'
import {line,total,spoken} from './trailer-line.mjs'

const run=(args,quiet=true)=>{const r=spawnSync('ffmpeg',['-hide_banner','-y',...(quiet?['-loglevel','error']:[]),...args],{encoding:'utf8',maxBuffer:1e8});if(r.status)throw Error('ffmpeg: '+r.stderr.slice(-1500));return r.stderr}
// The spoken lines as subtitles: ffmpeg's own text, each from a file, so no sign in it needs escaping. TRAILER_FONT: a bold ttf.
const font=(process.env.TRAILER_FONT||'C:/Windows/Fonts/segoeuib.ttf').replace(':','\\\\:')
function subtitles(dir,h){
  mkdirSync(dir,{recursive:true})
  return spoken.map((q,i)=>{
    const f=join(dir,`text${i}.txt`);writeFileSync(f,q.text)
    return `drawtext=fontfile=${font}:textfile=${f.replaceAll('\\','/').replace(':','\\\\:')}:fontsize=${Math.round(h*.044)}:fontcolor=white:borderw=${Math.round(h*.0045)}:bordercolor=black@.85:x=(w-tw)/2:y=h*.885:enable='between(t,${q.from.toFixed(2)},${q.to.toFixed(2)})'`
  }).join()
}
// Only the subtitles, on a film that is cut already.
export function subtitle(film,to){
  const dir=film+'.parts'
  run(['-i',film,'-vf',subtitles(dir,1080),'-c:v','libx264','-profile:v','high','-preset','slow','-crf','18','-maxrate','4.3M','-bufsize','8.6M','-pix_fmt','yuv420p','-c:a','copy','-movflags','+faststart',to])
  rmSync(dir,{recursive:true,force:true});return to
}
// draft: from the quick pictures, half the size.
export function cut({out,ff,draft=false}){
  const [w,h]=draft?[960,540]:[1920,1080],dir=join(out,draft?'draft':'shots'),parts=join(out,'parts'),c=n=>join(out,'cards',n+'.png');mkdirSync(parts,{recursive:true})
  const list=[]
  for(const [i,q] of line.entries()){
    const file=join(parts,String(i).padStart(2,'0')+'.mp4'),frames=Math.round(q.secs*30),enc=['-frames:v',String(frames),'-r','30','-c:v','libx264','-preset',draft?'veryfast':'medium','-crf',draft?'23':'12','-pix_fmt','yuv420p',file],src=q.shot&&join(dir,q.shot+'.mp4')
    if(src&&!existsSync(src)){console.log('missing',q.shot);run(['-f','lavfi','-i',`color=0x552233:s=${w}x${h}:r=30`,...enc])}
    else if(q.card)run(['-loop','1','-framerate','30','-i',c(q.card),'-vf',`scale=${w*2}:-2,zoompan=z='1+.05*on/${frames}':x='iw/2-(iw/zoom/2)':y='ih/2-(ih/zoom/2)':d=1:s=${w}x${h}:fps=30,format=yuv420p`,...enc])
    else if(q.phone)run(['-i',src,'-loop','1','-framerate','30','-i',c('telefon'),'-filter_complex',`[0:v]split[a][b];[a]scale=1920:-2,crop=1920:1080,gblur=sigma=38,eq=brightness=-.12[bg];[b]scale=486:864[f];[bg][f]overlay=(W-w)/2:(H-h)/2[p];[p][1:v]overlay=0:0,scale=${w}:${h},format=yuv420p`,...enc])
    else if(q.over){
      const ins=q.over.flatMap(([n])=>['-loop','1','-framerate','30','-t',String(q.secs),'-i',c(n)]);let g=`[0:v]scale=1920:1080[v0]`
      q.over.forEach(([,from,to],k)=>{g+=`;[${k+1}:v]format=rgba,fade=in:st=${from}:d=0.12:alpha=1[t${k}];[v${k}][t${k}]overlay=0:0:enable='between(t,${from},${to})'[v${k+1}]`})
      run(['-i',src,...ins,'-filter_complex',g+`;[v${q.over.length}]scale=${w}:${h},format=yuv420p`,...enc])
    }else run(['-i',src,'-vf',`scale=${w}:${h},setsar=1${q.light?`,eq=gamma=${q.light}:saturation=1.06`:''},format=yuv420p`,...enc])
    list.push(`file '${file.replaceAll('\\','/')}'`)
  }
  const names=join(parts,'list.txt');writeFileSync(names,list.join('\n'))
  // The loudness: a plain gain up to -14 LUFS with a limiter over it, so the quiet scene stays quiet (loudnorm alone would lift it).
  const wav=join(out,'sound.wav'),film=join(out,draft?'rough.mp4':'treiler.mp4'),meter=(src,af)=>+run(['-i',src,'-af',af+'ebur128','-f','null','-'],false).match(/Integrated loudness:\s+I:\s+(\S+) LUFS/)[1]
  const shaped=db=>`volume=${db.toFixed(2)}dB,alimiter=limit=.8:attack=3:release=80:level=false,`;let up=-14-meter(wav,'');for(let i=0;i<3;i++)up+=-14-meter(wav,shaped(up))
  run(['-f','concat','-safe','0','-i',names,'-i',wav,'-map','0:v','-map','1:a','-vf','scale=out_range=tv:out_color_matrix=bt709,format=yuv420p,'+subtitles(parts,h),'-c:v','libx264','-profile:v','high','-preset',draft?'veryfast':'slow',...(draft?['-crf','25']:['-crf','19','-maxrate','4M','-bufsize','8M']),'-color_primaries','bt709','-color_trc','bt709','-colorspace','bt709',
    '-af',shaped(up)+'aresample=48000','-c:a','aac','-b:a','192k','-t',String(total),'-movflags','+faststart',film])
  rmSync(parts,{recursive:true,force:true})
  const after=run(['-i',film,'-map','0:a','-af','ebur128=peak=true','-f','null','-'],false),last=after.slice(after.lastIndexOf('Summary'))
  return [film,`${total} s, ${(statSync(film).size/1e6).toFixed(1)} MB, ${last.match(/I:\s+(\S+ LUFS)/)?.[1]}, peak ${last.match(/Peak:\s+(\S+ dBFS)/)?.[1]}`]
}
// Pictures out of the finished film: each shot's middle (labels in Estonian), or one every `every` seconds.
export function pictures(film,dir,every=0){
  rmSync(dir,{recursive:true,force:true});mkdirSync(dir,{recursive:true})
  const at=every?Array.from({length:Math.floor(total/every)},(_,i)=>[(i*every+.02).toFixed(2),(i*every).toFixed(1)]):line.map((q,i)=>[(q.at+q.secs*(q.over?.8:.6)).toFixed(2),`${i+1}. ${q.label}`])
  return at.map(([t,name],i)=>{const f=join(dir,i+'.jpg');run(['-ss',t,'-i',film,'-frames:v','1','-vf','scale=600:-2','-q:v','3',f]);return {name,f}})
}
