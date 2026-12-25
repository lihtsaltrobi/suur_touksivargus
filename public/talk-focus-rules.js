// B1312: the soft background while one talks to somebody (talk-focus.js; the blur itself is focus.js, made for the phone's
// camera): when it is there, on what, and how it comes and goes. Pure, for the tests.
import {LOW} from './bloom-rules.js'
export const modes=['off','on'],labels={off:'Väljas',on:'Sees'},storeKey='talkFocus'
export const known=v=>modes.includes(v)?v:null
// Off on the lower graphics settings, as the bloom is, and where fingers point (a phone).
export const defaultFor=(level=0,coarse=false)=>level>=LOW||coarse?'off':'on'
export const active=(choice,level=0,coarse=false)=>known(choice)??defaultFor(level,coarse)

export const STRENGTH=.7 // of the phone camera's widest blur: the street behind stays a street
export const FADE=.3 // seconds in and out
export const HURT=6 // seconds after a loss of health that still count as a fight
// A way of the map where cars drive: not a path, nor a paved lane of the Old Town.
export const street=({width,surface,tunnel})=>!tunnel&&(width>=5||width>=4&&!/sett|paving|cobble/.test(surface||''))
// c: talk, self: how far along the view the other one and the player stand (m; 0 not in the picture). Not on the move, not
// where cars drive, not in a chase or a fight: what a player must react to stays sharp. Not over a scene of the story.
// Returns the range that stays sharp, from the player to the other.
export function subject({talk=0,self=0,threat=false,moving=false,road=false,scene=false}){
  if(!(talk>0)||threat||moving||road||scene)return null
  return {near:self>0?Math.min(self,talk):talk,far:talk}
}
// Wanted, aiming or shooting, down, or health lost lately. s keeps {health,at}.
export function threat(s,{health,wanted,aiming,down},now){
  if(health<s.health-.01)s.at=now
  s.health=health
  return !!(wanted>0||aiming||down||now-(s.at??-1e9)<HURT)
}
// t goes 0..1 in FADE seconds; what is drawn follows its soft curve.
export const step=(t,on,dt)=>Math.max(0,Math.min(1,t+(on?dt:-dt)/FADE))
export const amount=t=>t*t*(3-2*t)*STRENGTH
