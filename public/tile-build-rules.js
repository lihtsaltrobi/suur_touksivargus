import {SHARE} from './door-build-rules.js'
// B1731: which tile the builder of city.js works on. Pure, so node tests can import it.
// Whether x,z is on tile t or within r metres of it.
export const standing=(t,x,z,r)=>Math.abs(t.x-x)<150+r&&Math.abs(t.z-z)<150+r
const away=(t,x,z)=>(t.x-x)**2+(t.z-z)**2
// tiles: the live ones, hand: the tile half built or undefined. {next: the nearest tile waiting to be built, drop:
// whether the one in hand is given up}. It goes when it has new data or was left behind (what stands half done is of
// no use), and when a tile not there yet within 40 m is nearer. Only for a nearer one: near a border two missing tiles
// would throw each other out for ever, as a tile takes several frames.
// B1735: X,Z: a point some seconds ahead of a player on the way somewhere, and nearest means nearest to it, so the tile
// one is driving into comes before those beside the road. One the player stands on or at the edge of comes before all.
// B1879: air: flying high and fast, the one below comes before none: it is out of sight and soon behind.
// B1837: vx,vz: on a drive the missing tiles the way leads into come before all the others, the first to be reached first.
// A slow phone drove straight on while the builder spent 21 s on a tile beside the road, and the one ahead was then made in
// a single frame of 2.6 s. The one in hand is given up for such a tile only once in a tile's life (spared), only while
// little of it is done (done: 0..1) and when both would not be ready in time (late).
// B2154: comes(t): in the air over the middle level, the seconds until t is within reach (tile-ahead.js comes). First what is within reach now, the nearest
// first, then what comes, in that order; what is behind already after these, and last what is not wanted any more.
export function choose(tiles,hand,x,z,X=x,Z=z,air=false,{vx=0,vz=0,done=1,late=false,comes}={}){
  const way=t=>air||t.built?Infinity:arrival(t,x,z,vx,vz)
  const aloft=t=>{const s=comes(t);return (s===Infinity?2e12:(t.x-x)*vx+(t.z-z)*vz< -150*Math.hypot(vx,vz)?1e12:s*1e9)+away(t,x,z)}
  const far=t=>comes?aloft(t):!air&&!t.built&&standing(t,x,z,40)?away(t,x,z)-1e9:way(t)<=REACH?way(t)*1e5-1e8:away(t,X,Z)
  let next,best=Infinity
  for(const t of tiles){
    if(!t.dirty)continue // B1982: only these are measured
    const d=far(t)
    if(d<best){best=d;next=t}
  }
  const first=!!next&&!next.built&&!air&&best<(hand?far(hand):0)
  const drop=!!hand&&(hand.dirty||!tiles.includes(hand)||first&&(standing(next,x,z,40)||late&&done<.5&&!hand.spared&&way(next)<=REACH))
  return {next,drop}
}
// B1984: a tile whose own model (the Christmas market's, the ski lifts') is not here yet is not begun: one begun stands in
// the way of all the others, as only one is built at a time, and a second half-built one would cost memory. After HELD ms
// it is begun all the same and its part waits as before. lacks(t): whether the model is missing.
export const HELD=10000
export const begun=(t,lacks,now)=>!lacks(t)||now-(t.lacking??=now)>=HELD
export const AHEAD=8 // seconds, for choose()
export const REACH=30 // seconds: a tile the way leads into within them is on the way
// B1837: seconds until one going vx,vz m/s straight on comes within 40 m of tile t: 0 if there, Infinity if never or when
// going slower than a runner.
export function arrival(t,x,z,vx,vz,r=40){
  if(standing(t,x,z,r))return 0
  if(!(Math.hypot(vx,vz)>=6))return Infinity
  let from=0,to=Infinity
  for(let k=0;k<2;k++){
    const p=k?z:x,v=k?vz:vx,c=k?t.z:t.x
    if(Math.abs(v)<1e-6){if(Math.abs(p-c)>=150+r)return Infinity;continue}
    const a=(c-150-r-p)/v,b=(c+150+r-p)/v
    from=Math.max(from,Math.min(a,b));to=Math.min(to,Math.max(a,b))
  }
  return from<to?from:Infinity
}
// B1735: the ms of a frame the build may take. A slow machine has no time between its frames, so on a drive the build
// falls behind. The tiles beside the road were built first, until fewer than four stood (30 ms a frame, as at the start
// of a game) and then the player's own was missing (all of it in one frame, 400 ms). Now the one ahead comes first
// (choose()), and what is behind on a drive never takes as much as a game's first tiles.
// under: the tile is missing and the player on it or at its edge; soon: it will be within seconds; rushing: behind the
// loading screen; first: a game's or a warp's first tiles; built: how many of the live tiles stand.
// B1879: air: flying high and fast (tile-ahead.js airborne). Nobody can step into a tile that is missing below, so none is
// built in one frame; but three new ones come every seven seconds, so one that is in view already (soon) gets 8 ms and the
// others 4.
// B1737: doors: a tile's doors are being made too and take their share (door-build-rules.js).
// B1837: pace: the ms a frame takes here. A fixed 3 ms is a fifth of a quick machine's frame and a thirtieth of a slow
// phone's, which has the most to do: at least a tenth of the frame. left, eta: ms of work until the first missing tile on
// the way stands, and the seconds until one gets there: the share of the time that takes, up to 60 ms a frame.
// under is a tile within 40 m; in one frame only when there is no way round it (on), else 250 ms a frame: half a second of
// slow frames on those 40 m instead of a picture that stands for seconds.
// B1982: cap: what is left of this frame, when it is one that shows a picture of its own (between.js): a build that is
// in no hurry takes that, or 3 ms, and a hurried one what it must.
// B1982: every picture whole and in time: spare: the ms this frame has left when all but the build is done (spareIn()). What is in
// no hurry takes no more than that, though never under 2 ms, or a tenth of the frame where it is over 33 ms anyway: a phone that
// is always late would never get its city. One that is needed soon took 20 ms of each frame and one within 40 m 250, however
// little was left to do: now what gets it done in the time there is, twice over. edge: seconds until one stands at its edge.
// B1982, second time: a picture that is late already (over LATE ms, up to TINY: a phone's go on as above) gives a build in no hurry
// THIN ms, not a tenth of itself: on a console it was 5 ms of each 38 ms picture of a drive. What is needed in time gets more by `due`.
// B1982, third time: no picture is held up for a tile, however much it is needed: a missing one under the player was built whole in
// one picture (350 ms on a console), a warp's first ones in 30 ms of each, and one in a hurry took up to 60. Now a tile at most
// takes MOST ms of a picture, and the one that is stood on ON ms: it is there some tenths of a second later, and the game goes on
// meanwhile. A phone whose pictures take over TINY ms goes on as above, or its streets would never be there in time.
// B1982, fourth time: when a tile's data comes late, so that it would not stand in time at that, the one ahead gets up to HURRY ms of
// a picture: at 25 m/s, on a machine with 32 ms of other work, one stood without a street for up to 1.1 s. took: what the build has taken
// of a picture of late: only a machine that is slow without it goes on as a phone does. A console at 35 ms and 16 of the build
// was one, and had a whole tile in one picture again.
// B1982, fifth time: the build comes last in a picture, when it is known what all the rest has taken of it (main.js). share: the room that
// leaves (roomIn()). One in no hurry takes no more than that, and nothing of a picture that is full; what is needed in time is not asked.
// GOAL: ms of a picture for everything; what the browser does itself and the garbage come on top. A machine that is over it in most of its pictures
// builds in the lighter ones. LEAST: not worth beginning with less. WAIT: pictures it goes without at the most.
export const GOAL=13.5,LEAST=.5,WAIT=6
export function roomIn(spent,others,pace){
  const left=Math.min(8,GOAL-spent)
  if(others<GOAL-1.5)return Math.max(0,left)
  const give=Math.max(THIN,pace>33?Math.min(100,pace)*.1:0)*.6 // fills the light ones up to a little over the usual, so that no picture stands out
  return Math.max(0,left,Math.min(Math.max(8,pace*.15),others+give-spent))
}
export const LATE=17.5,TINY=50,THIN=1.5,MOST=12,ON=16,HURRY=24
export const FRAME=16.6
export const spareIn=others=>FRAME-.6-others
export function allowance({under,on=under,soon,rushing,first,built,doors,air,aloft,pace=16,left=0,eta=Infinity,edge=Infinity,spare=Infinity,took=0,cap,share=Infinity}){
  if(air&&!rushing)return (soon?8:4)-(doors?SHARE:0)
  const slow=pace-took>TINY
  // B2154: the middle level is there instead of what is missing: what the picture has room for, or what gets the next one done before it is reached.
  if(aloft&&!rushing){
    const due=eta<Infinity?left/(Math.max(.1,eta)*1000)*pace*1.4:0
    return Math.min(slow?60:8,Math.max(share<Infinity?share:4,due,slow?Math.min(100,pace)*.1:0))
  }
  if(under&&(on||rushing))return on?(slow||rushing?Infinity:ON):250
  if(under){
    const need=edge<Infinity?left/(Math.max(.1,edge)*1000)*pace:0
    return slow?Math.min(250,Math.max(edge<Infinity?12:30,need*2)):Math.max(Math.min(ON,Math.max(12,need*2)),Math.min(HURRY,need*1.25))
  }
  if(rushing)return 250 // B1836: behind the loading screen a frame may take long; 40 ms left the builder idle most of the time
  if(first)return slow?30:MOST
  const need=eta<Infinity?left/(eta*1000)*pace:0,due=Math.max(Math.min(slow?60:MOST,need*1.4),slow||edge===Infinity?0:Math.min(HURRY,left/(Math.max(.1,edge)*1000)*pace*1.25))
  if(cap!==undefined)return Math.max(cap,soon?8:3,due)
  const thin=pace>LATE&&pace<=TINY&&built>=4
  // `due` has one wanted soon there in time; where there is no way to reckon by, it gets twice as much of a full picture.
  if(soon)return Math.max(share<Infinity&&eta<Infinity?THIN:thin?THIN*2:4,Math.min(8,share<Infinity?share:spare),due)
  // With the room known a picture that has some makes good for those that had none.
  if(share<Infinity)return Math.max(Math.min(Math.max((built<4?8:4)-(doors?SHARE:0),pace>33?Math.min(100,pace)*.15:0),share),due,eta<Infinity?THIN:0)
  if(thin)return Math.max(THIN,due)
  return Math.max(Math.min((built<4?8:3)-(doors?SHARE:0),Math.max(2,spare)),pace>33?Math.min(100,pace)*.1:0,due)
}
// B1982, sixth time: what a picture gives the tiles in all, whatever allowance() finds they need: PICTURE ms with their upkeep (city.js
// update()) and everything the build has had of it already (used). On the way down from the air the nearest tiles are always late, and each
// of the ways to hurry (the street ahead, the tile near by, the one stood on) held up picture after picture: the city comes a little
// later instead. UNDER where the one stood on is missing, MOST where there is no city yet, PHONE on a machine whose pictures are slow by
// themselves. Behind the loading screen as before: nobody sees a picture there.
export const PICTURE=6,UNDER=8,PHONE=60
export const isSlow=(pace,took=0)=>pace-took>TINY
export function within(budget,{used=0,rushing=false,settled=true,slow=false,on=false}={}){
  if(rushing||!(budget>0))return budget
  return Math.min(budget,Math.max(THIN,(slow?PHONE:!settled?MOST:on?UNDER:PICTURE)-used))
}
// The ms a picture takes here, from the last ones. One long one (a collection, a first drawing) is not a slow machine: a few of them on the way
// down made one of a console, and a tile was built whole in one picture. A machine that is slow all the time is known in half a second.
export const paceOf=(pace,took)=>pace+(Math.min(250,pace*1.5,took)-pace)*.1
