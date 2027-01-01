// B2014: the words of the line and what E does in the kinds of work of mission-tricks.js. mission.js asks for them:
// t: {act(o): the wish to the server, m(): my number, near(list, r): the nearest place that is there, here(d): this part is still on}
import {shut} from './question.js'
import {sample} from './mission-cast.js'
import {SCOOTER,K,LED} from './mission-tricks.js'
import {V,TRICKS} from './mission-polite.js'
import {R} from './mission-snow.js'
import {aisleDoes} from './mission-tram-art.js'
import {firmDoes} from './mission-firm-art.js' // B2109
import {cleanDoes} from './mission-clean-art.js' // B2111
import {isleDoes} from './mission-isle-art.js' // B2394
import {seaDoes} from './mission-sea-art.js'
import {flockDoes} from './mission-flock-art.js'
import {maskDoes} from './mission-mask-art.js'
import {ristDoes} from './mission-rist-art.js'
import {lightsDoes} from './mission-lights-art.js'
import {cellarDoes} from './mission-cellar-art.js'
import {wakeDoes} from './mission-wake-art.js'
import {p,net,ui,distance,ask} from './game.js'
const secs=ms=>Math.max(0,Math.ceil(ms/1000))+' s'
const wide=(s,n)=>s.slice(0,n)
export function trickDoes(t){
  const spot={x:0,z:0}
  let was='',open=false
  function question(d,s,sudden){
    const n=s.n,a=d.asks[n];open=true
    if(sudden){const o=t.whose(a.who);if(o)t.face(o.position)}
    ui.choose(t.name(a.who),a.text,a.options.map((o,i)=>[o.text,()=>{if(t.here(d))t.act({do:'say',i,k:n})}]),{here:true,sudden,told:true}) // B2352: the talk says it aloud (mission-talk.js), from where they are
  }
  return {
    aisle:aisleDoes(t,ask),...firmDoes(t,ask),...cleanDoes(t,ask),...isleDoes(t,ask),...seaDoes(t,ask),...flockDoes(t,ask),...maskDoes(t,ask),...ristDoes(t),...lightsDoes(t),...cellarDoes(t,ask),...wakeDoes(t,ask),
    swap:{
      line(s,d){
        const left=d.want.slice(0,s.done.length).filter((_,i)=>!s.done[i]),holds=s.held.includes(t.m())
        return (s.by[t.m()]?'aku läheb sisse':(holds?'otsi ':'võta aku kaubiku juurest · otsi ')+wide(left,3).join(', ')+(left.length>3?' +'+(left.length-3):''))+(s.bad?' · valesid '+s.bad+'/'+s.most:'')
      },
      prompt(s,d){
        if(s.by[t.m()])return false
        const holds=s.held.includes(t.m())
        if(!holds&&distance(d.from)<=3)return ask('E','Võta täis aku',()=>t.act({do:'take'}))
        const i=t.near(d.items.map((o,i)=>{const k=d.want.indexOf(o.no);return s.done[k]||s.al[i]?null:o}),2.4)
        if(i<0)return false
        return holds?ask('E','Vaheta aku · '+d.items[i].no,()=>t.act({do:'swap',i})):ask('E',d.items[i].no+' · aku on kaubiku juures',()=>t.act({do:'swap',i}))
      }
    },
    blink:{
      line:s=>'kannatus '+Math.round((1-s.mood)*100)+'% · veel '+secs(s.end-net.now()),
      prompt(s,d){const i=t.near(s.on.map((on,i)=>on?d.spots[i]:null),K.reach);return i>=0&&ask('E',d.verb||'Tasa!',()=>t.act({do:'hush',i}))}
    },
    stray:{
      load:(s,m)=>s.by===m?.8:1,
      line:(s,d)=>s.by===t.m()?d.home||'vii ta kaubiku juurde':s.by?(d.name||'0471')+' on käes':s.mode==='flat'?(d.flat||'aku on tühi')+', võta kinni':s.mode==='stuck'?'ta ei tea, kuhu minna: võta kinni':(d.power||'aku')+' '+s.left+'%',
      prompt(s,d){
        const q=s.by?null:sample(SCOOTER,net.now(),0);if(!q)return false
        spot.x=q.x;spot.z=q.z
        return distance(spot)<=2.4&&ask('E',d.verb||'Võta 0471 lenksust',()=>t.act({do:'grab'}))
      }
    },
    haul:{line:(s,d)=>(s.in?'':(d.seat||'istu kaubikusse')+' · ')+(s.bad?'kukkus '+s.bad+'/'+s.most:'ära pidurda järsult')},
    hide:{
      load:(s,m)=>s.by===m?LED:1,
      line(s,d){return s.hot?(d.guard||'naaber')+' tuleb, vii ta silma alt ära':s.by===t.m()?(near0(d,p)?'siin saab peita':'vii ta varjust varju'):s.by?'pea neid jutuga kinni, kuni teine lükkab':s.bored===2?'0471 vilgub, rahusta ta':s.home?d.rest||'0471 on ukse taga esikus':s.in>=0?'peidus, '+d.spots[s.in].name:'0471 on kõigile näha'},
      prompt(s,d){
        const m=t.m()
        if(s.by===m){const i=t.near(d.spots,2.6);return ask('E',i>=0?'Peida siia: '+d.spots[i].name:'Pane 0471 seisma',()=>t.act({do:'lay'}))}
        spot.x=s.x;spot.z=s.z
        const by=!s.by&&distance(spot)<=2.4
        if(by&&s.bored===2)return ask('E','Rahusta 0471',()=>t.act({do:'calm'}))
        const now=net.now();let k=-1,l=3
        for(let i=0;i<s.shy.length;i++){if(s.shy[i]>now)continue;const q=sample(i,now,0);if(q&&distance(q)<l){l=distance(q);k=i}}
        if(k>=0)return ask('E',d.verb||'Räägi ilmast',()=>t.act({do:'chat',i:k}))
        return by&&ask('E','Võta 0471',()=>t.act({do:'take'}))
      }
    },
    roll:{
      load:(s,m)=>{for(let i=0;i<s.balls.length;i++)if(s.balls[i].by===m)return R.load;return 1},
      line(s){
        const b=s.balls.find(b=>b.by===t.m()),n=s.up+'/'+s.of
        return n+' · '+(!b?'võta hunnikust lund':b.l>=s.need?'paras, vii tõuksi juurde':'veereta lumel, '+Math.round(b.l/s.need*100)+'%')
      },
      prompt(s,d){
        const m=t.m(),b=s.balls.find(b=>b.by===m)
        if(b){
          if(distance(d.to)<=R.reach+.6&&b.l>=s.need)return ask('E','Tõsta peale',()=>t.act({do:'lift'}))
          return ask('E',b.l>=s.need?'Jäta pall siia':'Pall on liiga väike · jäta siia',()=>t.act({do:'let'}))
        }
        const i=t.near(s.balls.map(b=>b.by?null:b),R.reach)
        if(i>=0)return ask('E','Veereta edasi',()=>t.act({do:'take'}))
        return s.balls.length+s.up<s.of&&distance(d.pile)<=R.reach+.4&&ask('E','Võta lund',()=>t.act({do:'take'}))
      }
    },
    watch:{
      line:s=>(s.look?'VENNAD VAATAVAD, ÄRA LIIGU':s.blink?'memm vilgub, rahusta ta':'veel '+secs(s.end-net.now()))+(s.bad?' · kahtlus '+s.bad+'/'+s.most:''),
      prompt(s,d){
        if(s.blink&&distance(d.at)<=2.6)return ask('E','Rahusta 0471',()=>t.act({do:'hush'}))
        const now=net.now();let k=-1,l=3
        for(let i=0;i<s.g.length;i++){if(s.g[i]!==1&&s.g[i]!==2)continue;const q=sample(i,now,0);if(q&&distance(q)<l){l=distance(q);k=i}}
        return k>=0&&ask('E',s.g[k]===2?'Astu ette':'Ütle, et memm on haige',()=>t.act({do:'shoo',i:k}))
      }
    },
    polite:{
      load:(s,m)=>s.by===m?V.led:1,
      line:s=>[s.by===t.m()?s.clear?'nad jäid maha':'nad on kannul':s.by?'sega jälitajaid':'võta 0471',s.caught?'vabandatud '+s.caught+'/'+s.most:''].filter(Boolean).join(' · '),
      prompt(s,d){
        const now=net.now(),i=t.near(d.tricks.map((o,i)=>s.on[i]>now||s.again[i]>now?null:o),2.6)
        if(i>=0&&s.by)return ask('E',(d.tricks[i].name||TRICKS[d.tricks[i].how].verb),()=>t.act({do:'trick',i}))
        spot.x=s.x;spot.z=s.z
        return !s.by&&distance(spot)<=2.4&&ask('E','Võta 0471',()=>t.act({do:'take'}))
      }
    },
    answer:{
      line:(s,d)=>(s.n+1)+'. küsimus'+(s.bad?' · kahtlus '+s.bad+'/'+s.most:'')+(s.until&&!s.wait?' · '+secs(s.until-net.now()):s.till&&!s.wait?' · '+secs(s.till-net.now()):''),
      left(){if(open){open=false;shut()}},
      prompt:(s,d)=>!s.wait&&!!d.asks[s.n]&&ask('E','Vasta',()=>question(d,s,false)),
      // The question comes up by itself once; key: which one it is.
      pop(s,d,key,late){
        const id=key+'/'+s.n
        if(open&&(s.wait||was!==id)){open=false;shut()}
        if(s.wait||!d.asks[s.n]||was===id||!late||s.votes[t.m()]!==undefined)return
        was=id;question(d,s,true)
      }
    }
  }
}
const near0=(d,q)=>{for(let i=0;i<d.spots.length;i++)if(Math.hypot(d.spots[i].x-q.x,d.spots[i].z-q.z)<=2.6)return true;return false}
