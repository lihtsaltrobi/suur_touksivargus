// B1920: what anybody on the street says who has no words of their own, and the times of a fall (folk.js).
export const reach=2.2,back=25,lying=1.1,rising=.55,grudge=300 // m to talk, s on the ground, s to fall, s to get up, s they stay cross
export const lines=[
  'Tere-tere!','No tere! Kas me tunneme?','Vabandust, mul on natuke kiire.','Ma ootan siin üht tuttavat.',
  'Kas sa oled siitkandist?','Jalad on täna juba pikast päevast väsinud.','Vaata ette, siin kihutatakse tõuksidega.',
  'Ma lihtsalt vaatan, mis toimub.','Ega sa ei tea, kus siin head kohvi saab?','Pole viga, aitäh küsimast!',
]
export const cross=['Sina jälle! Hoia eemale!','Sinuga ma enam ei räägi.','Küljed on siiani valusad. Mine ära!','Ma kutsun politsei!']
// The n-th line of a person: their own, the common ones, or the cross ones for a while after they were hit.
export function lineOf(own,seed,n,ago=Infinity){
  const list=ago<grudge?cross:own?.length?own:lines
  return list[(((seed+n)%list.length)+list.length)%list.length]
}
// What the player reads when somebody they may need lies on the ground.
export const downNote=name=>name+' on pikali · tuleb varsti jalule'
// How far through the fall: 'down', 'up' (getting up, r seconds in) or 'done'. far: they are needed far off by now (a
// route by the clock), so they do not get up here but go on there, as the passers-by do.
export function stageOf(age,wait,far){
  if(age<wait)return {stage:'down',r:0}
  const r=age-wait
  return far||r>=rising?{stage:'done',r}:{stage:'up',r}
}
