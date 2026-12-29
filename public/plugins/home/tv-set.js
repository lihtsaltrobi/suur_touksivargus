// B2077: what a television at home shows (use-rules.js channels), drawn by the game itself on a small canvas: the news of Tõuksi
// Tõde as they are in the phone (news.js), the series Mullijaht out of its own lines (tv-rules.js) and the clips of Vilks
// (vilks-art.js). Everything goes by the server's clock, so all in the room see the same picture. Fetched with the first
// television that is switched on; nothing is drawn while nobody is near.
import {paper,filler} from '../../news-rules.js'
import {show,crew,lines,interview,pick} from '../../tv-rules.js'
import {clips,makers} from '../../vilks-clips.js'

export const W=512,H=288
const font=(px,w=800)=>w+' '+px+'px DM, Arial',{sin,floor,abs}=Math
let stories=null,asked=0
function load(now){
  if(asked&&now-asked<120000)return
  asked=now
  fetch('/news').then(r=>r.ok?r.json():null).then(o=>{if(Array.isArray(o?.items))stories=o.items.filter(i=>typeof i.headline==='string').sort((a,b)=>b.id-a.id).slice(0,8)}).catch(()=>{})
}
// Words in lines of at most w, at most n of them; answers where the next line would stand.
function wrap(c,text,x,y,w,step,n=3){
  let line='',i=0
  for(const word of String(text).split(' ')){
    const next=line?line+' '+word:word
    if(line&&c.measureText(next).width>w){
      if(++i===n){c.fillText(line.slice(0,-1)+'…',x,y);return y+step}
      c.fillText(line,x,y);y+=step;line=word
    }else line=next
  }
  c.fillText(line,x,y);return y+step
}
const blob=(c,col,x,y,rx,ry=rx)=>{c.fillStyle=col;c.beginPath();c.ellipse(x,y,rx,ry,0,0,7);c.fill()}
// Somebody from the chest up: x, y the chin; talks: the mouth moves; t in seconds.
function person(c,x,y,s,{coat,hair,skin='#ffcf9f',long=false},talks,t){
  const nod=talks?sin(t*5)*2*s:0
  if(long)blob(c,hair,x,y-24*s+nod,34*s,44*s)
  c.fillStyle=coat;c.beginPath();c.roundRect(x-52*s,y+8*s,104*s,130*s,26*s);c.fill()
  c.fillStyle=skin;c.fillRect(x-11*s,y-10*s,22*s,24*s)
  blob(c,skin,x,y-28*s+nod,27*s,32*s)
  c.fillStyle=hair;c.beginPath();c.ellipse(x,y-46*s+nod,29*s,20*s,0,Math.PI,0);c.fill()
  const wink=t%3.7<.12
  for(const d of [-1,1]){c.fillStyle='#1c2029';c.fillRect(x+d*11*s-2.5*s,y-32*s+nod,5*s,wink?1.5*s:7*s)}
  blob(c,'#8a2f36',x,y-12*s+nod,8*s,talks?(1.5+3.5*abs(sin(t*9)))*s:1.6*s)
}
function newsroom(c,t,ms){
  load(ms)
  const list=stories?.length?stories:filler.map(([section,headline,body])=>({section,headline,body})),n=list.length,i=floor(t/9)%n,q=list[i],u=t%9
  const g=c.createLinearGradient(0,0,0,H);g.addColorStop(0,'#12356b');g.addColorStop(1,'#0b1c3d');c.fillStyle=g;c.fillRect(0,0,W,H)
  c.fillStyle='#ffffff14';for(let k=0;k<7;k++)c.fillRect(((k*90+t*12)%(W+80))-80,0,34,H)
  person(c,96,150,1.05,{coat:'#8f2430',hair:'#4a2f22',long:true},u>.4&&u<8,t)
  c.fillStyle='#e6b23a';c.fillRect(0,214,190,7);c.fillStyle='#20304f';c.fillRect(0,221,190,40)
  c.fillStyle='#fff';c.fillRect(196,34,W-214,172);c.fillStyle='#c9302f';c.fillRect(196,34,W-214,28)
  c.fillStyle='#fff';c.font=font(17);c.textBaseline='middle';c.textAlign='left';c.fillText((q.section||'Linn').toUpperCase(),206,49)
  c.fillStyle='#172233';c.font=font(21);c.textBaseline='alphabetic';const y=wrap(c,q.headline,206,88,W-236,25,4)
  if(q.body&&y<176){c.font=font(14,500);wrap(c,q.body,206,y,W-236,17,floor((206-y)/17)+1)}
  c.fillStyle='#e6b23a';c.fillRect(0,261,W,27);c.fillStyle='#172233';c.font=font(16);c.fillText(paper.name,10,280)
  // The other headlines, one after the other: words that run would leave a trail in the smoothed picture.
  let next=list[(i+1+floor(t/4.5))%n].headline;c.font=font(15,600);if(c.measureText(next).width>W-130){while(next&&c.measureText(next+'…').width>W-130)next=next.slice(0,-1);next=next.trimEnd()+'…'}
  c.fillText(next,116,280)
}
// An episode is one way through the interview, a line in four seconds.
const guests=[{coat:'#3f729b',hair:'#8f8a86'},{coat:'#5d8a3a',hair:'#2b2f38',skin:'#e0a878'},{coat:'#e0a63a',hair:'#b8622a',long:true},{coat:'#5a2f8f',hair:'#e9d3a0'},{coat:'#4a5060',hair:'#4a2f22',skin:'#c98a5a'}]
const episodes=new Map(),LINE=4
function episode(n){
  if(!episodes.has(n)){
    const out=[[0,'']];let id=interview.start,k=n
    while(id!=='end'){const q=interview[id],a=q.answers[k%q.answers.length];k=k*7+3;out.push([1,q.ask],[2,a.label],[1,a.reply]);id=a.next}
    out.push([2,pick(lines.answer,n)],[1,lines.end]);if(episodes.size>8)episodes.clear();episodes.set(n,out)
  }
  return episodes.get(n)
}
function series(c,t){
  let n=0,u=t%3600
  while(u>=episode(n).length*LINE){u-=episode(n).length*LINE;n++}
  const said=episode(n),[who,text]=said[floor(u/LINE)],v=u%LINE,talks=v<LINE-.8
  c.fillStyle='#a9d8f2';c.fillRect(0,0,W,H);c.fillStyle='#e9dcc6';c.fillRect(0,40,W,170);c.fillStyle='#8f9aa4';c.fillRect(0,210,W,78)
  for(let i=0;i<6;i++){c.fillStyle='#5a7f9b';c.fillRect(24+i*84,62,48,60);c.fillStyle='#ffffff55';c.fillRect(24+i*84,62,20,60)}
  c.fillStyle='#2f7a48';c.fillRect(150,132,210,24);c.fillStyle='#fff';c.font=font(16);c.textAlign='center';c.textBaseline='middle';c.fillText('TERVISEKASSA',255,145)
  for(let i=0;i<14;i++){const h=(t*28+i*41)%H;c.strokeStyle='#ffffffb0';c.lineWidth=2;c.beginPath();c.arc((i*97)%W+sin(t+i)*8,H-h,4+i%4*2,0,7);c.stroke()}
  if(!who){
    c.fillStyle='#ff3f8e';c.fillRect(0,84,W,112);c.fillStyle='#fff';c.font=font(54);c.fillText(show.name.toUpperCase(),W/2,132)
    c.font=font(18,600);c.fillText(show.channel+' · '+(n+1)+'. osa · '+crew.reporter.name,W/2,174);return
  }
  person(c,150,168,1.25,{coat:'#d8343a',hair:'#b8622a',long:true},who===1&&talks,t);person(c,368,168,1.25,guests[n%guests.length],who===2&&talks,t+1)
  c.strokeStyle='#1d1f24';c.lineWidth=9;const mx=who===1?186:326;c.beginPath();c.moveTo(214,262);c.lineTo(mx,186);c.stroke();blob(c,'#2b2e35',mx,180,11,13);c.fillStyle='#ff3f8e';c.fillRect(mx+(who===1?2:-20),192,18,14)
  c.font=font(18);c.textBaseline='alphabetic'
  const wide=460,rows=Math.min(3,Math.ceil(c.measureText(text).width/(wide-34)));c.fillStyle='#172233e0';c.fillRect((W-wide)/2,H-14-rows*22,wide,rows*22+10);c.fillStyle=who===1?'#fff':'#ffe08a';wrap(c,text,W/2,H+3-rows*22,wide-24,22,3)
  c.fillStyle='#ff3f8e';c.fillRect(W-96,10,86,22);c.fillStyle='#fff';c.font=font(13);c.textBaseline='middle';c.fillText(show.name,W-53,22)
}
// The clips one after another, always in the same order; the phone's app has the first right to the renderer.
let art=null,busy=false,loaded='',said=null,round=0
for(const q of clips)round+=q.secs
function vilks(c,t,phone){
  let u=t%round,i=0;while(u>=clips[i].secs){u-=clips[i].secs;i++}
  const q=clips[i]
  c.fillStyle='#14161c';c.fillRect(0,0,W,H)
  c.fillStyle='#fff';c.textAlign='left';c.textBaseline='alphabetic';c.font=font(26);c.fillText('Vilks',18,40);c.font=font(14,600);c.fillStyle='#ffca28';c.fillText('@'+makers[q.by],18,74);c.fillStyle='#fff';c.font=font(15,500);wrap(c,q.cap,18,98,150,19,8)
  if(phone){loaded='';return}
  if(!art){if(!busy){busy=true;import('../../vilks-art.js').then(async a=>{const v=a.borrow();if(!v)return;a.size(243,432);a.load({script:clips[0]});await a.compile();art=a}).catch(e=>console.warn('tv',e?.message||e))}return}
  const from=art.borrow();if(!from)return
  if(loaded!==q.id||!art.facts().loaded){loaded=q.id;art.size(243,432);said=art.load({script:q}).said}
  art.draw(u);c.drawImage(from,175,0,162,H)
  let text='';for(const s of said)if(s.t<=u)text=s.text
  if(text){c.font=font(19);c.fillStyle='#ffe08a';wrap(c,text,350,130,150,24,6)}
}
export function draw(c,channel,t,ms,phone){
  c.setTransform(1,0,0,1,0,0);c.textAlign='left'
  if(channel===1)newsroom(c,t,ms);else if(channel===2)series(c,t);else vilks(c,t,phone)
}
export function close(){if(art){art.giveBack();loaded=''}}
