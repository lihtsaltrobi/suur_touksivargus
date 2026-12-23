// B1821: which vehicle a departure of a line is drawn as, and where its doors and wheels are. A line's mode says what it is
// for the rules (1 bus, 2 trolleybus, 4 tram, 8 coach, 16 and 32 trains); two of them have more than one body: on the
// busiest bus lines an 18 m bus with a joint drives ('long'), and every other tram is an old one of two sections ('old').
// Pure and from the line and the departure alone, so every browser and the server (state.mjs standOf, transit-plan.mjs)
// agree on it.
export const gap=.4 // between two sections
// The lines of the long buses: those through the big housing areas of Tallinn (Tartu has no lines of these numbers).
export const longLines=new Set(['40','42','48','60','67'])
export const isLong=r=>r.mode===1&&longLines.has(String(r.ref))
export function bodyOf(r,k=0){
  if(r.mode===4)return ((r.index??0)+(+k||0))%2?'old':4
  return isLong(r)?'long':r.mode
}
// length: of a section, sections, side: how far right of the line it keeps, doors: of each section, metres from its middle,
// back positive (as in the cabins, buswalk-rules.js), axles: of each section too, [z, whether it steers].
export const shapes={
  1:{length:12,sections:1,side:1.75,doors:[[-4.61,0,4.61]],axles:[[[-3.3,true],[2.5]]]},
  2:{length:12,sections:1,side:1.75,doors:[[-4.61,0,4.61]],axles:[[[-3.3,true],[2.5]]]},
  long:{length:8.8,sections:2,side:1.75,doors:[[-3,.55],[-2.3,3]],axles:[[[-1.7,true],[2.9]],[[.95]]]},
  4:{length:9.6,sections:3,side:0,doors:[[-2.45,2.7],[-2.6,2.6],[-2.7,2.45]]},
  old:{length:8.9,sections:2,side:0,doors:[[-2.35,2.3],[-2.3,2.35]]},
  8:{length:13.6,sections:1,side:1.75,doors:[[-5.6]],axles:[[[-4.1,true],[3.5],[4.75]]]}
}
// Metres from the front of a vehicle to its rear.
export const bulk=q=>q.sections*q.length+(q.sections-1)*gap
export const shapeOf=(r,k=0)=>shapes[bodyOf(r,k)]||shapes[1]
