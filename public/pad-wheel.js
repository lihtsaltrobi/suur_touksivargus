// B2140: the wheel of what has no button (pad-wheel-rules.js), over the running game: nothing stops. Built at its first use;
// its words are written when it opens or turns a page, and nothing is done in a frame in which the stick rests.
import {pages,onPage,place,pointed,step} from './pad-wheel-rules.js'
import {B,mark} from './pad-buttons.js'
import {show as onScreen} from './screen.js'
let box=null,ring=null,middle=null,foot=null,rows=[],page=0,on=-1,xbox=true
export const wheel={get open(){return !!box&&!box.hidden},get rows(){return rows},get on(){return on},get page(){return page}}
function build(){
  box=document.createElement('div');box.id='padwheel';box.lang='et';box.hidden=true;box.setAttribute('role','menu')
  ring=document.createElement('div');middle=document.createElement('p');foot=document.createElement('small');middle.setAttribute('aria-live','polite')
  box.append(ring,middle,foot);onScreen(box,'window')
}
function light(i){
  on=i;for(let k=0;k<ring.children.length;k++)ring.children[k].classList.toggle('on',k===i)
  middle.textContent=i<0?'Vali':onPage(rows,page)[i].label
}
function draw(){
  const list=onPage(rows,page)
  ring.replaceChildren(...list.map((r,i)=>{const e=document.createElement('span'),q=place(i,list.length);e.textContent=r.label;e.style.left=50+q.x*38+'%';e.style.top=50+q.y*40+'%';return e}))
  const m=i=>mark(i,xbox),n=pages(rows)
  foot.textContent='Lahti lastes tehakse · '+m(B.circle)+' ei tee midagi'+(n>1?' · '+m(B.r1)+' '+(page+1)+'/'+n:'')
  light(-1)
}
export function show(list,x){if(!list.length)return false;if(!box)build();rows=list;page=0;xbox=x;draw();box.hidden=false;return true}
export function point(x,y){const n=ring.children.length,i=pointed(x,y,n);if(i>=0&&i!==on)light(i)}
export const turn=by=>{light(step(on,by,ring.children.length))}
export function flip(by){const n=pages(rows);if(n<2)return;page=(page+by+n)%n;draw()}
// Shuts it and gives the row that was chosen, or null.
export function shut(take){const r=take&&on>=0?onPage(rows,page)[on]:null;if(box)box.hidden=true;return r}
