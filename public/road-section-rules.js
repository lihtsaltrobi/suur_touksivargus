// B2448: what a road is made of across: its asphalt or gravel, the lines on it, the gravel beside it and the ditch. One table for all that ask;
// nothing sets its own. The server knows each road of Estonia by its kind and its real width (server/road-sections.mjs, out of ETAK) and sends
// way.sec; here that becomes metres. Measures and their sources: docs/road-section.md. Pure.

// way.sec: the kind of road. 0 or none: a town's street, where all stays as it was.
export const MAIN=1,SECOND=2,SIDE=3,LOCAL=4,RAMP=5
// A middle line from this width of the asphalt on (OT_018_J1 2023, III 1.2.2: below 7.0 m only the edges are painted).
export const LINED=7
// The middle line: a dash of `long` metres each `every` (921: the gap three times the dash); none on a piece shorter than `least`.
export const DASH={long:3,every:12,least:4}
// Whether a road has a line down its middle.
export const centred=way=>!way.sec||way.width>=LINED

// A lane by the width of the asphalt (OT_018_J1 table III-1.3a, KT 025 J13 tables 3 and 4); what is left is paved shoulder, past the edge's line.
const lane=w=>w>=10?3.75:w>=9?3.5:w>=8?3.25:w>=7?3:w/2-.5
// The gravel beside the asphalt, by kind: KT 025 J13's extra shoulder is .5 m at least, and a highway's wide enough to stop on.
const BESIDE={[MAIN]:1,[SECOND]:.9,[SIDE]:.7,[LOCAL]:.5,[RAMP]:.75}
export const SOLID=1,BROKEN=2
// The edge's line where it is broken (921a): `long` metres each `every`.
export const EDGE={long:1,every:3,width:.15}
// What a road is across, each side from its middle outwards, in metres:
//   half      the asphalt or gravel one drives on
//   edge      where the edge's line lies from the middle, line: SOLID, BROKEN or 0 for none
//   shoulder  the gravel past the asphalt (none on a gravel road: that is all gravel)
// paved: whether it is asphalt (road-surface.js). null for a town's street.
export function sectionOf(way,paved=true){
  const {sec,width}=way;if(!sec)return null
  const half=width/2,many=way.oneway?width>=6:way.lanes>2
  const line=!paved||sec===LOCAL||width<6?0:sec===MAIN||sec===RAMP?SOLID:BROKEN
  return {sec,half,line,edge:many?half-.5:Math.min(half-.3,lane(width)),shoulder:paved?BESIDE[sec]:0}
}

// A ditch by the kind of road: its depth under the land, the metres of its inner slope, its bottom and its outer slope (KT 025, norm 2.9: 1:3 to
// the road on a main one, 1:2 on the rest, 1:1.5 away from it), and the pipe under a drive. One that no map knows is a shallow dip in the grass.
const DITCH={[MAIN]:[.95,.6,.25],[SECOND]:[.8,.5,.25],[SIDE]:[.7,.45,.2],[LOCAL]:[.55,.4,.2]},DIP={depth:.3,bottom:.8}
// The ditch on one side of a road (-1 right, +1 left of its line): from where, metres from the road's middle, or null. way.sides is what
// the national map has (server/road-sections.mjs).
export function ditchOf(way,side,paved=true){
  const d=DITCH[way.sec];if(!d||way.width<5)return null
  const mapped=(way.sides?.[side>0?0:1]||0)>0;if(!mapped&&way.sec===LOCAL)return null
  const depth=mapped?d[0]:DIP.depth,bottom=mapped?d[1]:DIP.bottom,slope=depth*(way.sec===MAIN?3:mapped?2.2:3.5),back=depth*(mapped?1.6:3)
  return {depth,bottom,slope,back,wide:slope+bottom+back,from:way.width/2+(paved?BESIDE[way.sec]:0)+.35,pipe:d[2],wet:mapped}
}
