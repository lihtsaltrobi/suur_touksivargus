// B1560: the ticket inspector of the 1st class car (karl.s #21064). On a 2nd class ticket, or none, you walk into the
// 1st class car and get cheeky there: a beer with the music up, or a punch for a seat. She comes down the aisle from
// the nearest door, takes you by the collar and walks you to that door, and at the next station you are put out onto
// the platform, where the police are waiting. There is no fighting her: she is stronger than you.
// The rules here; conductor.js puts her in the car.

// The 1st class car: the front car of every train, as Elron's has it at one end.
export const firstCar=0
// A 2nd class ticket, or none, in the 1st class car.
export const intruder=(cls,i)=>cls!==1&&i===firstCar
// What you can do there once you try to sit down.
export const cheek=[['Viruta mõnele ärimehele ja võta tema koht','punch'],['Joo õlut ja keera muusika valjuks','beer'],['Mine tagasi 2. klassi','back']]
// Her pace in m/s, how long she holds you before walking you off and how long at the door, in seconds; gap: how
// far in front of her you are held.
export const pace={come:2.2,drag:1.1,grip:1.4,door:1.2,gap:.75}
// Her walk in the car's frame: from the door nearest you down the aisle (x 0) to just on the door side of you, then
// back to that door with you held behind her. doors: the car's door z; you: where you stand.
export function plan(doors,you){
  const door=doors.reduce((a,b)=>Math.abs(b-you.z)<Math.abs(a-you.z)?b:a)
  const dir=Math.sign(you.z-door)||1,meet=you.z-dir*pace.gap,way=Math.abs(meet-door)
  const come=way/pace.come,grab=come+pace.grip,drag=grab+way/pace.drag
  return {door,dir,meet,you:{x:you.x,z:you.z},come,grab,drag,out:drag+pace.door}
}
const mix=(a,b,f)=>a+(b-a)*Math.min(1,Math.max(0,f))
// Where she and you are t seconds after she is called. face: the way she looks along the car (+1 is +z). You stay
// put from the start: busy with the beer, or the punch.
export function at(q,t){
  if(t<q.come)return {phase:'come',lady:{x:0,z:mix(q.door,q.meet,t/q.come),face:q.dir},you:q.you}
  if(t<q.grab)return {phase:'grab',lady:{x:0,z:q.meet,face:q.dir},you:q.you}
  if(t<q.drag){
    const f=(t-q.grab)/(q.drag-q.grab),z=mix(q.meet,q.door,f)
    return {phase:'drag',lady:{x:0,z,face:-q.dir},you:{x:mix(q.you.x,0,f*3),z:z+q.dir*pace.gap}}
  }
  return {phase:t<q.out?'door':'out',lady:{x:0,z:q.door,face:-q.dir},you:{x:0,z:q.door+q.dir*pace.gap}}
}
// Held from her grip until you are out: no keys of yours do anything then.
export const held=(q,t)=>t>=q.come&&t<q.out
// What she says, and what you get when you try to fight back.
export const say={
  enter:'1. klass · siin istuvad ärimehed läpakatega · sul on 2. klassi pilet',
  come:'Piletitädi: „Kuulge! Teil on 2. klassi pilet, see siin on 1. klass!“',
  grab:'Piletitädi haarab sul kraest kinni: „Järgmises peatuses lähete maha.“',
  door:'Piletitädi hoiab sind ukse juures kinni. Perroonil vilguvad juba sinised tuled.',
  out:'Piletitädi lükkab su perroonile: „Politsei, see siin ongi see!“'
}
export const resist=[
  'Proovid rabeleda, aga piletitädi haare on nagu kruustang.',
  'Piletitädi väänab su käe selja taha. Ta on sinust tugevam.',
  '„Ärge proovigi,“ ütleb piletitädi ja haarab kõvemini.',
  'Su rusikas jääb poolel teel kinni: piletitädi on kiirem ja tugevam.'
]
export const fight=n=>resist[Math.abs(n|0)%resist.length]
// Where the police wait on the platform, from where you land: far enough to see them coming and run.
export const squad={x:5,z:5}
// Her look: a sturdy woman in the line's dark uniform, made a size bigger than anyone else.
export const lady={look:1,profile:{model:1,hair:4,hairColor:1,skin:1,gear:0,fit:[5,2,3,2,1,2],bag:3,jewel:0},scale:[1.14,1.06,1.18]}
