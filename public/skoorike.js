// B1589: Skoorike.ee on the Industry62 office computer, a made-up rating site in 2005 web style (rob #21109).
// The rules, profiles and lines are in skoorike-rules.js; this draws the pages inside the game's panel.
// Kept per identity on the server (B1622, progress.js; this browser's copy was 'skoorike:'+name).
import {site,slogan,profiles,average,rate,top,nextProfile,duel,pick,visit,ownAverage,readSave,avatar} from './skoorike-rules.js'
import {progress} from './progress.js'

const css={
  page:'background:#fff;color:#222;font:12px/1.35 Verdana,Tahoma,Arial,sans-serif;border:2px outset #ccc;border-radius:0;text-align:left;max-width:560px;margin:0 auto',
  head:'background:linear-gradient(#ff8ac6,#d6006f);color:#fff;padding:6px 10px;font:bold 22px "Comic Sans MS","Comic Neue",cursive;text-shadow:2px 2px 0 #7a003f;letter-spacing:1px',
  slogan:'display:block;font:italic 10px Verdana,sans-serif;text-shadow:none;color:#ffe3f1;letter-spacing:0',
  nav:'background:#ffd5ea;border-bottom:1px solid #d6006f;padding:4px 8px;display:flex;gap:10px;flex-wrap:wrap',
  link:'all:unset;color:#0033cc;text-decoration:underline;cursor:pointer;font:bold 12px Verdana,sans-serif',
  body:'padding:8px 10px',
  card:'border:1px solid #e3a3c6;background:#fff7fb;padding:6px;display:flex;gap:8px;align-items:flex-start',
  btn:'all:unset;cursor:pointer;border:1px outset #b0b0b0;background:linear-gradient(#fff,#ddd);color:#000;font:bold 12px Verdana,sans-serif;padding:3px 7px;margin:2px;min-width:18px;text-align:center',
  small:'font-size:10px;color:#777',
  hot:'color:#ff0066;font-weight:bold',
}
function el(tag,parent,style,text){const e=document.createElement(tag);if(style)e.style.cssText=style;if(text!=null)e.textContent=text;parent?.append(e);return e}

function face(profile,parent,size=72){
  const c=el('canvas',parent,'width:'+size+'px;height:'+size+'px;image-rendering:pixelated;image-rendering:crisp-edges;border:1px solid #999;flex:none')
  c.width=c.height=12
  const g=c.getContext?.('2d'),px=avatar(profile)
  if(g)px.forEach((row,y)=>row.forEach((col,x)=>{g.fillStyle=col;g.fillRect(x,y,1,1)}))
  return c
}

