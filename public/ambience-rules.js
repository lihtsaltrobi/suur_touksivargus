// B1331, B1332: the sounds of the place and the hour. Birds sing at dawn and dusk, in parks and in Nõmme's pines more
// than in the centre; gulls cry and waves wash by the sea; the Old Town's churches ring at the hours of service;
// the city hums with its traffic, loudest at rush hour; dogs bark in the housing estates in the evening; crickets
// chirp on summer nights and owls hoot in the woods. Pure, for ambience.js and the tests.
import {spires} from './oldtown-rules.js'

const clamp=(v,a=0,b=1)=>Math.max(a,Math.min(b,v))
// A curve over the day: [hour, value] points, linear between them, round the clock.
function curve(points){
  return minutes=>{
    const h=((minutes/60)%24+24)%24
    for(let i=1;i<points.length;i++)if(h<=points[i][0]){const [a,u]=points[i-1],[b,v]=points[i];return u+(v-u)*(h-a)/(b-a)}
    return points[0][1]
  }
}
export const dawn=curve([[0,0],[3.5,0],[4.5,.7],[5.5,1],[7.5,1],[9,.32],[17,.32],[19.5,.7],[21,.55],[22,0],[24,0]])
export const traffic=curve([[0,.22],[5,.2],[7,.75],[8.5,1],[10,.8],[16,.85],[17.5,1],[19,.75],[22,.45],[24,.22]])
export const night=curve([[0,1],[3.5,1],[4.5,0],[20.5,0],[21.5,1],[24,1]])
export const evening=curve([[0,0],[6,0],[6.5,.6],[8,.6],[8.5,.2],[16.5,.2],[17.5,1],[21.5,1],[22.5,0],[24,0]])
const seasonal={winter:{birds:.25,crickets:0,owls:.6,crows:1},spring:{birds:1.25,crickets:0,owls:1,crows:.4},summer:{birds:1,crickets:1,owls:.8,crows:.3},autumn:{birds:.5,crickets:0,owls:1,crows:.7}}

// What each part of Tallinn sounds like (the district from the map's areas, areas.js labelsAt), and a few quarters
// that differ from their district. Other towns hum less; the country hardly at all.
export const districts={
  'Kesklinna linnaosa':{hum:1,birds:.55,dogs:.2},'Põhja-Tallinna linnaosa':{hum:.7,birds:.8,dogs:.5,gulls:1.2},
  'Kristiine linnaosa':{hum:.85,birds:.8,dogs:.6},'Haabersti linnaosa':{hum:.7,birds:.9,dogs:.8},
  'Mustamäe linnaosa':{hum:.75,birds:.8,dogs:1},'Lasnamäe linnaosa':{hum:.8,birds:.7,dogs:1},
  'Nõmme linnaosa':{hum:.35,birds:1.4,dogs:.8,forest:1},'Pirita linnaosa':{hum:.4,birds:1.2,dogs:.5,forest:.6,gulls:1.2}
}
export const quarters={'Vanalinna asum':{hum:.6,birds:.45,sparrows:1},'Kadrioru asum':{hum:.6,birds:1.4,forest:.5},
  'Sadama asum':{gulls:1.6},'Kalamaja asum':{gulls:1.2,birds:.9},'Telliskivi asum':{gulls:1.2,birds:.9},'Kopli asum':{gulls:1.2,birds:1}}
const town={hum:.45,birds:1,dogs:.7},country={hum:.08,birds:1.3,dogs:.35,forest:1}
export function character([,city='',district='',quarter='']=[]){
  const base=districts[district]||(city?town:country)
  return {hum:.5,birds:1,dogs:.5,forest:0,gulls:1,sparrows:0,...base,...quarters[quarter]}
}

