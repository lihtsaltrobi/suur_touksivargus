// B2109: the story of a player's own waste firm (docs/waste-story.md), pure: what was decided, who remembers it, what it did to
// the firm and which way it went. The server keeps it (server/waste-story.mjs), the five missions (missions/raskekast.js …) ask it
// what may be said and offered, the page (waste-story.js) shows how people feel. Nobody is ever shown a number.
// chose: {id of a decision: what was decided}, one for the whole story, so that a later mission knows the earlier ones.
import {offers,payOf,roundWith,roundOf,dayNumber,R} from './waste-firm-rules.js'
import {known} from './business-parts.js'
import {DAY} from './business-rates.js'
import * as Family from './waste-family-rules.js' // B2110
import * as Clean from './waste-clean-rules.js' // B2111

export const order=['raskekast','kotlet','juubel','kviitung','talgud']
export const START={deals:6,fame:60,days:5} // contracts, a good name, days with work done
export const REST=15*60e3 // from one mission to the next call
export const FAR=5,TURN=2 // so far to one side the other hand is not held out any more; from here on somebody asks one to turn back

// who: what they say of it later. lean: towards the family (+) or away from it. me: the piece of the worker's sentence.
export const decisions={
  kapp:{
    kennole:{lean:2,me:'andsid kapi tagasi',who:{kenno:'Sa andsid kapi tagasi ega küsinud midagi.',vanahaerra:'Kapp tuli koju. Ma märkasin.'}},
    peida:{lean:0,me:'peitsid kapi papi alla',who:{kenno:'Sa ütlesid, et kappi ei olnud. Ma otsisin kaks päeva.',virve:'Sa peitsid kapi. Vähemalt keegi oskab midagi hoida.'}},
    politsei:{lean:-2,me:'helistasid kapi pärast Sääsele',who:{saask:'Sina helistasid ise. Seda juhtub harva.',kenno:'Kapp läks politseisse. Ma ei nimeta nimesid. Sinu oma.'}}
  },
  raamat:{
    loe:{lean:0,who:{virve:'Sa lugesid mu raamatut. Sinu nägu on nüüd teine.'}},
    jata:{lean:0,who:{virve:'Raamat oli sinu käes ja sa ei avanud seda.'}}
  },
  peatus:{
    tee:{lean:2,me:'tegid seitsmenda peatuse',who:{vanahaerra:'Seitse peatust. Täpselt nii palju, kui ma palusin.',saask:'Seitse peatust. Ma lugesin kaasa.'}},
    mooda:{lean:-1,me:'sõitsid seitsmendast peatusest mööda',who:{vanahaerra:'Kuus peatust. Kotlet läks külmaks.',saask:'Kuus peatust. Ilus arv.'}},
    vaata:{lean:0,me:'vaatasid kasti sisse',who:{vanahaerra:'Sa tegid kasti lahti. Uudishimu on kallis vürts.',kenno:'Sa nägid prille. Palun ära räägi emale.'}}
  },
  toost:{
    nali:{lean:1,me:'päästsid Kenno naljaga',who:{kenno:'Sa päästsid mu minu enda toostist.',leida:'Sa naersid liiga valjult. Aga aitäh.'}},
    vaiki:{lean:0,me:'vaikisid juubelil',who:{leida:'Sa vaikisid. See oli ka vastus.'}},
    leida:{lean:-1,me:'lasid Leidal kõigest aru saada',who:{leida:'Sina ei seganud vahele. Ma olen oma pojaga nüüd rääkinud.',kenno:'Ema teab. Ta teeb nüüd kartulisalatit vaikides.'}}
  },
  // The way back, offered only to who has gone some way: a page for Sääsk, a favour for Vanahärra.
  leht:{
    anna:{lean:-3,who:{saask:'Sa tõid lehe ise kohale. See maksis sulle.',vanahaerra:'Üks leht on puudu. Üks leping ka.'}},
    ei:{lean:1,who:{saask:'Sa ei andnud lehte. Kohvi ma sulle ikka pakun.'}}
  },
  teene:{
    tee:{lean:3,who:{vanahaerra:'Sa laenasid auto ega küsinud, milleks.',saask:'Su auto käis öösel sõitmas. Ilma sinuta.'}},
    ei:{lean:-1,who:{vanahaerra:'Palusin autot. Sain viisaka vastuse.'}}
  },
  virve:{
    laev:{lean:0,me:'viisid Virve laevale',who:{virve:'Kviitung oksendas laeval. Muidu läks kõik hästi.',kenno:'Tädi Virve saatis kaardi. Ilma aadressita.'}},
    vana:{lean:2,me:'viisid Virve Vanahärra juurde',who:{vanahaerra:'Sa tõid Virve lõunale. Ta sõi vaikides.',virve:'Sa viisid mu tagasi. Ma arvestasin sellega.'}},
    saask:{lean:-2,me:'viisid Virve Sääse juurde',who:{saask:'Virve räägib ja mina ei jõua kirjutada.',virve:'Sääse kohv on halb. Aga ta kuulab.',vanahaerra:'Virve ei tulnud lõunale.'}},
    jaab:{lean:0,me:'võtsid Virve endale tööle',who:{virve:'Sa andsid mulle laua ja lambi. Kviitungile teki.',vanahaerra:'Minu raamatupidaja istub nüüd sinu kontoris.'}}
  },
  koht:{
    mooda:{lean:1,who:{vanahaerra:'Rahvas kaevas terve päeva. Vales kohas.'}},
    leiavad:{lean:-1,who:{saask:'Rahvas leidis koha ise. Sina ainult ei seganud.'}}
  },
  kasi:{
    labidas:{lean:0,end:'pere',who:{vanahaerra:'Sa võtsid labida.',saask:'Tass jahtus ära.'}},
    tass:{lean:0,end:'aus',who:{saask:'Sa jõid mu kohvi lõpuni. Keegi ei ole seda varem teinud.',vanahaerra:'Labidas jäi maha.'}}
  }
}
// B2110, B2111: and what is decided on the two roads after the clearing.
const all={...decisions,...Family.decisions,...Clean.decisions}
const pick=(chose,k)=>{const v=chose?.[k];return Object.hasOwn(all,k)&&typeof v==='string'&&Object.hasOwn(all[k],v)?all[k][v]:null}
// Only what the story knows, whatever else stands there.
export const clean=chose=>Object.fromEntries(Object.keys(all).filter(k=>pick(chose,k)).map(k=>[k,chose[k]]))
export const lean=chose=>Object.keys(all).reduce((n,k)=>n+(pick(chose,k)?.lean||0),0)
export const side=chose=>{const n=lean(chose);return n>=TURN?'pere':n<=-TURN?'aus':''}
export const offered=(chose,hand)=>hand==='labidas'?lean(chose)>-FAR:lean(chose)<FAR
export const endOf=chose=>pick(chose,'kasi')?.end||''
// What this person remembers, the last four, the oldest first.
export const memory=(chose,who)=>Object.keys(all).map(k=>pick(chose,k)?.who[who]).filter(Boolean).slice(-4)

