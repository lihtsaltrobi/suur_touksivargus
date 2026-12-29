import {placeName} from './hud-rules.js'

export function labelsAt(areas,x,z){
  const labels=['','','','']
  for(const [names,edges] of areas){
    let inside=false
    for(let i=0;i<edges.length;i+=4){
      const a=edges[i],b=edges[i+1],c=edges[i+2],d=edges[i+3]
      if((b>z)!==(d>z)&&x<a+(c-a)*(z-b)/(d-b))inside=!inside
    }
    if(inside)names.forEach((name,i)=>{if(name)labels[i]=name})
  }
  return labels
}

// Require a stable crossing. A late tile is not a departure.
export function crossings(){
  let last=['','','',''],candidate,since=0
  return (names,now)=>{
    if(!names){candidate=null;return}
    const key=names.join('|')
    if(key!==candidate){candidate=key;since=now;return}
    if(now-since<.6||key===last.join('|'))return
    last=names
    const title=names.filter(Boolean).at(-1)
    if(!title)return
    return {title,names,city:names[1]}
  }
}

// B941: feel(town) is the line of character under a town's name (town-lore-rules.js), shown when one comes into it.
// B1650: one name for one arrival (hud-rules.js placeName), said by show() when nothing else is (hud.js announce).
export function areaBanner(feel,show){
  const crossing=crossings()
  let town='',here=true
  return (tile,player,now)=>{
    if(here&&!tile)show({title:''})
    here=!!tile
    const result=crossing(tile?.areas&&labelsAt(tile.areas,player.x,player.z),now)
    if(!result)return
    const {title,city,arrived}=placeName(result.names,town)
    town=city||town
    show({title,city,county:result.names[0],line:arrived?feel(city):''})
  }
}
