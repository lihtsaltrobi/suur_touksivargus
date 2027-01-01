// B2435: the lists of the big map's column of signs (map-panel.js), one for every kind of place: the nearest first, each leads there.
// The last is what the map shows at all, which was the bar under it. The kinds are those of big-map-rules.js, the places trip.js's.
import {tab,changed} from './map-panel.js'
import {groups,nearestOf} from './big-map-rules.js'
import {kinds} from './spots.js'
import {distanceText} from './distance-rules.js'
import {onSetup,w,p} from './game.js'

const here=()=>w.map.center?.()||p
// The missions have a list of their own (story-book.js).
for(const [id,name,sign] of groups)if(id!=='story')tab({id,name,sign,
  sections(){
    const l=nearestOf([...w.trip?.known()||[],...w.trip?.nation||[]],id,here())
    return [{key:id,title:'',rows:l.map(({s,far},i)=>({key:id+i,name:s.name,sub:distanceText(far),sign:kinds[s.kind]?.[0]||sign,at:s})),note:l.length?'':'Siin lähedal ei ole.'}]
  },
  pulse:()=>Math.round(here().x/60)+','+Math.round(here().z/60)+','+(w.trip?.nation.length||0)+','+(w.trip?.goal?.name||'')})
onSetup(()=>tab({id:'layers',name:'Kaardil näha',sign:'◫',
  sections:()=>[{key:'layers',title:'',rows:(w.map.layers?.()||[]).map(l=>({key:'l/'+l.id,name:l.name,sign:l.sign,on:l.on(),turn(){l.turn();changed()}}))}],
  pulse:()=>(w.map.layers?.()||[]).map(l=>+l.on()).join('')}))
