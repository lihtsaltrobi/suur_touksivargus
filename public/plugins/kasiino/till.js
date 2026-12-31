// B2070: the page's side of the casino's chips and tables (server/msg/casino.mjs): what this player holds, what lies on every table, and requests that
// survive a broken connection. A request keeps its name till it is answered and is sent again meanwhile; the server does it once however often it comes.
import {net,p} from '../../game.js'

// known: this server has answered our hello, so its tables are all here.
export const till={n:0,left:0,most:0,known:false,games:[],tables:new Map(),onTable:null,onMe:null,onOut:null,staked:0,vip:'',friend:null,host:'',veil:null,wheel:null}
// While the ball still runs, the corner shows the chips one had before: a game sets till.veil={n, until (net.now())} when it hears a result early.
export const shownChips=()=>till.veil&&net.now()<till.veil.until?till.veil.n:till.n
const asks=new Map(),AGAIN=2500,LATE=15000
let count=0,greeted=null,hello=0,was=[] // was: this page's connections since the last answered hello; a seat of theirs is ours
const name=()=>Math.random().toString(36).slice(2,12).padEnd(10,'x')+'-'+(++count).toString(36)
// o: {buy}, {sell}, {sit}, {ask}, {leave}. Resolves to the server's answer, {ok:false, why:'late'} when none came.
export function request(o){
  return new Promise(done=>{const op=name(),e={o:{op,...o},done,at:Date.now(),sent:Date.now()};asks.set(op,e);net.send({casino:e.o})})
}
export const waiting=()=>asks.size>0
function heard(m){
  if(m.me){Object.assign(till,{n:m.me.chips,left:m.me.left,most:m.me.most,staked:m.me.staked||0,vip:m.me.vip||'',friend:m.me.friend||null,host:m.me.host||''});till.onMe?.(m)}
  if(m.out)till.onOut?.() // B2234: the server has put this player before the lift upstairs
  if(m.wheel)till.wheel={...m.wheel,day:new Date(net.now()).toLocaleDateString('sv',{timeZone:'Europe/Tallinn'})} // B2082: the day's free turn of the wheel of fortune
  if(m.games)till.games=m.games
  if(m.tables){till.known=true;till.tables=new Map();for(const t of m.tables)table(t)}
  if(m.table)table(m.table)
  if(m.ack){const e=asks.get(m.ack);if(e){asks.delete(m.ack);e.done(m)}}
}
function table(t){const old=till.tables.get(t.id);if(old&&old.epoch===net.epoch&&old.rev>t.rev)return;t.epoch=net.epoch;till.tables.set(t.id,t);till.onTable?.(t)}
export function openTill(){net.onCasino=heard;till.veil=null;greeted=null;was=[];hello=0;till.known=false;till.tables=new Map()}
export function shutTill(){if(net.onCasino===heard)net.onCasino=null;for(const e of asks.values())e.done({ok:false,why:'late'});asks.clear();till.tables=new Map();till.known=false;till.onTable=till.onMe=till.onOut=null}
export function tickTill(){
  const now=Date.now(),who=net.id
  if(!net.online){greeted=null;till.known=false} // a server that starts anew counts its players from one again
  // Hello till the server knows us in this room, and again under every new connection.
  if(net.online&&(greeted!==who||!till.known)&&now-hello>700&&p.room==='kasiino'){if(greeted!==who)till.known=false;greeted=who;hello=now;const old=was.filter(id=>id!==who).slice(-6);was=[...old,who];net.send({casino:old.length?{hello:true,was:old}:{hello:true}})}
  if(till.known&&net.online&&was.length>1)was=[who]
  for(const [op,e] of asks){
    if(now-e.at>LATE){asks.delete(op);e.done({ok:false,why:'late'})}
    else if(net.online&&till.known&&now-e.sent>AGAIN){e.sent=now;net.send({casino:e.o})}
  }
}