// ---- The seven. The missions give them faces and places; here is how each speaks of the player now.
export const names={vanahaerra:'Vanahärra Leopold',kenno:'Kenno',leida:'Leida',virve:'Virve',saask:'Uurija Sääsk',kolk:'Ülo Kolk',asta:'Proua Asta',kaja:'Ajakirjanik Kaja',mari:'Mari'}
export function mood(chose){
  const s=side(chose)
  return [
    {pere:'Kolk ei tule enam su aia äärde. Ta teretab üle tee.',aus:'Kolk tuleb aia äärde ja toob saia kaasa. Ta tahab kõike kuulda.','':'Kolk seisab aia ääres ja ootab, millal sa ära väsid.'}[s],
    {pere:'Sääsk joob oma kohvi üksi ja vaatab su autosid.',aus:'Sääsk toob kaasa teise tassi. See on sinu oma.','':'Sääsk ütleb tere ja kirjutab midagi üles.'}[s],
    {pere:'Söökla kokk ei küsi sinult enam raha.',aus:'Söökla kokk küsib raha ette.','':'Söökla kokk annab kviitungi, kui sa seda küsid.'}[s]
  ]
}

// ---- When it begins, and what comes next. state: {done: [ids], chose, next, call: {id, at, heard} | null, worker, end}
export const fresh=now=>({done:[],chose:{},next:now,call:null,worker:null,end:''})
export const ripe=(b,days)=>!!b&&!b.rest&&b.deals.length>=START.deals&&b.fame>=START.fame&&days>=START.days
// After the spade the family's own chapter goes on (B2110; pere: its state), after the cup the city's (B2111; aus), and both come to one last evening.
export const roadOf=end=>end==='pere'?[...Family.order,Clean.LAST]:end==='aus'?[...Clean.order,Clean.LAST]:[]
export const nextOf=s=>[...order,...roadOf(s.end)].find(id=>!s.done.includes(id))||''
export const lastOf=s=>s.done.includes(Clean.LAST)?s.chose.ots||'':''
export const openOf=s=>s.call?.id||''
// One mission is won: the state after it, or the same one when it was counted already.
export function won(s,id,chose,now){
  if(s.done.includes(id)||nextOf(s)!==id)return s
  const chosen=clean({...s.chose,...clean(chose)})
  const t={...s,done:[...s.done,id],chose:chosen,next:now+REST,call:null,end:s.end||(id===order.at(-1)?endOf(chosen)||'aus':'')}
  return nextOf(t)===Clean.LAST?{...t,next:now+Clean.C.rest}:t
}
// What was decided in this mission and not before.
export const news=(s,chose)=>{const all=clean(chose);return Object.keys(all).filter(k=>s.chose[k]===undefined).map(k=>k+':'+all[k])}

