// B2184: who fills the empty chairs of a poker evening at home: five made-up neighbours, how each plays, and what they say now and then. Pure, for the
// rules (rules.js), the page (play.js), the voices (tools/voice-lines.mjs) and the tests.
import {botMove,equity,legal,hole,board,BB} from '../plugins/kasiino/pokker/rules.js'

// loose: how often one pays to see on although it is not worth it; meek: how often one only pays where one would raise; bluff: raises with nothing.
export const folk=[
  {id:'leida',name:'Memm Leida',say:'ettevaatlik',voice:'ow',loose:.05,meek:.6,bluff:.01},
  {id:'arvo',name:'Taksojuht Arvo',say:'vaatab kõik ära',voice:'m',loose:.6,meek:.3,bluff:.04},
  {id:'helve',name:'Raamatupidaja Helve',say:'arvutab',voice:'w2',loose:.02,meek:.05,bluff:.03},
  {id:'uno',name:'Kalamees Uno',say:'bluffib',voice:'m2',loose:.2,meek:.1,bluff:.24},
  {id:'triin',name:'Treener Triin',say:'surub peale',voice:'w',loose:.25,meek:0,bluff:.12}
]
export const lines={
  leida:{start:['Ma tulin ainult kohvi jooma. Jagage kaardid ära.','Prillid on ees. Nüüd näen teie nägusid ka.'],raise:['Tõstan natuke. Pension tuli eile.'],fold:['Sellise käega ei saaks isegi kududa.','Loobun. Noortel olgu ka rõõmu.'],
    all:['Kõik sisse. Olen hullemaid talvi näinud.'],win:['Oi, kas mina võitsin? Kogemata jälle.'],out:['No nii. Jõuan vähemalt seriaali ajaks koju.']},
  arvo:{start:['Istun kõrvale. Taksomeeter käib.'],raise:['Tõstan. Õhtune tariif.','Panen juurde. Ees on ummik.'],fold:['Siit keeran ümber.','Selle käega kaugele ei sõida.'],
    all:['Kõik sisse. Pidurid jätsin koju.'],win:['Kohal. Jootraha on juba sees.'],out:['Paak on tühi. Edasi lähen jala.']},
  helve:{start:['Palun nupud ritta. Ma loen üle.'],raise:['Tõstan. Eelarve lubab.','See on põhjendatud kulu.'],fold:['Selle käe kannan maha.','Loobun. Kahjum tuleb varakult kirja panna.'],
    all:['Kõik sisse. Aasta lõpp ju.'],win:['Bilanss klapib.'],out:['Null on ka ümmargune arv.']},
  uno:{start:['Eile sain ahvena. No umbes nii suure.'],raise:['Tõstan. Vaatame, kes näkkab.','Mul on siin tõesti ilus käsi. Ausalt.'],fold:['Lasen lahti. Las kasvab.','Tühi konks.'],
    all:['Kõik sisse. Kummikud ka.'],win:['Näed, võttis küll.'],out:['Paat läks põhja. Kaldale ma ujun.']},
  triin:{start:['Selg sirgu, kõht sisse, kaardid kätte.'],raise:['Tõstame! Veel kümme.','Paneme raskust juurde.'],fold:['Puhkepaus. Kolmkümmend sekundit.','Täna on jalgade päev.'],
    all:['Kõik sisse! Valu on ajutine.'],win:['Tubli mina.'],out:['Venitan natuke ja vaatan pealt.']}
}
export const events=['start','raise','fold','all','win','out']
export const voiced=folk.flatMap(f=>events.flatMap(e=>lines[f.id][e].map(text=>({who:f.id,voice:f.voice,text}))))

// What character f does on turn at the casino table g: the casino's own player, bent by the character. With few big blinds left it is all or nothing,
// so that an evening ends. It knows its own two cards and the board, nothing else.
export function moveOf(g,seat,f,rand=Math.random){
  const h=g.h,L=legal(g,seat),others=h.order.filter(s=>s!==seat&&!h.p[s].f),stack=L.stack+h.p[seat].bet
  if(stack<=BB*8&&h.st===0&&L.sizes.length){
    const eq=equity(hole(h,seat),board(h),Math.min(3,others.length),rand,90),fair=1/(others.length+1),need=fair*(stack<=BB*3?.95:1.12-f.loose*.1-f.bluff*.3)
    return eq>need?['raise',L.sizes.at(-1)]:L.toCall&&eq<=L.toCall/(L.pot+L.toCall)?['fold',0]:['call',0]
  }
  const m=botMove(g,seat,rand),r=rand()
  if(m[0]==='raise'&&r<f.meek)return ['call',0]
  if(m[0]!=='raise'&&L.sizes.length&&L.toCall<=BB*2&&r<f.bluff)return ['raise',L.sizes[0]]
  if(m[0]==='fold'&&L.toCall<=Math.min(BB*3,L.stack/6)&&r<f.loose)return ['call',0]
  return m
}
