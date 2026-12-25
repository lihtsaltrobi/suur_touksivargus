// B1999: a chapter's times, for Node and the page alike: where each shot begins and when each line is heard.
export function plan(chapter){
  let at=0;const shots=chapter.shots.map(q=>{const o={...q,at};at+=q.secs;return o})
  return {shots,total:at,when:n=>{const q=shots.find(q=>q.name===n);if(!q)throw Error('no shot '+n);return q.at}}
}
// Every line with its time in the chapter (at) and in the shot whose picture it belongs to (from). voices: {id:{secs}}. A line that runs on over
// a cut is given again for the shots after it, from being negative there, so that whoever speaks goes on gesturing.
export function spoken(chapter,voices={}){
  const {shots}=plan(chapter),out=[]
  for(const [i,q] of shots.entries())for(const [id,from,o={}] of q.say||[]){
    const l=chapter.lines[id];if(!l)throw Error('no line '+id)
    const dur=voices[id]?.secs??1+l.text.length*.065,mouth=voices[id]?.mouth
    out.push({id,...l,...o,mouth,shot:q.name,from,dur,at:q.at+from,first:true})
    for(let k=i+1,t=q.at+from+dur;k<shots.length&&shots[k].at<t;k++)out.push({id,...l,...o,mouth,shot:shots[k].name,from:q.at+from-shots[k].at,dur,at:q.at+from})
  }
  return out
}
// The mouth of a line u seconds into it: how open (0..1) and how wide (1) or round (-1), between the fifty marks a second of
// voice.py. null: this line has no marks, or is not being said.
export function mouthAt(l,u){
  if(!l.mouth||u<0||u>l.dur)return null
  const {hz,open,wide}=l.mouth,at=u*hz,i=Math.floor(at),k=at-i,v=q=>((q[i]??0)*(1-k)+(q[i+1]??0)*k)/99
  return {open:v(open),wide:v(wide)}
}
