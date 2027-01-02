// Rules of a police chase, kept free of the browser so they can be tested.

export const crimes={shooting:'Tulistamine',pedestrian:'Jalakäija löödi alla',theft:'Autovargus',explosion:'Plahvatus',arson:'Süütamine',assault:'Kallaletung',shoplifting:'Poevargus',smuggling:'Salakaup',robbery:'Rööv',speeding:'Kiiruse ületamine',cropTheft:'Saagivargus',crash:'Avarii',vandalism:'Lõhkumine',redLight:'Punane tuli',burglary:'Sissemurdmine',resist:'Vastuhakk',ram:'Politsei rammimine',hijack:'Lennukivargus',bus:'Bussivargus'}

// The words beside the stars: at first what the police are after, then what they do (police-sight.js w.sight).
export const sightText={seen:'näeb sind',search:'otsib',hidden:'ei leia sind',lost:'kaotas su',coming:'on teel'},TOLD=4
export function pursuit(wanted,crime,sight=null,since=TOLD){
  return wanted>0?since<TOLD&&crime?crime:sightText[sight]||'':''
}

// An officer who keeps a player on foot within reach this long makes the arrest.
export const grabTime=1.2
export function grabbed(grab,dt,inReach){
  const held=inReach?grab+dt:0
  return {grab:held,busted:held>=grabTime}
}

export const blocksAt=wanted=>Math.max(0,Math.min(4,Math.ceil(wanted/10)-2)),spikesAt=wanted=>wanted>30,heliAt=wanted=>wanted>40 // B2123
export const bail=30

// The wanted level runs to six stars (B2123), ten seconds each.
export const maxWanted=60
// Who answers a chase at a given wanted level: patrol officers up to three
// stars, a K-komando squad in a dark van at four, KAPO at five. B2123: streets are closed from the third star, spikes lie
// there from the fourth, a helicopter comes at the fifth, and at the sixth everything there is.
export function response(wanted,armed=true){
  const stars=Math.ceil(wanted/10)
  // B2124: nobody sends K-komando after one who never hurt anybody: at four stars it is still the patrols.
  if(stars===4&&!armed)return {label:'POLITSEI',officers:4,hp:3,speed:4.4,van:false}
  if(stars>=6)return {label:'KAPO',officers:6,hp:7,speed:5.8,van:true}
  if(stars>=5)return {label:'KAPO',officers:4,hp:6,speed:5.5,van:true}
  if(stars>=4)return {label:'K-KOMANDO',officers:3,hp:5,speed:5,van:true}
  return {label:'POLITSEI',officers:Math.max(1,stars),hp:3,speed:4,van:false}
}

// The wanted level after one more crime. The first crime of a chase is worth
// a full star; repeating the same crime adds less than switching to another,
// so the heavy units come only after a long or varied crime spree.
export function escalate(wanted,crime,lastCrime){
  // B2152: an airliner taken from the airport is four stars at once.
  // B2443: a bus full of people is two at once.
  const step=crime===crimes.hijack?35:crime===crimes.bus?wanted<=0?20:14:wanted<=0?10:crime===lastCrime?4:7
  return Math.min(maxWanted,wanted+step)
}

// Where a hit came from, as the screen rotation of the warning arrow:
// 0 is straight ahead and a positive angle is clockwise, towards the right.
export function threatAngle(player,from){
  const heading=Math.atan2(player.x-from.x,player.z-from.z)
  const turn=player.a-heading
  return Math.atan2(Math.sin(turn),Math.cos(turn))
}

// B1048: after a violent crime the police come armed: shooting, assault, an explosion, a robbery or arson. Seen
// within range they hold off at a stand-off distance and fire their pistols; a lighter crime is still a chase that
// ends in a grab. Each unit hits harder, and a shot lands by chance.
export const violent=new Set([crimes.shooting,crimes.assault,crimes.explosion,crimes.robbery,crimes.arson])
export const fire={gap:1.6,range:24,least:2.5,standoff:7,hit:.55,dmg:{POLITSEI:7,'K-KOMANDO':10,KAPO:13}}
// Whether an armed officer at d metres who sees the player opens fire.
export const shoots=(armed,d,seen)=>!!armed&&!!seen&&d>=fire.least&&d<=fire.range
// How far an officer steps this frame: an armed one who sees the player stops at the stand-off distance.
export const closeIn=(armed,d,seen,step)=>armed&&seen&&d<=fire.standoff?0:step
