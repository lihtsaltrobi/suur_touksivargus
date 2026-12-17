// Bookkeeping for the fallen characters left behind after a knockout,
// kept free of the browser so it can be tested.
import {knocked,fallAge,knock} from './fists.js'

export const bodyLimit=6
export const bodyLife=25

// Newest first. Returns the bodies to keep and the oldest ones to remove.
export function keepRecent(bodies,body,limit=bodyLimit){
  const all=[body,...bodies]
  return {kept:all.slice(0,limit),dropped:all.slice(limit)}
}

// Splits the bodies into the ones still shown and the ones whose time is up.
export function sweep(bodies,now,life=bodyLife){
  const kept=[],gone=[]
  for(const body of bodies)(now-body.at<life?kept:gone).push(body)
  return {kept,gone}
}

// B940: a player who died lies still until the ambulance respawns them (q.dead is the death
// time, in every snapshot); a B869 knockout and an ordinary fall stand up at the end.
// Returns when the fall began and the tumble age to draw, or null when standing.
export const dead=q=>Number.isFinite(q?.dead)&&q.dead>0
export function fallen(q,now){
  if(dead(q))return {since:q.dead,age:Math.max(0,Math.min(1.1,(now-q.dead)/1000)),dead:true}
  const ko=knocked(q,now),since=ko?q.ko:q.fall,age=(now-since)/1000
  if(ko)return {since,age:fallAge(age,knock.down/1000)}
  return since&&age>=0&&age<1.65?{since,age}:null
}
