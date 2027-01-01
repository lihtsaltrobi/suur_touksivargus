// B1517: every Estonian sentence a character says, for the Chatterbox voices. Reads the string literals of public/**/*.js,
// keeps those that read as spoken Estonian in a speech context (lines.js, say/shout/reply/talk… code) and writes
// voice/lines.json: [{id,text,speaker,file}] and public/voice/ids.json, id = voiceId(text) as public/voice.js computes it. UI labels, signs, menus,
// key hints, foreign lines and lines with {placeholders} or ${…} are left out. node tools/voice-lines.mjs [--print]
// --add folk: everybody of `folk` below (B2308); --add clips: whatever has a clip on disk and no row.
// --add NAME (e.g. chats, standup; mission: the story's scenes and talk, B2013; broker, B2072) only adds the lines of speakers NAME:… that the lists lack and leaves the rest as it is (B1936).
import {readFileSync,writeFileSync,readdirSync,mkdirSync,existsSync} from 'node:fs'
import {join,relative,basename,dirname} from 'node:path'
import {fileURLToPath} from 'node:url'
import {voiceId,voiceText,spokenParts} from '../public/voice-rules.js'
import {talks} from '../public/chats-talk.js'
import {more as office} from '../public/office-talk-rules.js'
import {voiced as laulasmaa} from '../public/laulasmaa-rules.js'
import {voiced as standup} from '../public/standup-lines.js'
import {voiced as rap} from '../public/rap-lines.js'
import {voiced as piro} from '../public/piro-rules.js'
import {voiced as clubGirls} from '../public/club-girls-rules.js'
import {voiced as daam} from '../public/daam-rules.js'
import {voiced as vosu} from '../public/vosu-rules.js'
import {voiced as jasper} from '../public/jasper-rules.js'
import {voiced as inkasso} from '../public/inkasso-rules.js'
import {voiced as codriver} from '../public/codriver-lines.js'
import {voiced as zurr} from '../public/zurr-lines.js'
import {voiced as favours} from '../public/favours-rules.js'
import {voiced as anglers} from '../public/fish-rules.js'
import {voiced as leopold} from '../public/plugins/rahvamaja/talk.js'
import {voiced as story} from '../public/story-rules.js'
import {voiced as business} from '../public/business-lines.js'
import {voiced as shipyard} from '../public/yard-lines.js'
import {voiced as coffee} from '../public/cafe-lines.js'
import {voiced as tavern} from '../public/bar-lines.js'
import {voiced as workshop} from '../public/repair-lines.js'
import {voiced as salon} from '../public/plugins/salong/lines.js' // B2343
import {voiced as heliYard} from '../public/heli-yard-lines.js' // B2344
import {voiced as boatQuay} from '../public/boat-quay-lines.js' // B2345
import {voiced as tenants} from '../public/rent-lines.js' // B2089
import {lines as broker} from '../public/broker-rules.js'
import {lines as showing} from '../public/showing-rules.js'
import {roles} from '../public/staff-rules.js'
import {missions} from '../public/missions.js'
// B2308: those who had no voice yet; who says what in which voice stands beside the words.
import {voiced as museum} from '../public/vabaohu-talk.js'
import {voiced as farms} from '../public/vargamae-rules.js'
import {voiced as quarrels} from '../public/vargamae-talk.js'
import {voiced as casino} from '../public/plugins/kasiino/lines.js'
import {voiced as companions} from '../public/mission-people.js'
import {voiced as foes} from '../public/mission-foes.js'
import {voiced as gym} from '../public/plugins/gym/talk.js'
import {voiced as horse} from '../public/horse-thief-rules.js'
import {voiced as tournament} from '../public/turniir-rules.js'
import {voiced as bench} from '../public/kilekott-rules.js'
import {voiced as site} from '../public/project-lines.js'
import {voiced as nature} from '../public/nature-lines.js'
import {voiced as neighbour} from '../public/office-core-rules.js'
import {voiced as snow} from '../public/lumi-rules.js'
import {voiced as deals} from '../public/deal-rules.js' // B2317
import {voicedOf} from '../public/scene-rules.js'
import {voiced as prygi} from '../public/waste-story-voices.js' // B2352