// host: ui (the game's panel), toast, sound, name() the player's name, store (getItem/setItem; tests give their own).
// B1622: by default the identity's copy on the server (progress.js), offered as the storage this module reads.
const kept=name=>({getItem:()=>{const v=progress.get('skoorike',name());return v===undefined?null:JSON.stringify(v)},setItem:(k,t)=>progress.set('skoorike',name(),JSON.parse(t))})
export function skoorike({ui,toast,sound,name=()=>'',store=kept(name)}){
  let root,body,data=null,page='home',current=0,round=null,said=''
  const key=()=>'skoorike:'+(name()||'')
  const load=()=>{let t=null;try{t=store?.getItem(key())}catch{};data=readSave(t)}
  const save=()=>{try{store?.setItem(key(),JSON.stringify(data))}catch{}}

  function card(p,parent){
    const box=el('div',parent,css.card)
    face(p,box)
    const t=el('div',box)
    el('div',t,css.hot,p.nick)
    el('div',t,null,p.age+' a · '+p.town)
    el('div',t,'font-style:italic;margin:3px 0','„'+p.status+'“')
    const a=average(p,data.votes)
    el('div',t,css.small,'Keskmine '+a.avg.toFixed(2)+' · '+a.votes+' häält'+(data.votes[p.id]?' · sinu hinne '+data.votes[p.id]:''))
    return box
  }
  function draw(){
    body.replaceChildren()
    if(said)el('p',body,'background:#fffbcc;border:1px dashed #e0c000;padding:4px 6px;margin:0 0 8px',said)
    if(page==='home'){
      const mine=el('div',body,css.card)
      face({id:1,look:[0,(name().length||1)%7,(name().length+2)%7,1,(name().length)%5]},mine)
      const t=el('div',mine)
      el('div',t,css.hot,(name()||'külaline')+' (sina)')
      el('div',t,null,'Staatus: „sõidan tõuksiga, hinda ausalt“')
      const avg=ownAverage(data.own)
      el('div',t,css.small,avg==null?'Sind pole veel keegi hinnanud.':'Sinu keskmine '+avg.toFixed(2)+' · '+data.own.votes+' häält')
      for(const v of data.own.last)el('div',t,css.small,v.who+' pani '+v.score+': '+v.line)
      el('p',body,null,'Tere tulemast! Hinda teisi 1–10 või mängi VV-d: kaks profiili, vali välja parem. Kõik profiilid on väljamõeldud.')
      if(data.best)el('p',body,css.small,'Sinu pikim VV seeria: '+data.best)
      el('marquee',body,'color:#d6006f;font-weight:bold','*** UUS! Nüüd ka VV! *** Kommenteeri viisakalt *** Ära jaga oma MSN-i võõrastele ***')
    }else if(page==='rate'){
      const p=profiles[current]
      card(p,body)
      const row=el('div',body,'margin-top:6px;display:flex;flex-wrap:wrap')
      for(let s=1;s<=10;s++){const b=el('button',row,css.btn,String(s));b.dataset.score=s;b.onclick=()=>score(s)}
      const skip=el('button',body,css.link,'Järgmine profiil »');skip.onclick=()=>{said='';current=nextProfile(data.votes,current);draw()}
    }else if(page==='vv'){
      el('p',body,'margin:0 0 6px;font-weight:bold','VV · vali välja! Kumb jääb?'+(round.streak>1?' ('+profiles[round.winner].nick+' '+round.streak+' järjest)':''))
      const pair=el('div',body,'display:grid;grid-template-columns:1fr 1fr;gap:6px')
      for(const side of ['left','right']){
        const col=el('div',pair)
        card(profiles[round[side]],col).style.flexDirection='column'
        const b=el('button',col,css.btn+';display:block;margin-top:4px','See! »');b.dataset.side=side;b.onclick=()=>choose(side)
      }
    }else if(page==='top'){
      el('p',body,'margin:0 0 6px;font-weight:bold','TOP 5 · nädala kuumimad')
      top(data.votes).forEach((r,i)=>{const line=el('div',body,'display:flex;gap:6px;align-items:center;margin:3px 0');el('b',line,null,(i+1)+'.');face(r.p,line,28);el('span',line,css.hot,r.p.nick);el('span',line,css.small,r.avg.toFixed(2))})
    }
  }
  function go(to){
    said='';page=to
    if(to==='rate')current=nextProfile(data.votes,-1)
    if(to==='vv')round=duel()
    draw()
  }
  function score(s){
    const r=rate(data.votes,current,s)
    if(!r.said)return
    data.votes=r.votes;save();sound?.ping?.()
    said=r.said;current=nextProfile(data.votes,current);draw()
  }
  function choose(side){
    if(page!=='vv'||!round)return null
    const r=pick(round,side)
    if(!r.said)return null
    round=r.round;said=r.said
    if(round.streak>data.best){data.best=round.streak;save()}
    sound?.blip?.();draw();return r
  }
  function build(){
    root=el('div',null,css.page);root.id='skoorike';root.lang='et'
    const h=el('div',root,css.head,site);el('span',h,css.slogan,slogan)
    const nav=el('div',root,css.nav)
    for(const [to,label] of [['home','Minu profiil'],['rate','Hinda'],['vv','VV'],['top','TOP']]){const a=el('button',nav,css.link,label);a.dataset.page=to;a.onclick=()=>go(to)}
    body=el('div',root,css.body)
    el('div',root,css.small+';padding:4px 10px;border-top:1px solid #eee;text-align:center','© 2005 '+site+' · parim vaates 800×600 · Internet Explorer 6')
  }
  function open(to='home'){
    load()
    const v=visit(data.own)
    if(v.visitor){data.own=v.own;save();toast?.(site+': '+v.visitor.who+' pani sulle '+v.visitor.score+' · '+v.visitor.line)}
    build();go(to)
    ui.choose(site,root,[['Sulge',()=>{}]])
  }
  return {open,go,score,choose,get page(){return page},get round(){return round},get data(){return data},get said(){return said},get current(){return current}}
}
