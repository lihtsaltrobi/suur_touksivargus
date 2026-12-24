import {midi} from '../../tunes.js'
// B1928: the songs of the sing-along show, with their words by the syllable. Four are folk songs whose words and tune
// are both traditional (no known author; the variant is named in `source`); the notes were checked against the printed
// notation in the kannel tutor "Kannel algajale" (pross.ee, 2025), which gives them as folk tunes. The fifth is our own.
// The harmony, the background parts and the order of the verses are made for this game. No recordings.
//
// A line: w the words, syllables parted by - and words by a space (= the same with a hyphen that is written, _ joins two syllables sung on one tap); t the tune, one
// "note:beats" for each syllable, ~ ties notes of one syllable, "-:beats" is a rest and "x:beats" a clap; c a chord for
// every `per` beats. lead: one singer on the stage has this part alone, and the hall does `back` (clap or hum).
const kaer=(a,b)=>[
  {w:'Kae-ra=Jaan, oi, Kae-ra=Jaan,',t:'b4:.5 b4:.5 g4:.5 g4:.25~a4:.25 b4:.5 b4:.5 g4:1',c:'G G'},{w:'kar-ga väl-ja kae-ma!',t:'b4:.5 b4:.5 a4:.5 a4:.5 g4:1 g4:1',c:'D G'},
  {w:'Kae-ra=Jaan, oi, Kae-ra=Jaan,',t:'b4:.5 b4:.5 g4:.5 g4:.25~a4:.25 b4:.5 b4:.5 g4:1',c:'G G'},{w:'kar-ga väl-ja kae-ma!',t:'b4:.5 b4:.5 a4:.5 a4:.5 g4:1 g4:1',c:'D G'},
  {w:a,t:'a4:.5 a4:.5 a4:.5 g4:.5 f#4:.5 f#4:.5 f#4:.5 f#4:.5',c:'D D'},{w:b,t:'e4:.5 e4:.5 f#4:.5 e4:.5 d4:.5 d4:.5 d4:.5 d4:.5',c:'A D'},
  {w:a,t:'a4:.5 a4:.5 a4:.5 g4:.5 f#4:.5 f#4:.5 f#4:.5 f#4:.5',c:'D D'},{w:b,t:'e4:.5 e4:.5 f#4:.5 e4:.5 d4:.5 d4:.5 d4:.5 d4:.5',c:'A D'},
]
// The tune of the Kuusalu song, its sixteenths written as halves of a beat.
const eleven='e4:.5 e4:.5 g4:.5 g4:.5 b4:1 b4:.5 a4:.5 b4:1 g4:1 g4:1 f#4:1',ten='e4:.5~e4:.5 g4:.5 g4:.5 b4:1 b4:.5 a4:.5 b4:1 g4:1 g4:1 f#4:1',nine='e4:.5~e4:.5 g4:.5 g4:.5 b4:1 b4:.5~a4:.5 b4:1 g4:1 g4:1 f#4:1'
const eight='d4:1 f#4:1 a4:1 g4:.5~f#4:.5 e4:1 e4:.5~d4:.5 e4:1 e4:1',neither='d4:1 f#4:1 a4:1 g4:.5 f#4:.5 e4:1 e4:.5~d4:.5 e4:2'
const pair=(a,t,b,u)=>[{w:a,t,c:'E E E E'},{w:b,t:u,c:'D D E E'}]
const fly={
  one:[{w:'Te-re, te-re, töl-bi-ke!',t:'a4:.5 g4:.5 f#4:.5 d4:1.5 b4:.5 a4:.5 g4:2',c:'D G'},{w:'Kus sa lä-hed, lü-hi-ke?',t:'a4:.5 g4:.5 f#4:.5 e4:1.5 f#4:.5 e4:.5 d4:2',c:'A D'},
    {w:'Ma läe par-mu ma-tu-se-le.',t:'a4:.5 g4:.5 f#4:1 d4:1 b4:.5 a4:.5 g4:1 g4:1',c:'D G'},{w:'Kes sel_le par-mu ä-ra tap-pis?',t:'a4:.5 g4:.5 f#4:1 e4:1 f#4:.5 d4:.5 d4:1 d4:1',c:'A D'}],
  two:[{w:'Si-ga si-pu-tas sõ-ra-ga,',t:'a4:.5 g4:.5 f#4:.5 d4:.5 d4:1 b4:.5 a4:.5 g4:2',c:'D G'},{w:'lam-mas lai-a än-na-ga,',t:'a4:.5 g4:.5 f#4:.5 e4:1.5 f#4:.5 e4:.5 d4:2',c:'A D'},
    {w:'o-bu umb-se rau-a-ga,',t:'a4:.5 g4:.5 f#4:1 d4:1 b4:.5 a4:.5 g4:2',c:'D G'},{w:'le-hem le-he=a-ga-ga.',t:'a4:.5 g4:.5 f#4:1 e4:1 f#4:.5 d4:.5 d4:2',c:'A D'}],
}
const lull=(w,t='g4:1 e4:2 a4:1 g4:2 f#4:1 e4:2 e4:1 e4:2')=>({w,t,c:'E A D E'})
const eights={a:'g4:.5 g4:.5 e4:.5 g4:.5 c5:.5 b4:.5 a4:.5 g4:.5',b:'f4:.5 f4:.5 a4:.5 a4:.5 g4:1 e4:1',c:'g4:.5 g4:.5 e4:.5 g4:.5 c5:.5 c5:.5 d5:.5 c5:.5',d:'b4:.5 b4:.5 a4:.5 b4:.5 d5:1 c5:1',e:'b4:.5 b4:.5 a4:.5 b4:.5 d5:.5 b4:.5 c5:1'}
const refrain=[
  {w:'Tõuks, tõuks, tu-le ko-ju!',t:'c5:1 c5:1 a4:.5 a4:.5 f4:.5 f4:.5',c:'C F'},{w:'',t:'x:1 x:1 x:1 -:1',c:'F F'},
  {w:'A-ku on sul tü-hi!',t:'b4:.5 b4:.5 g4:.5 g4:.5 e5:1 d5:1',c:'G G'},{w:'',t:'x:1 x:1 x:1 -:1',c:'G G'},
  {w:'Kell on pal-ju, öö on pi-me,',t:'e5:.5 e5:.5 d5:.5 c5:.5 a4:.5 a4:.5 b4:.5 c5:.5',c:'C F'},{w:'kes sul lenk-su pü-hib?',t:'d5:.5 d5:.5 b4:.5 b4:.5 c5:2 c5:2',c:'G C C'},
]
const scooter=(w,last)=>[{w:w[0],t:eights.a,c:'C C'},{w:w[1],t:eights.b,c:'F C'},{w:w[2],t:eights.c,c:'C F'},{w:w[3],t:eights[last],c:'G C'}]
const sheets=[
  {id:'kaerajaan',title:'Kaera-Jaan',mood:'kiire tants',source:'Eesti rahvalaul: sõnad ja viis rahvasuust',back:'clap',meter:4,per:2,parts:[
    {bpm:84,lines:kaer('Kas on kes-vad kee-ru-li-sed,','kae-rad kat-se-kan-di-li-sed?')},
    {bpm:96,lead:true,lines:kaer('Kas on ki-kas kae-ras käi-nud,','ka-na-ka-ri kes-va läi-nud?')},
    {bpm:108,lines:kaer('Va-res võ-tab vil-ja-te-ra,','kaa-ren kat-kub kae-ra-te-ra!')}]},
  {id:'ildaja',title:'Tule minu ildaja istumaie',mood:'küsimine ja vastus',source:'Kuusalu rahvalaul: sõnad ja viis rahvasuust',back:'clap',meter:4,per:2,parts:[
    {bpm:112,lines:[...pair('Tu-le mi-nu il-da-ja is-tu-mai-e,',eleven,'vi-de-vi-kku vie-tä-mäi-e!',eight),...pair('Ei mi-na to-hi tei-le tul-la,',nine,'tei-e koe-ra hau-gub min-da.',eight)]},
    {bpm:112,lead:true,lines:[...pair('Oh si-na hul-lu ja nuo-ri nei-du,',ten,'ei koe-ra si-nu-da hau-gu.',neither),...pair('Koer a-ga hau-gub hul-ku-jai-da,',nine,'ü-le õu-e kon-di-jai-da.',eight)]},
    {bpm:116,lines:[...pair('Tu-le mi-nu il-da-ja is-tu-mai-e,',eleven,'vi-de-vi-kku vie-tä-mäi-e!',eight),...pair('Ei mi-na to-hi tei-le tul-la,',nine,'tei-e lam-mas mää-gib min-da.',eight)]}]},
  {id:'parmumatus',title:'Parmu matus',mood:'pidulik valss kärbsesugulasele',source:'Pöide rahvalaul: sõnad ja viis rahvasuust',back:'clap',meter:3,per:3,pickup:1,parts:[
    {bpm:104,lines:fly.one},{bpm:104,lead:true,lines:fly.two},{bpm:116,lines:[...fly.one,...fly.two]}]},
  {id:'uni',title:'Uni, tule silma peale',mood:'unelaul, pikad noodid',source:'Kihnu rahvalaul: sõnad ja viis rahvasuust',back:'hum',meter:3,per:3,parts:[
    {bpm:96,lines:[lull('Äi-u, äi-u, kõs-si, kõs-si,'),lull('äi-u, kal-lis lap-su-ke-ne!')]},
    {bpm:96,lead:true,lines:[lull('Ma-ga suu-rõks mar-ja=aa-ni,'),lull('kas-va suu-rõks kar-ja=aa-ni!')]},
    {bpm:96,lines:[lull('Äi-u, äi-u, kõs-si, kõs-si,'),lull('äi-u, kal-lis lap-su-ke-ne!','g4:1 e4:2 a4:1 g4:2 f#4:1 e4:2 e4:1 e4:2')]}]},
  {id:'touksituli',title:'Tõuks, tule koju!',mood:'päris oma nutulaul',source:'Selle mängu oma laul: sõnad ja viis meie tehtud',back:'clap',meter:4,per:2,parts:[
    {bpm:104,lines:[...scooter(['Pa-nin tõuk-si puu na-ja-le,','läk-sin kor-raks poo-di.','Tu-lin ta-ga-si, oh hä-da,','puu o-li, tõuk-si pol-nud!'],'e'),...refrain]},
    {bpm:106,lead:true,lines:scooter(['Kü-si-sin ma ka-ja-ka käest,','ka-ja-kas vaid nae-ris.','Leid-sin kiiv-ri kap-sa-maalt ja','kel-la ke-set nae-rist.'],'d')},
    {bpm:106,lines:refrain},
    {bpm:110,lines:[...scooter(['Hom-me lä-hen ja-la töö-le,','jalg on kin-del sõ-ber.','Jal-ga kee-gi ei vii ä-ra,','kui-gi king on kõ-ber.'],'d'),...refrain]}]},
]
const chords={G:[43,59,62,67],D:[38,57,62,66],A:[45,57,61,64],E:[40,59,64,67],C:[36,55,60,64],F:[41,57,60,65]}
export const long=.9 // seconds from which a syllable is held
// Everything in seconds from the first count: lines [{text,from,to,lead,items}], items [{at,len,kind:'sing'|'clap',text,
// glue (the word goes on), notes:[{n,at,len}], line, lead}], chords [{at,len,root,tones}], beats [{at,strong,lead}].
function build(s){
  const out={id:s.id,title:s.title,mood:s.mood,source:s.source,back:s.back,meter:s.meter,lines:[],items:[],chords:[],beats:[],count:0}
  let t=0
  const pickup=s.pickup||0,first=60/s.parts[0].bpm
  for(let i=0;i<s.meter;i++)out.beats.push({at:t+i*first,strong:!i,count:s.meter-i})
  t+=s.meter*first;out.count=t
  for(const p of s.parts){
    const beat=60/p.bpm;let nth=0
    for(const l of p.lines){
      const syl=l.w.split(' ').filter(Boolean).flatMap(w=>w.replace(/=/g,'\u2010-').split('-').map((x,i,a)=>({text:x.replace('_','').replace('\u2010','-'),glue:i<a.length-1}))),line={text:l.w.replace(/[-_]/g,'').replace(/=/g,'-'),lead:!!p.lead,from:t,to:0,items:[]}
      const from=t;let k=0
      for(const token of l.t.split(' ')){
        const notes=[];const at=t;let rest=false,clap=false
        for(const one of token.split('~')){
          const [n,b]=one.split(':'),len=+b*beat
          if(n==='-')rest=true;else if(n==='x')clap=true;else notes.push({n:midi(n),at:t,len})
          t+=len
        }
        if(rest)continue
        const item={at,len:t-at,kind:clap?'clap':'sing',text:clap?'':syl[k].text,glue:!clap&&syl[k].glue,notes,line:out.lines.length,lead:!!p.lead}
        if(!clap)k++
        line.items.push(out.items.length);out.items.push(item)
      }
      if(k!==syl.length)throw Error(s.id+': '+syl.length+' syllables on '+k+' notes: '+l.w)
      const own=l.c.split(' ')
      own.forEach((c,i)=>{const [root,...tones]=chords[c];out.chords.push({at:from+(i*s.per+pickup)*beat,len:s.per*beat,root,tones,beat})})
      if(Math.abs(own.length*s.per*beat-(t-from))>1e-6)throw Error(s.id+': chords and tune differ: '+l.w)
      for(let i=0;i<Math.round((t-from)/beat);i++,nth++)out.beats.push({at:from+i*beat,strong:nth%s.meter===pickup,off:s.meter===4?nth%2===1:nth%3===pickup,beat,lead:!!p.lead})
      line.to=t;out.lines.push(line)
    }
  }
  out.seconds=t
  return out
}
export const songs=sheets.map(build)
export const songOf=id=>songs.find(s=>s.id===id)
// What one singer taps: lane 0 a syllable (held when it is long), lane 1 a clap. Whoever does not lead claps or hums under
// the leader's part.
export function chartOf(song,leading=false){
  const out=[]
  for(const [i,q] of song.items.entries())if(!q.lead||leading)out.push({at:q.at,lane:q.kind==='clap'?1:0,item:i,...q.kind==='sing'&&q.len>=long&&{hold:q.len*.9}})
  if(!leading)for(const b of song.beats)if(b.lead&&b.off)out.push(song.back==='hum'?{at:b.at,lane:0,hum:true,hold:b.beat*2.2}:{at:b.at,lane:1})
  return out.sort((a,b)=>a.at-b.at)
}