import {voiced as homePoker} from '../public/home-poker/folk.js' // B2184
export const folk={salong:[salon,'plugins/salong/lines'],vurr:[heliYard,'heli-yard-lines'],varvas:[boatQuay,'boat-quay-lines'],kodupokker:[homePoker,'home-poker/folk'],vabaohu:[museum,'vabaohu-talk'],vargamae:[[...farms,...quarrels],'vargamae-talk'],kasiino:[casino,'plugins/kasiino/lines'],kaaslased:[companions,'mission-people'],
  valvurid:[foes,'mission-foes'],gym:[gym,'plugins/gym/talk'],hobuvaras:[horse,'horse-thief-rules'],turniir:[tournament,'turniir-rules'],kilekott:[bench,'kilekott-rules'],ehitus:[site,'project-lines'],
  loodus:[nature,'nature-lines'],naaber:[neighbour,'office-core-rules'],lumi:[snow,'lumi-rules'],tehing:[deals,'deal-rules']}
const root=join(dirname(fileURLToPath(import.meta.url)),'..')

// String literals with the line they start on; comments and ${…} templates skipped. Regex literals are not parsed:
// a quote inside one at worst costs the rest of that line.
export function literals(src){
  const out=[];let i=0,line=1
  while(i<src.length){
    const c=src[i]
    if(c==='\n'){line++;i++;continue}
    if(c==='/'&&src[i+1]==='/'){while(i<src.length&&src[i]!=='\n')i++;continue}
    if(c==='/'&&src[i+1]==='*'){const e=src.indexOf('*/',i+2);const end=e<0?src.length:e+2;for(let k=i;k<end;k++)if(src[k]==='\n')line++;i=end;continue}
    if(c==="'"||c==='"'||c==='`'){
      let j=i+1,s='',dyn=false,start=line
      while(j<src.length&&src[j]!==c){
        if(src[j]==='\n'){if(c!=='`')break;line++}
        if(src[j]==='\\'){const n=src[j+1];s+=n==='n'?'\n':n==='u'?String.fromCharCode(parseInt(src.slice(j+2,j+6),16)):n;j+=n==='u'?6:2;continue}
        if(c==='`'&&src[j]==='$'&&src[j+1]==='{')dyn=true
        s+=src[j++]
      }
      if(src[j]===c&&!dyn)out.push({text:s,line:start})
      i=j+1;continue
    }
    i++
  }
  return out
}

