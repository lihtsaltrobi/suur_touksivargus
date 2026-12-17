// B899: Vana Villem's riddle at Balti Jaama Turg and the hidden cellar in Kalamaja. Pure rules,
// free of Three.js and the DOM so node tests can run them. Every name and good here is made up.

// Villem stands behind the fourth courtyard stall (balta.js 'turg' frame, u 4, v 51.8); players talk
// from the front. The cellar door is a stone hatch on the grass by Vana-Kalamaja street near Niine.
export const villem={name:'Vana Villem',x:34.26,z:-250.28,a:-.53,front:{x:32.65,z:-247.52}}
export const cellar={x:200,z:-640,a:Math.PI/2,door:{x:201.6,z:-640}}
export const reach=2.4,exact=.9
export const price=15

export const smallTalk=[
  'Õunad, porgandid, kapsad. Kolmkümmend aastat samal leti taga, ja ikka küsitakse, kas õunad on magusad.',
  'Sina jälle? Hea. Ma kuulen siin turul kõike. Kes kuhu läheb, kes mida veab. Tule veel, kui julged.',
]
export const afterTalk=['Kas leidsid ukse üles? Koputa julgelt.','Ole tasa. Turul on kõrvad.','Rohelise ukse taga on Kaarel. Ütle, et Villem saatis.']

// Three questions, three answers each; the right ones together say where the door is.
export const questions=[
  {q:'Esimene küsimus. Kus elasid vanasti Tallinna kalurid?',a:['Nõmmel','Kalamajas','Lasnamäel'],right:1},
  {q:'Teine küsimus. Mis tänav on seal vanem kui tema nimi?',a:['Vana-Kalamaja','Uus tänav','Pikk jalg'],right:0},
  {q:'Kolmas küsimus. Mis värvi uksele seal koputada?',a:['Punasele','Sinisele','Rohelisele'],right:2},
]
export const hint='Vana-Kalamaja tänav, Niine nurga lähedal: muru peal on kivist keldrisuu rohelise uksega. Koputa ja ütle, et Villem saatis.'
export const wrong='Ei-ei, see pole õige. Mõtle järele ja tule teine kord tagasi.'

// The cellar's dealer, Keldri-Kaarel, keeps a tape of the dealers he trades with in other towns.
export const dealers=[
  {town:'Tartu',name:'Porgandi-Paul',goods:'lillad porgandid, mis vilistavad keetes'},
  {town:'Pärnu',name:'Rannaliiva Riina',goods:'merekarbid, mis laulavad ainult pühapäeviti'},
  {town:'Narva',name:'Udu-Uuno',goods:'kahe pöidlaga kindad'},
  {town:'Haapsalu',name:'Sukasilma Silvi',goods:'kolme kannaga sokid'},
]
export const item={name:'Kummikanakompass',note:'Osutab alati Balti Jaama Turu poole. Miks? Keegi ei tea.'}
export const teaser='Kui vedu linnade vahel käima läheb, on mul sulle kaste. Kast kummikanu Tartusse ei sõida ise.'
// B901 will set route.start(state) when the inter-town run exists; until then the cellar only teases it.
export const route={start:null}

export const fresh=()=>({talks:0,solved:false,found:false,opened:0,have:0})
export function revive(o){
  const s=fresh()
  if(!o||typeof o!=='object')return s
  s.talks=Math.max(0,Math.floor(+o.talks)||0);s.solved=!!o.solved;s.found=!!o.found
  s.opened=Math.max(0,Math.floor(+o.opened)||0);s.have=Math.max(0,Math.floor(+o.have)||0)
  return s
}
// A talk with Villem: counts it, then 'small' for the first two, 'quiz' from the third until
// solved, 'hint' afterwards.
export function talk(s){
  s.talks++
  return s.solved?'hint':s.talks<3?'small':'quiz'
}
export const line=s=>s.talks<=smallTalk.length?smallTalk[s.talks-1]:afterTalk[s.talks%afterTalk.length]
// Answers so far: true when all three are right, false at the first wrong one, null while unfinished.
export function check(answers){
  for(let i=0;i<answers.length;i++)if(answers[i]!==questions[i]?.right)return false
  return answers.length>=questions.length?true:null
}
export function solve(s,answers){
  if(check(answers)!==true)return false
  s.solved=true;return true
}
// Solvers see the marker and get the prompt from a few steps; anyone standing right at the door
// also finds it, which marks it found for them.
export const known=s=>s.solved||s.found
export const canKnock=(s,d)=>d<(known(s)?reach:exact)
export function open(s){
  const first=!known(s)
  if(first)s.found=true
  s.opened++
  return first
}
export function buy(s,money){
  if(money<price)return 0
  s.have++;return price
}
export const tape=()=>dealers.map(d=>d.town+': '+d.name+' · '+d.goods).join('. ')+'.'
