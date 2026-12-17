// Keep the server's marker order even when imports finish out of order.
export async function loadPlugins(list=()=>fetch('/plugins').then(r=>r.json()),
  load=id=>import('./plugins/'+id+'/index.js'),warn=console.warn){
  let ids
  try{
    ids=await list()
    if(!Array.isArray(ids))throw Error('Invalid game list')
  }catch(error){warn('Game list unavailable',error);return []}
  const games=await Promise.all(ids.map(async id=>{
    try{
      if(typeof id!=='string'||!/^[-\w]+$/.test(id)||id==='city')throw Error('Invalid room')
      const game=await load(id),m=game.manifest
      if(typeof m?.name!=='string'||!m.name.trim()||!Array.isArray(m.at)||m.at.length!==2||
        !Number.isFinite(m.at[0])||!Number.isFinite(m.at[1])||!Number.isInteger(m.color)||
        m.color<0||m.color>0xffffff)throw Error('Invalid manifest')
      if(typeof game.enter!=='function'||typeof game.exit!=='function'||
        (game.scenery!=null&&typeof game.scenery!=='function'))throw Error('Invalid game hooks')
      return {...game,id}
    }catch(error){warn('Skipping game',id,error)}
  }))
  return games.filter(Boolean)
}