// ---- What it does to the firm. b: its state (waste-firm-rules.js), changed in place. Out: words for the owner. The firm never goes: a last
// contract and a last lorry stay, then only the name suffers.
const money=(d)=>payOf(d.p,d.price)
function lose(b,now,only=false){
  const n=dayNumber(b.day),free=b.deals.filter(d=>!roundWith(b,d.p)),theirs=free.filter(d=>d.pere),d=(theirs.length||only?theirs:free).sort((x,y)=>money(y)-money(x))[0]
  if(only&&!d)return ''
  if(!d||b.deals.length<2){known(b,-8);return 'Lepingud jäid alles, aga linn räägib.'}
  b.deals.splice(b.deals.indexOf(d),1);b.after[d.p]=n+R.again;return 'Kaotasid ühe lepingu.'
}
const effects={
  'kapp:politsei'(b){known(b,2);return ''},
  // Three big customers whom Vanahärra has spoken to, as many as there is room for.
  'peatus:tee'(b){
    const n=dayNumber(b.day),l=offers(b,n).sort((p,q)=>payOf(q,'tava')-payOf(p,'tava')).slice(0,Math.min(3,R.deals-b.deals.length))
    for(const p of l)b.deals.push({p,price:'tava',due:n+1,late:0,done:0,m:0,quiet:n+9,pere:1})
    return l.length?(l.length===1?'Said ühe uue lepingu.':'Said '+l.length+' uut lepingut.')+' Keegi oli nendega juba rääkinud.':''
  },
  'leht:anna':(b,now)=>lose(b,now),
  'teene:tee'(b,now){
    const l=b.lorries.length>1&&b.lorries.find(l=>!(l.down>now)&&!roundOf(b,l.i));if(!l){known(b,-6);return 'Auto tuli hommikuks tagasi. Naabrid nägid.'}
    l.down=now+DAY;return 'Üks auto on ööpäeva Vanahärra käes.'
  },
  'virve:vana'(b){known(b,-4);return ''},
  'virve:saask':(b,now)=>lose(b,now,true),
  'virve:jaab'(b){known(b,6);return 'Virve teeb su paberid korda. Hea nimi kasvab.'}
}
export const loses=lose
export const touch=(b,list,now,note=()=>{})=>list.map(k=>(effects[k]||Family.effects[k]||Clean.effects[k])?.(b,now,note)||'').filter(Boolean)

// ---- The worker's sentence: put together from what was done. Two halves, each short enough to be said at once.
const halves=[['kapp','peatus'],['toost','virve']]
const say=(a,b)=>'Sa '+a+' ja '+b+'.'
// Every one that can come up, for the talk of the last mission: {text, when}.
export const spoken=()=>halves.flatMap(([a,b])=>Object.entries(decisions[a]).flatMap(([i,p])=>Object.entries(decisions[b]).map(([k,q])=>({text:say(p.me,q.me),when:c=>c[a]===i&&c[b]===k}))))
export const last={pere:'Nüüd on sul labidas käes. Ma toon teise.',aus:'Nüüd on sul tass käes. Pese see pärast ära.'}
export const sentence=(chose,end=endOf(chose))=>[...spoken().filter(l=>l.when(chose||{})).map(l=>l.text),last[end]].filter(Boolean).join(' ')
// What follows: the family rings itself (B2110), and so does the city (B2111).
export const after={pere:'Nüüd oled perekonnas. Vanahärra helistab ise, kui kotlet on valmis.',aus:'Nüüd on kõik puhas, ka paberid. Linn otsib uut vedajat ja helistab ise.'}