// Everything heard at a place and hour: levels of the beds that run on (hum, crickets, waves) and how many times a
// second each kind of call starts. s: {minutes, season, rain 0..1, snow, labels, sea (metres to open water), trees
// (within 40 m)}.
export function hear(s){
  const c=character(s.labels),k=seasonal[s.season]||seasonal.summer,wet=clamp(s.rain||0),m=s.minutes
  // Gulls fly a few hundred metres inland; the city's hum thins out on the shore itself.
  const green=clamp(.5+(s.trees||0)/20,.5,1.3)+c.forest*.3,shore=clamp(1-(s.sea??Infinity)/150),coast=clamp(1.2-(s.sea??Infinity)/350)
  const quiet=(1-.8*wet)*(s.snow?.6:1)
  const song=dawn(m)*c.birds*green*k.birds*quiet
  return {
    beds:{hum:.5*c.hum*traffic(m)*(1-.3*shore),crickets:k.crickets*night(m)*(1-wet)*clamp(green-.5+c.forest*.5)*(1-c.hum*.7),
      waves:clamp(1-(s.sea??Infinity)/70)*(1+wet*.4)},
    rates:{
      // B2314: the birds were too many (Andres): .35 and .25 before, and by day .45 of the dawn's.
      song:song*.16,sparrow:c.sparrows*dawn(m)*k.birds*quiet*.12,
      crow:k.crows*(1-night(m))*(.05+c.hum*.05)*(1-.5*wet),
      gull:coast*c.gulls*(1-.7*night(m))*.22*(1-.4*wet),
      woodpecker:c.forest*(1-night(m))*(s.season==='spring'||s.season==='summer'?1:.4)*.03*(1-wet),
      owl:(c.forest+(s.trees||0)/30)*night(m)*k.owls*.06*(1-wet),
      dog:c.dogs*evening(m)*.04
    }
  }
}
// B2314, B2315: when a flock or family of nature-watch.js calls again. Each on its own clock was too much together: with REST its silences are
// that many times as long as its kind's `every`, and after one is heard all the others wait GAP seconds. since: seconds from the last one heard.
export const REST=2.5,GAP=3
export function callDue(o,every,dt,since,r=Math.random){
  const wait=every*REST
  if((o.quiet=(o.quiet??r()*wait)-dt)>0)return false
  if(since<GAP){o.quiet=GAP-since+r()*2;return false}
  o.quiet=wait*(.6+r()*.8);return true
}
// Which bird sings: blackbirds at dusk, tits and finches at dawn and by day, in winter mostly tits.
export function species(minutes,season,rnd){
  const h=((minutes/60)%24+24)%24,r=rnd()
  if(season==='winter')return r<.75?'tit':'finch'
  if(h>=18.5)return r<.65?'blackbird':r<.85?'tit':'finch'
  return r<.4?'finch':r<.75?'tit':'blackbird'
}

// The Old Town's bells (towers from oldtown-rules.js): heard within 900 m, at the hours of service. A city hour is
// a couple of real minutes, so they ring only at 9, 12 and 18, the Orthodox cathedral at 9 and 17.
export const bells=spires.filter(t=>['Oleviste','Niguliste','Toomkirik','Pühavaimu','Nevski'].includes(t.name))
  .map(t=>({name:t.name,x:t.x,z:t.z,pitch:{Oleviste:.8,Niguliste:1,Toomkirik:.9,Pühavaimu:1.2,Nevski:1.1}[t.name],
    hours:t.name==='Nevski'?[9,17]:[9,12,18],style:t.name==='Nevski'?'zvon':'peal'}))
export const reach=900
// The bells that start ringing between two readings of the clock (minutes), for a listener at (x,z).
export function ringing(before,after,x,z){
  if(!(after>=before)||after-before>30)return []
  const hours=[];for(let h=Math.floor(before/60)+1;h*60<=after;h++)hours.push(h%24)
  return bells.filter(b=>hours.some(h=>b.hours.includes(h))&&Math.hypot(b.x-x,b.z-z)<reach)
}
export const far=m=>m>=reach?0:1/(1+m/90)*Math.min(1,(reach-m)/200)
// At most this many calls at once, and at most two of a kind, so nothing piles up.
export const most=4,each=2
