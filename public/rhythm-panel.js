// The panel of falling notes with its four lanes, and the pads for playing freely.
const tint=['#ff6b5e','#ffce36','#4fd08a','#5ab8ff'],font=(weight,size)=>weight+' '+size+'px DM, sans-serif'
// tap(share) gets how far from the left a finger came down, from 0 to 1. now() is in seconds.
export function rhythmPanel(id,tap,now){
  const c=document.createElement('canvas'),x=c.getContext('2d'),narrow=innerWidth<760,low=innerHeight<500
  c.id=id;c.width=520;c.height=420
  // On the right, clear of the player. Lower on an upright phone, smaller on one lying down.
  c.style.cssText='position:fixed;right:'+(narrow?10:20)+'px;top:'+(narrow?150:low?108:120)+'px;height:'+(narrow?'230px':low?'40vh':'min(300px,50vh)')+';border-radius:12px;background:#111a2ae6;display:none;z-index:5;touch-action:none'
  c.onpointerdown=e=>{e.preventDefault();const r=c.getBoundingClientRect();tap(Math.max(0,Math.min(.999,(e.clientX-r.left)/r.width)))}
  document.body.append(c)
  const W=c.width,H=c.height,lit={},head=(title,lines)=>{
    x.clearRect(0,0,W,H);x.textAlign='center';x.textBaseline='middle'
    x.fillStyle='#fff';x.font=font(700,34);x.fillText(title,W/2,46,W-24);x.font=font(500,24);x.fillStyle='#c5d0e0'
    lines.forEach((l,i)=>x.fillText(l,W/2,96+i*36,W-24))
  }
  return {
    light:i=>{lit[i]=now()},lit:i=>now()-(lit[i]??-9),
    hide(){c.style.display='none'},remove(){c.remove()},
    // Between songs: a heading, a few lines and n pads that play on their own.
    pads(title,lines,n,names=[]){
      c.style.display='block';head(title,lines);const cw=W/(n||1)
      for(let i=0;i<n;i++){
        const on=now()-(lit[i]??-9)<.16;x.fillStyle=on?'#ffffff':tint[i%4];x.globalAlpha=on?1:.85
        x.beginPath();x.roundRect(i*cw+5,190,cw-10,200,10);x.fill();x.globalAlpha=1
        x.fillStyle='#111a2a';x.font=font(800,40);x.fillText(i+1,i*cw+cw/2,320);if(names[i]){x.font=font(700,20);x.fillText(names[i],i*cw+cw/2,240,cw-16)}
      }
    },
    // During a song: the notes of run r fall so that they reach the marks on time. label(press) names one.
    fall(r,t,left,{label,names=[]}={}){
      c.style.display='block';x.clearRect(0,0,W,H);x.textAlign='center';x.textBaseline='middle'
      const cw=W/4,bottom=H-74,ahead=1.7
      for(let i=0;i<4;i++){
        x.fillStyle=i%2?'#1a2538':'#162033';x.fillRect(i*cw,0,cw,H)
        x.strokeStyle=tint[i];x.lineWidth=now()-(lit[i]??-9)<.12?8:4;x.beginPath();x.roundRect(i*cw+12,bottom-18,cw-24,36,12);x.stroke()
        x.fillStyle=tint[i];x.font=font(800,names[i]?24:30);x.fillText(i+1+(names[i]?' '+names[i]:''),i*cw+cw/2,H-28,cw-12)
      }
      if(r)for(let i=r.next;i<r.chart.length&&r.chart[i].at<t+ahead;i++){
        if(r.marks[i])continue
        const n=r.chart[i],y=bottom-(n.at-t)/ahead*bottom
        x.fillStyle=tint[n.lane];x.beginPath();x.roundRect(n.lane*cw+16,y-13,cw-32,26,10);x.fill()
        if(label){x.fillStyle='#111a2a';x.font=font(800,22);x.fillText(label(n),n.lane*cw+cw/2,y+1)}
      }
      x.fillStyle='#fff'
      if(t<0){x.font=font(800,64);x.fillText(Math.ceil(-t),W/2,H/2-40);return}
      if(!r)return
      x.font=font(700,26);x.textAlign='left';x.fillText('Jada '+r.streak,12,24);x.textAlign='right';x.fillText(left+' s',W-12,24)
      if(r.word&&now()-r.said<.5){x.textAlign='center';x.font=font(800,36);x.fillText(r.word,W/2,70)}
    }
  }
}
