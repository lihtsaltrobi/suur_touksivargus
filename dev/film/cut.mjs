// B1999: a chapter's shots, sound and subtitles made into the film with ffmpeg: the clean picture with a .srt beside it, the
// same with the subtitles in the picture, and one small enough for the chat (under 50 MB).
import {spawnSync} from 'node:child_process'
import {existsSync,mkdirSync,readFileSync,rmSync,statSync,writeFileSync} from 'node:fs'
import {join} from 'node:path'
import {plan,spoken} from './time.js'

export const fps=24
const ff=(args,quiet=true)=>{const r=spawnSync('ffmpeg',['-hide_banner','-y',...(quiet?['-loglevel','error']:[]),...args],{encoding:'utf8',maxBuffer:1e8});if(r.status)throw Error('ffmpeg: '+r.stderr.slice(-1500));return r.stderr}
const font=(process.env.FILM_FONT||'/usr/share/fonts/truetype/liberation/LiberationSans-Regular.ttf').replace(':','\\\\:')
// A line of speech in at most two rows, broken near its middle, better after a sign than between two words.
export function rows(text,most=42){
  if(text.length<=most)return text
  let best=null;for(let i=1;i<text.length;i++)if(text[i]===' '){const far=Math.abs(i-text.length/2)-(/[.,?!]/.test(text[i-1])?9:0);if(best===null||far<best.far)best={i,far}}
  return text.slice(0,best.i)+'\n'+text.slice(best.i+1)
}
// The subtitles: up a little before the line, long enough to be read, never two at once. A line of sentences longer than
// two rows is shown in parts, by their letters.
export function subtitles(chapter,voices){
  const out=[]
  for(const l of spoken(chapter,voices).filter(l=>l.first)){
    const parts=[];for(const s of l.text.match(/[^.?!]+[.?!]+\s*/g)||[l.text]){const last=parts.at(-1);if(last&&(last+s).trim().length<=62)parts[parts.length-1]=last+s;else parts.push(s)}
    let t=l.at;for(const p of parts){const d=l.dur*p.length/l.text.length;out.push({from:t-.05,to:t+d,text:p.trim(),end:p===parts.at(-1)});t+=d}
  }
  out.sort((a,b)=>a.from-b.from)
  for(const [i,q] of out.entries()){q.to=Math.max(q.to+(q.end?.45:0),q.from+1.1);const next=out[i+1];if(next&&q.to>next.from-.04)q.to=next.from-.04}
  return out.map(q=>({...q,text:rows(q.text)}))
}
const stamp=t=>{const m=Math.max(0,Math.round(t*1000));return [m/36e5,m/6e4%60,m/1000%60].map(v=>String(Math.floor(v)).padStart(2,'0')).join(':')+','+String(m%1000).padStart(3,'0')}
const loud=(src,af='')=>+ff(['-i',src,'-map','0:a','-af',af+'ebur128','-f','null','-'],false).match(/Integrated loudness:\s+I:\s+(\S+) LUFS/)[1]

