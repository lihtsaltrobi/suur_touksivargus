// B1834: the newest edition of the news talks for the pairs on the pavements (chats.js): asked of the server once, then
// every half an hour, as pages stay open for days. No edition, a broken one or an old one: the pairs have their usual talks.
import {net,onSetup,testApi} from './game.js'
import {problems,pickNews,turn,between,recall,memoryKey} from './news-talk-rules.js'

const every=30*60e3,store=globalThis.localStorage
let edition=null,asked=-Infinity,since=between-2,shift=0,heard=recall(read())
function read(){try{return store?.getItem(memoryKey)}catch{return ''}}
const clock=()=>net.now()+shift
async function ask(){
  asked=performance.now()
  try{
    const r=await fetch('news-talk'),e=r.ok?await r.json():null
    edition=e&&!problems(e).length?e:null
  }catch{} // no answer: what there is lives on till its time is over
}
onSetup(()=>{if(typeof fetch==='function'&&typeof window!=='undefined')ask()})
// The talk of a pair that begins one now, or null for a usual one. roll, other: 0..1.
export function newsTalk(pair,{season,near,roll,other}){
  if(performance.now()-asked>every)ask()
  return turn(since,roll)?pickNews(edition,pair,{ms:clock(),season,heard,near,roll:other}):null
}
// A talk the player has followed: a news talk never comes again, and some usual ones come before the next.
export function followed(t){
  if(!t.news){since++;return}
  since=0;heard=recall([...heard.filter(id=>id!==t.id),t.id].join(','))
  try{store?.setItem(memoryKey,heard.join(','))}catch{}
}
testApi({newsTalk:{get edition(){return edition},get heard(){return heard},get since(){return since},set since(n){since=n},days(n){shift=n*864e5},ask}})
