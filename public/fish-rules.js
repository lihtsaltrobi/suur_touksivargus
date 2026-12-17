// B892: fishing at Šnelli tiik. Pure rules.
import {frame} from './venues.js'
// The jetty on the level north shore. Its frame's +z points out over the water.
export const jetty=frame(92.3,67.2,.121),size={w:2.2,d:6.4}
// Nobody on the jetty is swimming.
export const onJetty=(x,z)=>{const q=jetty.local(x,z);return Math.abs(q.x)<size.w/2+.25&&Math.abs(q.z)<size.d/2+.25}
export const stand=jetty.world(0,2.4),float=jetty.world(.3,6.2)
export const bite={soonest:3,latest:10,window:1.5}
// Winter fishing goes through a hole in the ice, the rest of the year from the jetty's end.
const fish=[
  {name:'särg',whom:'särje',odds:30,kg:[.1,.5]},{name:'ahven',whom:'ahvena',odds:28,kg:[.1,.9]},{name:'linask',whom:'linaski',odds:12,kg:[.5,2.4]},
  {name:'haug',whom:'haugi',odds:10,kg:[1,6.5]},{name:'karpkala',whom:'karpkala',odds:6,kg:[1.5,8]},
  {name:'kummik',whom:'kummiku',odds:7,pay:1},{name:'tõuksi käepide',whom:'tõuksi käepideme',odds:5,pay:2},{name:'ostukäru',whom:'ostukäru',odds:2,pay:5},
]
// Shopping carts come out when the ice melts.
export const table=season=>fish.map(f=>f.name==='ostukäru'&&season==='spring'?{...f,odds:22}:f)
export const cast=(now,random=Math.random)=>({at:now,bite:now+bite.soonest+(bite.latest-bite.soonest)*random()})
export const biting=(s,now)=>now>=s.bite&&now<=s.bite+bite.window
// What a pull on the rod gives at a time: {early}, {late} or a catch {name, whom, kg, pay}.
export function pull(s,now,season,random=Math.random){
  if(now<s.bite)return {early:true}
  if(now>s.bite+bite.window)return {late:true}
  const list=table(season);let n=random()*list.reduce((sum,f)=>sum+f.odds,0)
  const f=list.find(f=>(n-=f.odds)<0)||list[0]
  if(!f.kg)return {name:f.name,whom:f.whom,kg:0,pay:f.pay}
  // Small fish are common and big ones rare.
  const kg=Math.round((f.kg[0]+(f.kg[1]-f.kg[0])*random()**2)*10)/10
  return {name:f.name,whom:f.whom,kg,pay:Math.max(1,Math.round(kg))}
}
export const weight=kg=>String(kg).replace('.',',')+' kg'
export const known=name=>fish.find(f=>f.name===name)
// Carts half out of the water in spring: places in the pond's northern arm.
export const carts=[[84,74,.4],[101,71,2.1],[118,70,4],[73,79,1.2],[58,104,5],[57,128,.2]]