export function cut({chapter,dir,draft=false}){
  const {shots,total}=plan(chapter),[w,h]=draft?[960,540]:[1920,1080],voices=JSON.parse(readFileSync(join(dir,'voices.json'),'utf8')),parts=join(dir,'parts'),name=`ptk${chapter.nr}`,missing=[]
  mkdirSync(parts,{recursive:true})
  const list=shots.map((q,i)=>{
    const file=join(parts,String(i).padStart(3,'0')+'.mp4'),src=q.black?null:join(dir,draft?'draft':'shots',q.name+'.mp4'),n=Math.round((q.at+q.secs)*fps)-Math.round(q.at*fps),enc=['-frames:v',String(n),'-r',String(fps),'-an','-c:v','libx264','-preset',draft?'veryfast':'medium','-crf',draft?'23':'11','-pix_fmt','yuv420p',file]
    const words=(q.words||[]).map(([text,from,to,o={}],k)=>{const f=join(parts,`word${i}-${k}.txt`);writeFileSync(f,text);const px=Math.round(h*(o.size||.05)),d=o.fade??.8
      return `drawtext=fontfile=${o.bold===false?font:font.replace('Regular','Bold')}:textfile=${f}:fontsize=${px}:fontcolor=${o.color||'white'}:x=${o.x||'(w-tw)/2'}:y=${o.y||'(h-th)/2'}:alpha='min(1,max(0,min((t-${from})/${d},(${to}-t)/${d})))'`})
    const fade=[...(q.fadein?[`fade=in:st=0:d=${q.fadein}`]:[]),...(q.fadeout?[`fade=out:st=${q.secs-q.fadeout}:d=${q.fadeout}`]:[])]
    if(!src)ff(['-f','lavfi','-i',`color=black:s=${w}x${h}:r=${fps}`,...words.length?['-vf',[...words,...fade].join()]:[],...enc])
    else if(!existsSync(src)){missing.push(q.name);ff(['-f','lavfi','-i',`color=0x552233:s=${w}x${h}:r=${fps}`,...enc])}
    // light: lifted a little (gamma); the last frame is held if a shot is a frame short.
    else ff(['-i',src,'-vf',[`scale=${w}:${h},setsar=1`,...(q.light||chapter.light)?[`eq=gamma=${q.light||chapter.light}:saturation=${q.sat||1.06}`]:[],...words,...fade,'tpad=stop_mode=clone:stop_duration=1','format=yuv420p'].join(),...enc])
    return `file '${file}'`
  })
  writeFileSync(join(parts,'list.txt'),list.join('\n'))
  const subs=subtitles(chapter,voices),srt=join(dir,name+'.srt');writeFileSync(srt,subs.map((q,i)=>`${i+1}\n${stamp(q.from)} --> ${stamp(q.to)}\n${q.text}\n`).join('\n'))
  const px=Math.round(h*.042),written=subs.flatMap((q,i)=>q.text.split('\n').map((row,k,all)=>{const f=join(parts,`sub${i}-${k}.txt`);writeFileSync(f,row);return `drawtext=fontfile=${font}:textfile=${f}:fontsize=${px}:fontcolor=white:borderw=${Math.max(1,Math.round(h*.0028))}:bordercolor=black@.8:shadowx=0:shadowy=2:shadowcolor=black@.5:x=(w-tw)/2:y=${Math.round(h*.925-px*1.22*(all.length-k-.15))}+${px}-ascent:enable='between(t,${q.from.toFixed(2)},${q.to.toFixed(2)})'`}))
  // Loudness of a film for phones and laptops: -16 LUFS, peaks under full scale also between the samples and after AAC.
  const wav=join(dir,'sound.wav'),shape=db=>`volume=${db.toFixed(2)}dB,alimiter=limit=.72:attack=4:release=120:level=false,`;let up=-16-loud(wav);for(let i=0;i<2;i++)up+=-16-loud(wav,shape(up))
  const join_=['-f','concat','-safe','0','-i',join(parts,'list.txt'),'-i',wav,'-map','0:v','-map','1:a'],tags=['-color_primaries','bt709','-color_trc','bt709','-colorspace','bt709'],tv='scale=out_range=tv:out_color_matrix=bt709,format=yuv420p',tail=['-af',shape(up)+'aresample=48000','-c:a','aac','-b:a','192k','-t',total.toFixed(3),'-movflags','+faststart']
  const made=[]
  const write=(file,subbed,video)=>{ff([...join_,'-vf',[tv,...subbed?written:[]].join(),'-c:v','libx264','-profile:v','high',...video,...tags,...tail,file]);made.push(`${file} ${(statSync(file).size/1e6).toFixed(1)} MB`)}
  if(draft)write(join(dir,name+'-toores.mp4'),true,['-preset','veryfast','-crf','25'])
  else{
    write(join(dir,name+'-parim.mp4'),false,['-preset','slow','-crf','15'])
    write(join(dir,name+'-subtiitritega.mp4'),true,['-preset','slow','-crf','16'])
    const rate=Math.floor(Math.min(8000,46*8e3/total-200));write(join(dir,name+'-vestlusesse.mp4'),true,['-preset','slow','-crf','20','-maxrate',rate+'k','-bufsize',rate*2+'k'])
  }
  rmSync(parts,{recursive:true,force:true})
  return [...made,`${total.toFixed(1)} s, ${shots.length} shots, ${subs.length} subtitles${missing.length?', MISSING '+missing.join(' '):''}`].join('\n')
}
// One picture of every shot, or one every so many seconds, on a sheet: no browser needed.
export function sheet({chapter,dir,draft=false,every=0}){
  const {shots,total}=plan(chapter),film=join(dir,`ptk${chapter.nr}-${draft?'toores':'subtiitritega'}.mp4`),to=join(dir,'pildid');mkdirSync(to,{recursive:true})
  const at=every?Array.from({length:Math.floor(total/every)},(_,i)=>[i*every+.02,(i*every).toFixed(1)]):shots.map((q,i)=>[q.at+q.secs*(q.pic||.55),`${i+1}. ${q.label||q.name}`]),cols=every?8:6,cw=every?300:400,ch=Math.round(cw*9/16)
  at.forEach(([t,label],i)=>{const f=join(to,'l.txt');writeFileSync(f,label);ff(['-ss',t.toFixed(3),'-i',film,'-frames:v','1','-vf',`scale=${cw}:${ch},drawtext=fontfile=${font}:textfile=${f}:fontsize=${every?15:17}:fontcolor=0xffca28:borderw=2:bordercolor=black:x=6:y=5`,'-q:v','3',join(to,String(i).padStart(3,'0')+'.jpg')])})
  const file=join(dir,every?'iga.jpg':'kaadrid.jpg'),rows=Math.ceil(at.length/cols);ff(['-framerate','1','-start_number','0','-i',join(to,'%03d.jpg'),'-frames:v','1','-vf',`tile=${cols}x${rows}:padding=4:color=0x111111:nb_frames=${at.length}`,'-q:v','3',file])
  rmSync(to,{recursive:true,force:true});return file
}
