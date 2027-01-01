// B1493: when the city around the player is ready, for the loading screen after joining, a teleport, a respawn or a
// fast travel (loading.js) and for the debug tools' pictures (dev/debug.js ready, dev/cli.mjs). Pure, so node tests
// can import it.
// A tile (city.js load, tile-stream.js) asks the server for its layers; tile-stream.js lists them in t.layers and
// moves each to t.arrived once it came, failed or was empty. City.js then builds the tile over several frames (B1385)
// and stamps t.built; new data marks it dirty again until the rebuild is in.

// What each layer brings, in the words of the loading screen.
export const words={tile:'kaart',terrain:'maapind',cover:'maakate',water:'veekogud',photo:'aerofotod',streets:'teed',houses:'majad',oldtown:'vanalinn',build:'mudelid'}
// How long the screen holds the player whatever happens: a slow network never keeps them out of the game.
export const limit=20000
// B2423: on a slow computer the builder's own threads may be quiet for longer than `stuck` while the other processors make programs: lifted then, the
// player stood on bare grass with no road or house at all. So never before the tile under the player is built (`bare`), but for `longest`.
// B2322: past it only as long as the city goes on coming, a tile's layer or a shader program at least every `stuck` ms, and never past `longest`:
// lifted at the limit, it showed a slow computer, or one that made its programs for the first time, streets and houses that came one by one.
export const longest=45000,stuck=4000
// How long everything must have stayed ready before the screen lifts, so the first frames are drawn under it.
export const hold=400
// B1523: what must be in before the screen lifts: the bundled map tile (streets and blocks from the archives) and
// the ground, both from this server. The rest comes from outside services (Overpass streets and land cover, Maa-amet
// houses and photos) and may hang for half a minute: it is waited for only this long, then it arrives in play.
export const core=['tile','terrain','oldtown']
export const soft=6000
// B1837: the longest the first picture is held back for its own programs (precompile.js current): drawn before they are
// built, the page would stand still for them just as long.
export const pictureWait=15000
// Jumps longer than this in one frame are a teleport, not walking or driving (a plane covers under 10 m a frame).
export const jump=150

// A tile is ready when all its layers are in and it is built from all of them with no rebuild waiting.
// Tiles from before B1493 (no layer list) count on being built alone.
// With relaxed (past soft) only the core layers count.
// B1979: nor is one waited for whose build failed as a whole (city.js): it is told, and there is nothing more to come.
export function tileReady(t,relaxed=false){
  if(t?.failed&&!t.dirty)return true
  return !!t&&!!t.built&&!t.dirty&&(!t.layers||t.layers.every(l=>t.arrived?.has(l)||relaxed&&!core.includes(l)))
}
// Every tile around the view (the 3×3 city.js keeps; B2154: `least` of them in the air over the middle level, tile-ahead.js full) is ready. dev/debug.js ready() is this plus its own landing.
export function cityReady(tiles,relaxed=false,least=9){
  const list=[...tiles]
  return list.length>=least&&list.every(t=>tileReady(t,relaxed))
}
// Whether the screen has waited long enough for the outside services (soft).
export const relaxed=(s,now)=>now-s.since>=soft
// How far the 3×3 is, 0…1: each tile's layers that are in plus one step for being built, missing tiles at zero.
// The names of what is still awaited, in the order of words.
export function progress(tiles,least=9){
  const list=[...tiles],waiting=new Set()
  let sum=0
  for(const t of list){
    const layers=t.layers||[],got=layers.filter(l=>t.arrived?.has(l)).length,built=(t.built||t.failed)&&!t.dirty?1:0
    sum+=(got+built)/(layers.length+1)
    for(const l of layers)if(!t.arrived?.has(l))waiting.add(l)
    if(!built)waiting.add('build')
  }
  const share=sum/Math.max(least,list.length)
  return {share:Math.min(1,share),done:list.filter(tileReady).length,total:Math.max(least,list.length),
    waiting:Object.keys(words).filter(l=>waiting.has(l))}
}
// One step of the screen: state {since,ready,shown} from start(); ok is cityReady now. Returns whether the screen
// stays. It lifts after hold ms of readiness on end, or when its time is spent.
// come: any number that is another one once something more has come (loading.js).
export const start=now=>({since:now,ready:0,shown:0,come:null,moved:now})
export function advance(s,come,now){if(come!==s.come){s.come=come;s.moved=now}}
export const spent=(s,now,most=limit,from=s.since)=>now-s.since>=longest||!s.bare&&now-from>=most&&now-s.moved>=stuck
// The player was taken elsewhere while the screen is up: the new place has the whole time again.
export const again=(s,now)=>{s.since=s.moved=now;s.ready=0;s.shown=0}
export function step(s,ok,now){
  if(!ok)s.ready=0
  else s.ready||=now
  return !(s.ready&&now-s.ready>=hold||spent(s,now))
}
// The bar never runs backwards when late data has a finished tile rebuilt.
export const shown=(s,share)=>(s.shown=Math.max(s.shown,Math.min(1,share)))
// The line under the bar: what is still on its way.
export function caption({done,total,waiting}){
  return waiting.length?`${done}/${total} ruutu valmis · ootan: ${waiting.map(l=>words[l]).join(', ')}`:`${done}/${total} ruutu valmis`
}
// Whether the player moved so far since the last frame that it was a teleport, a respawn or a fast travel.
export const jumped=(a,b)=>!!a&&!!b&&Math.hypot(a.x-b.x,a.z-b.z)>jump
