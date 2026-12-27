// B1837: whether a thing may be drawn with a shader program now, or waits a moment (patient.js). Pure, so node tests can ask.
// A program is asked for its uniforms the first time something is drawn with it, and the graphics driver answers only
// once it has built the program and done everything queued before the question. So nobody asks before `quiet` ms have
// passed since it was made, the questions of all waiting programs come together in one frame, `apart` ms after the last
// such frame at the earliest (only the first of a row waits), and `late` ms after the first time it was wanted it is
// drawn whatever it costs. Making a program takes time too (its text goes to the graphics process, 5 to 20 ms when that
// is busy), so a frame makes `most` new ones for things not drawn before.
export const quiet=300,apart=250,late=20000,most=3
// B1982: the first question to a program waits for everything the driver has queued (10 to 40 ms), the next ones right after it for
// next to nothing. So the one that has to be asked is followed by the others that are built and would each have had a wait of its own
// in a later frame. waiting: a Set of {q,made,ask()}; for at most ms, by the clock.
export function row(waiting,ms=3,clock=()=>performance.now()){
  const from=clock();let n=0
  for(const w of waiting){
    const now=clock()
    if(now-from>=ms)break
    if(!w.q.program){waiting.delete(w);continue}
    if(now-w.made<quiet||!w.q.isReady())continue
    w.ask();n++
  }
  return n
}
// on: false behind the loading screen (loading.js), where the picture waits for its programs instead: nobody sees it.
export const patience={on:true}
// What of a thing decides the program its shadow is drawn with: three.js makes a depth material's program anew when the
// next thing it draws differs from the last in one of these.
export const shadeKind=(o,g)=>(o.isInstancedMesh?1:0)|(o.isSkinnedMesh?2:0)|(o.isBatchedMesh?4:0)|(o.instanceColor?8:0)|(g?.attributes.color?.itemSize===4?16:0)|(g?.attributes.tangent?32:0)|(g?.morphAttributes.position?.length||0)<<6
// The frames in which questions are asked. frame: any number that differs from frame to frame.
export function gate(){
  let last=-Infinity,open=null
  return {
    // made: when the program was made; wanted: when it was first asked for; ready(): asks the driver. True to draw with it now.
    may(made,wanted,ready,frame,now){
      if(now-made<quiet)return false
      if(open!==frame){
        if(now-last<apart)return false
        open=frame;last=now
      }
      return now-wanted>=late||ready()
    },
  }
}