const et=/[õäöüšž]|(?<!\p{L})(ja|on|ei|see|ma|mina|sa|sina|ta|me|te|nad|mis|kas|et|ka|oli|olen|oled|mu|mul|sul|siin|seal|nüüd|aga|kui|veel|juba|mind|sind|teda|ära|tule|pole|kus|kes|miks|jah|tere|aitäh|palun|vabandust|hea|täna|homme|eile|tõuks\w*|ole|olge|pea|mine|jälle|nii|väga|kõik|midagi|keegi|tänan|appi|varas|seis|stopp|politsei|raha|anna|võta|hei|oi|noh|kuule|vaata|kurat|ise|minu|sinu|oma)(?!\p{L})/iu
const en=/(?<!\p{L})(the|is|you|are|and|of|to|it|what|this|that|my|your|please|thank|hello|where|how|do|not|have|me|can|see)(?!\p{L})/giu
const ui=/[·<>=_#\\|→←↑↓⏎\[\]{}@%;]|\([A-ZÕÄÖÜ0-9]{1,5}\)|https?:|\.(js|png|json|ogg|mp3|glb)\b|\n|^[A-ZÕÄÖÜŠŽ\d\s!?.,–-]+$/
// A string reads as a sentence: capital first, punctuation last, letters in between.
export function spoken(t){
  t=voiceText(t)
  if(t.length<2||t.length>220||ui.test(t)||/[\u0400-\u04ff]/.test(t))return false
  if(!/^[«„"'(–—-]?[A-ZÕÄÖÜŠŽ]/.test(t)||!/[.!?…][»"”')]?$/.test(t)||!/[a-zõäöüšž]/.test(t))return false
  const words=t.split(/\s+/).length
  if(words===1&&!/!$/.test(t))return false
  const english=(t.match(en)||[]).length,estonian=(t.match(new RegExp(et.source.replace('[õäöüšž]|',''),'giu'))||[]).length
  return et.test(t)&&english<2&&!(english&&!estonian)
}
// Code round a literal that makes it something said rather than shown.
const talkish=/\b\w*(say|said|shout|line|talk|repl|quote|speak|spoke|greet|answer|bark|yell|cry|cries|babble|mutter|voice|dialog|chat|banter|insult|taunt|joke|phrase|words|remark|curse|plead|beg|boast|cheer|hail|call|ask|tell|told|gossip|rant|moan|scold|threat|warn|thank|sorry|hello|bye|chant|sing|pitch|offer|deny|refuse|retort|comeback|tease|hustle|patter|spiel|speech|story|tale|rumou?r|hints?|tips?|confess|whisper|order|lie|excuse|says|lines|npc|slogan|quip|nice|reasons|boss|cop|guard|seller|vendor|bartender|driver|passenger|customer|keeper|captain|thief|gang)\w*\b/i
const notTalk=/\b(toast|notice|note|label|title|menu|button|hint|help|tooltip|placeholder|status|caption|heading|aria|errors?|warn\w*Text|confirm|alert|banner|legend|achievement|news|headline|sign|board|plate|ad|ads|poster|log|console|throw|Error|desc|description|info|tutorial|rules?Text)\b|\bhud\.|ui\.|textContent|innerHTML|\.title\b/i
const last=(re,s)=>{let i=-1;for(const m of s.matchAll(new RegExp(re.source,'gi')))i=m.index;return i}
const wholeFiles=new Set(['lines.js']) // all Estonian sentences here are speech
const foreign=/\b(ru|en|fi|de|lv|tourists?)\s*:/ // a block keyed by another language: tourists, left as they are

function scan(file){
  const src=readFileSync(file,'utf8'),rows=src.split('\n'),name=basename(file),out=[]
  // The innermost top-level declaration and the current language block, per line.
  const decl=[],lang=[];let d='',l=''
  rows.forEach((r,k)=>{
    const m=r.match(/^(?:export\s+)?(?:const|let|var|function\*?|async function|class)\s+([\w$]+)/);if(m){d=m[1];l=''}
    const g=r.match(/^\s{0,4}(et|ru|en|fi|de|lv)\s*:\s*[{[]/);if(g)l=g[1]
    decl[k]=d;lang[k]=l
  })
  for(const {text,line} of literals(src)){
    if(!spoken(text))continue
    const k=line-1,row=rows[k]||''
    if(lang[k]&&lang[k]!=='et')continue
    if(!wholeFiles.has(name)){
      const before=row.slice(0,Math.max(0,row.indexOf(text.slice(0,12)))),near=[rows[k-2],rows[k-1],before].join(' ')
      // A sprite bubble (sign(…, true)) over someone is speech; otherwise the nearest hint before the words wins.
      const bubble=/\bsign\([\w.]+,\s*$/.test(before)&&/,true\)/.test(row)
      if(!bubble&&(last(notTalk,before)>last(talkish,before)||(!talkish.test(near)&&!talkish.test(decl[k]))))continue
    }
    out.push({text:voiceText(text),speaker:name.replace(/\.js$/,'').replace(/-rules$/,'')+(decl[k]?':'+decl[k]:''),file:relative(root,file)+':'+line})
  }
  return out
}
function walk(dir,out=[]){
  for(const e of readdirSync(dir,{withFileTypes:true})){
    const f=join(dir,e.name)
    if(e.isDirectory()){if(!['vendor','voice','data','lib','missions'].includes(e.name))walk(f,out)}
    else if(e.name.endsWith('.js')&&!e.name.endsWith('.min.js'))out.push(f)
  }
  return out
}
// lines.js first: those are heard the most, so the generator voices them first.
export function collect(dir=join(root,'public'),played=Object.values(missions)){
  const seen=new Map()
  // The pavement pairs' talks first (chats-talk.js), each line with its speaker's voice, m or w.
  // The office pair's extra talks first (Andres #21197: the one office talk repeated too soon).
  for(const [k,t] of office.entries())for(const [g,text] of t){const id=voiceId(text);if(!seen.has(id))seen.set(id,{id,text:voiceText(text),speaker:'office:'+g,voice:g,file:'public/office-talk-rules.js:more'+k})}
  // B1588: the old gentleman on the Laulasmaa pine, a man's voice for every line.
  for(const text of laulasmaa){const id=voiceId(text);if(!seen.has(id))seen.set(id,{id,text:voiceText(text),speaker:'laulasmaa',voice:'m',file:'public/laulasmaa-rules.js'})}
  // B1598: Valge daam in the Haapsalu castle yard, a woman's voice for every line.
  for(const text of daam){const id=voiceId(text);if(!seen.has(id))seen.set(id,{id,text:voiceText(text),speaker:'daam',voice:'w',file:'public/daam-rules.js'})}
  // B1580: the students on Pirogovi plats, each line in its speaker's voice.
  for(const {voice,text} of piro){const id=voiceId(text);if(!seen.has(id))seen.set(id,{id,text:voiceText(text),speaker:'piro:'+voice,voice,file:'public/piro-rules.js'})}
  // B1908: the morning ring in front of the office, each line in its speaker's voice.
  for(const {voice,text} of standup){const id=voiceId(text);if(!seen.has(id))seen.set(id,{id,text:voiceText(text),speaker:'standup:'+voice,voice,file:'public/standup-lines.js'})}
  // B1654: long: the seconds of a rapper's bar, which a recording has to fit.
  for(const {voice,text,long} of rap){const id=voiceId(text);if(!seen.has(id))seen.set(id,{id,text:voiceText(text),speaker:'rap:'+voice,voice,file:'public/rap-lines.js',...long&&{long}})}
  // B1576: the girls in the clubs (a woman's voice) and the boyfriend who turns up (a man's).
  for(const {text,voice} of clubGirls){const id=voiceId(text);if(!seen.has(id))seen.set(id,{id,text:voiceText(text),speaker:'club-girls:'+voice,voice,file:'public/club-girls-rules.js'})}
  // B1595: the band Pudelipost at Võsu, each line in its speaker's voice (Liis a woman's, the men m and m2).
  for(const {voice,text} of vosu){const id=voiceId(text);if(!seen.has(id))seen.set(id,{id,text:voiceText(text),speaker:'vosu:'+voice,voice,file:'public/vosu-rules.js'})}
  // B1571: Jasper at his workshop on Laki, a man's voice for every line.
  for(const text of jasper){const id=voiceId(text);if(!seen.has(id))seen.set(id,{id,text:voiceText(text),speaker:'jasper',voice:'m',file:'public/jasper-rules.js'})}
  // B1596: Inkasso-Ilmar of Võlakotkas OÜ, a man's voice for every line.
  for(const text of inkasso){const id=voiceId(text);if(!seen.has(id))seen.set(id,{id,text:voiceText(text),speaker:'inkasso',voice:'m',file:'public/inkasso-rules.js'})}
  // B1953: Kaardi-Heldur in the passenger seat, an older man's voice; mood 0 calm to 2 shouting, 3 sulking, for the reader.
  for(const {text,mood} of codriver){const id=voiceId(text);if(!seen.has(id))seen.set(id,{id,text:voiceText(text),speaker:'codriver',voice:'m2',mood,file:'public/codriver-lines.js'})}
  // B1781: the story of the blurry photo.
  for(const {who,voice,text} of zurr){const id=voiceId(text);if(!seen.has(id))seen.set(id,{id,text:voiceText(text),speaker:'zurr:'+who,voice,file:'public/zurr-lines.js'})}
  // B1795, B2258: those who ask for help in the towns, each line in its speaker's voice.
  for(const {who,voice,text} of favours){const id=voiceId(text);if(!seen.has(id))seen.set(id,{id,text:voiceText(text),speaker:'favours:'+who,voice,file:'public/helper-folk.js'})}
  // B1943: the old anglers at the three waters, an older man's voice.
  for(const text of anglers()){const id=voiceId(text);if(!seen.has(id))seen.set(id,{id,text:voiceText(text),speaker:'angler',voice:'m2',file:'public/fish-rules.js'})}
  // B1928: Litri-Leopold, the host of the sing-along evening, a man's lively voice.
  for(const text of leopold){const id=voiceId(text);if(!seen.has(id))seen.set(id,{id,text:voiceText(text),speaker:'leopold',voice:'m',file:'public/plugins/rahvamaja/talk.js'})}
  // B2087: those who work in a player's business and those who turn up there, each line in its speaker's voice.
  for(const [file,lines] of [['public/business-lines.js',business()],['public/yard-lines.js',shipyard()],['public/cafe-lines.js',coffee()],['public/bar-lines.js',tavern()],['public/repair-lines.js',workshop()],['public/rent-lines.js',tenants()]])for(const {voice,text} of lines){const id=voiceId(text);if(!seen.has(id))seen.set(id,{id,text:voiceText(text),speaker:'business:'+voice,voice,file})} // B2091: and in the submarine yard
  // B2072: Maakler Mõnus, a man's voice in the office and on the viewings, and the woman at the reception.
  const desk=roles.frontdesk
  for(const [voice,file,list] of [['m','broker',broker()],['m','showing',showing()],['w','staff',[...desk.lines,desk.hello,...desk.topics.map(q=>q.a)]]])
    for(const text of list){const id=voiceId(text);if(!seen.has(id))seen.set(id,{id,text:voiceText(text),speaker:'broker:'+voice,voice,file:'public/'+file+'-rules.js'})}
  // B2308: a text with quotes in it is heard by its quotes (voice-rules.js), so each is a line of its own.
  for(const [name,[lines,file]] of Object.entries(folk))for(const {who,voice,text} of lines)for(const part of spokenParts(text)){const id=voiceId(part);if(!seen.has(id))seen.set(id,{id,text:part,speaker:name+':'+who,voice,file:'public/'+file+'.js'})}
  // B1585: the story's cutscenes (story-rules.js), each line in its speaker's voice.
  for(const {who,voice,text} of story){const id=voiceId(text);if(!seen.has(id))seen.set(id,{id,text:voiceText(text),speaker:'story:'+who,voice,file:'public/story-rules.js'})}
  // B2352: the first part of the waste firm's story, before the other missions: its worker is there as a man and as a woman. tight: pauses are cut short.
  if(played.length)for(const {id,who,voice,text,file} of prygi(missions))if(!seen.has(id))seen.set(id,{id,text,speaker:'prygi:'+who,voice,file,tight:true})
  // B2013: the scenes and the talk of the main story's missions, each line in its speaker's voice.
  for(const {who,voice,text,file} of voicedOf(played)){const id=voiceId(text);if(!seen.has(id))seen.set(id,{id,text:voiceText(text),speaker:'mission:'+who,voice,file})}
  for(const [k,t] of talks.entries())for(const [g,text] of t.lines){const id=voiceId(text);if(!seen.has(id))seen.set(id,{id,text:voiceText(text),speaker:'chats:'+g,voice:g,file:'public/chats-talk.js:'+t.about})}
  const files=walk(dir).sort((a,b)=>(basename(b)==='lines.js')-(basename(a)==='lines.js')||a.localeCompare(b))
  for(const f of files)for(const r of scan(f)){const id=voiceId(r.text);if(!seen.has(id))seen.set(id,{id,...r})}
  return [...seen.values()]
}

if(process.argv[1]===fileURLToPath(import.meta.url)){
  let all=collect()
  const only=process.argv.includes('--add')&&process.argv[process.argv.indexOf('--add')+1]
  if(only){
    const old=JSON.parse(readFileSync(join(root,'voice','lines.json'),'utf8')),have=new Set(old.map(r=>r.id))
    const known=r=>only==='folk'?r.voice&&Object.hasOwn(folk,r.speaker.split(':')[0]):only==='clips'?existsSync(join(root,'public','voice',r.id+'.ogg')):r.speaker.startsWith(only+':')&&(['mission','prygi','broker','business','favours'].includes(only)||['-talk.js:','-lines.js'].some(end=>r.file.startsWith('public/'+only+end)))
    const add=all.filter(r=>known(r)&&!have.has(r.id))
    console.log(add.length+' new lines, '+add.reduce((n,r)=>n+r.text.length,0)+' letters');all=[...old,...add]
  }
  else{
    // B1834: the news talks have rows of their own (tools/news-talk.mjs voice), named by voice and words: they stay.
    const have=new Set(all.map(r=>r.id))
    try{all=[...all,...JSON.parse(readFileSync(join(root,'voice','lines.json'),'utf8')).filter(r=>r.file.startsWith('public/news-talk/')&&!have.has(r.id))]}catch{}
  }
  if(process.argv.includes('--print'))for(const r of all)console.log(r.speaker.padEnd(28),r.text)
  mkdirSync(join(root,'voice'),{recursive:true})
  writeFileSync(join(root,'voice','lines.json'),'[\n'+all.map(r=>JSON.stringify(r)).join(',\n')+'\n]\n')
  // The game asks only for these (public/voice.js): a line not in the list is never fetched.
  mkdirSync(join(root,'public','voice'),{recursive:true})
  writeFileSync(join(root,'public','voice','ids.json'),JSON.stringify(all.map(r=>r.id))+'\n')
  console.log(all.length+' lines → voice/lines.json, public/voice/ids.json')
}
