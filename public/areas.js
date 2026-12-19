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
    const context=names.filter(Boolean).slice(0,-1)
    return {title,context:context.join(' · '),city:names[1]}
  }
}

// B941: feel(town) is the line of character under a town's name (town-lore-rules.js), shown when one comes into it.
export function areaBanner(el,feel=()=>''){
  const crossing=crossings()
  let animation,town=''
  return (tile,player,now)=>{
    if(!tile)animation?.cancel()
    const result=crossing(tile?.areas&&labelsAt(tile.areas,player.x,player.z),now)
    if(!result)return
    el.querySelector('small').textContent=result.context
    el.querySelector('strong').textContent=result.title
    const em=el.querySelector('.feel'),line=result.city&&result.city!==town?feel(result.city):''
    town=result.city||town
    if(em){em.textContent=line;em.hidden=!line}
    el.dataset.city=result.city
    animation?.cancel()
    animation=el.animate([{opacity:0},{opacity:1,offset:.12},{opacity:1,offset:.74},{opacity:0}],3800)
  }
}
