// B1589: Skoorike.ee, a made-up 2005-era rating site on the Industry62 office computer (rob #21109). Not a real
// site: every profile, nickname, status line and comment is invented, and no real person is in it. You score
// profiles 1–10 and play "VV" (vali välja): two profiles side by side, the one you pick stays for the next round.
// Pure rules, tested in skoorike.test.mjs; the page itself is skoorike.js. Everything stays in this browser.

export const site='Skoorike.ee'
export const slogan='Eesti kõige kõvem hindamisportaal aastast 2004'

// Avatar parts: indexes into these palettes, drawn as 12×12 pixels by avatar().
export const skins=['#f2c9a0','#e0ac80','#c98e62','#f7d9bd']
export const hairs=['#2b1d14','#6b3e1e','#e8c66a','#c0392b','#111111','#9b59b6','#d0d0d0']
export const shirts=['#2e86de','#e84393','#27ae60','#f39c12','#2d3436','#8e44ad','#c0392b']
export const backs=['#ffe9f2','#e6f3ff','#eaffea','#fff6d6','#f0e6ff']

// [nick, age, town, status, look: [skin, hair, shirt, back, style]], style: 0 short hair, 1 long hair, 2 cap, 3 glasses, 4 mohawk.
const raw=[
  ['xXx_Kristjan_xXx',25,'Rakvere','otsin sõpru, kes ka armastavad tuuningut',[0,0,0,1,2]],
  ['printsess_92',22,'Tartu','elu on ilus :) :) :) rohkem pilte tulekul!!!',[3,2,1,0,1]],
  ['MaGuS_tŠiLl',24,'Pärnu','ära kommenteeri kui sul pole midagi head öelda ok',[1,4,4,2,3]],
  ['VäikeMõmmi',23,'Viljandi','kallistan kõiki kes mulle 10 panevad <3',[0,1,5,4,1]],
  ['DJ_Kartulipuder',19,'Kuressaare','miksin pulmades ja juubelitel, hind kokkuleppel',[2,3,6,3,4]],
  ['k0rv1pall1_kunn',18,'Narva','5 korda järjest klassi parim viskaja, fakt',[1,0,2,1,2]],
  ['mustlaps_emo',24,'Haapsalu','keegi ei mõista mind... v.a. minu kass',[3,4,4,4,1]],
  ['Tõnu_Tuunib',21,'Võru','Opel Astra 1.6, alumiiniumveljed, subwoofer 1200W',[0,2,0,1,3]],
  ['Liblikas_88',25,'Jõhvi','otsin seda ühte ja ainsat (mitte sind Marko)',[0,6,1,0,1]],
  ['ArvutiGuru2000',23,'Paide','teen kodulehti, MSN-is olen alati online',[3,0,3,2,3]],
  ['kassipoeg_Mirtel',21,'Valga','mul on 3 kassi ja 1 hamster, rohkem pole vaja',[0,1,2,3,1]],
  ['PoissPaadist',20,'Saaremaa','püüan kilu ja südameid',[2,0,6,1,2]],
  ['Gooti_Gertrud',25,'Tallinn','must on ka värv. ära küsi.',[3,4,4,4,4]],
  ['SuperMario_EE',22,'Kohtla-Järve','kes tahab GameBoy vahetada, kirjuta',[1,3,0,3,2]],
  ['päikesekiir_x',24,'Rapla','päike paistab ja mina naeratan :) hinda ausalt!!',[0,2,3,3,1]],
  ['RokkStaar_Rasmus',18,'Tartu','bänd otsib trummarit, harjutame garaažis',[2,5,4,2,4]],
  ['kommikommi',23,'Keila','söön ainult kommi, suhkur on elu',[3,3,1,0,0]],
  ['Mr_Hõbedane',22,'Tallinn','juuksed on loomulikud, ära küsi',[0,6,4,1,0]],
]
export const profiles=raw.map(([nick,age,town,status,look],id)=>({id,nick,age,town,status,look,
  // A made-up starting score, so the numbers already look lived-in on the first visit.
  base:{sum:(5+id*7%5)*(12+id*13%40)+id%7,votes:12+id*13%40}}))

// What the site says after you score someone (by score band), and in the VV game.
export const thanks=[
  [1,'Oi. {nick} vaatab nüüd peeglisse ja nutab.'],
  [3,'{nick} kirjutas sulle kommentaari: „mis su probleem on???“'],
  [5,'Keskmine. Nagu kartulisalat sünnipäeval.'],
  [7,'{nick} pani sulle vastu sõbrakutse!'],
  [9,'{nick}: „aitäh!!! :) :) vaata mu teisi pilte ka“'],
  [10,'TÄIS KÜMME! {nick} prindib selle välja ja paneb seinale.'],
]
export const thank=(profile,score)=>thanks.find(([upTo])=>score<=upTo)[1].replace('{nick}',profile.nick)

export const vvLines=[
  '{win} jääb, {lose} lahkub nuttes MSN-i.',
  '{win} võitis! {lose} muutis kohe staatuse „elu on ebaaus“.',
  '{lose} kaotas. {win} kirjutas külalisraamatusse „hehe“.',
  'Sinu valik: {win}. {lose} läheb uut profiilipilti tegema.',
  '{win} edasi! {lose} blokeeris sind igaks juhuks.',
]

// Visitors who score the player's own profile now and then. Made-up nicknames only.
export const visitors=['anonüümne_fänn','tibuke_88','Kalle_Kalamees','hõbekuul','xX_pimeinglike_Xx','Tank_Toomas','muumimamma','Gamer_Gert']
export const visitorLines=[
  [3,'„näed välja nagu bussipeatus“'],
  [5,'„nojah. okei.“'],
  [7,'„lahe tõuks sul :)“'],
  [9,'„vau, kas sa oled päriselt kuulus???“'],
  [10,'„10 punkti ja südameke <3 <3“'],
]

// The average shown under a profile: its made-up base plus this browser's score (one per profile).
export function average(profile,votes={}){
  const mine=votes[profile.id],sum=profile.base.sum+(mine||0),n=profile.base.votes+(mine?1:0)
  return {avg:Math.round(sum/n*100)/100,votes:n}
}
export const valid=score=>Number.isInteger(score)&&score>=1&&score<=10

// Scoring a profile: the new votes (one score per profile, a second one replaces the first) and what the site says.
export function rate(votes,id,score){
  const profile=profiles[id]
  if(!profile||!valid(score))return {votes,said:null}
  return {votes:{...votes,[id]:score},said:thank(profile,score)}
}

// The top list: best average first, ties by nickname.
export const top=(votes={},n=5)=>profiles.map(p=>({p,...average(p,votes)})).sort((a,b)=>b.avg-a.avg||a.p.nick.localeCompare(b.p.nick)).slice(0,n)

// The next profile to look at: not the one on screen, unscored ones first.
export function nextProfile(votes={},current=-1,rnd=Math.random){
  const fresh=profiles.filter(p=>p.id!==current&&votes[p.id]==null),pool=fresh.length?fresh:profiles.filter(p=>p.id!==current)
  return pool[Math.floor(rnd()*pool.length)%pool.length].id
}

// VV: a round is {left, right, streak, seen}. pick(round,'left'|'right') keeps the winner on its side, brings a
// challenger not seen this game (until everyone was), counts the winner's streak and says a line.
export function duel(rnd=Math.random){
  const left=Math.floor(rnd()*profiles.length)%profiles.length
  let right=Math.floor(rnd()*(profiles.length-1))%(profiles.length-1);if(right>=left)right++
  return {left,right,streak:0,seen:[left,right],winner:null}
}
export function pick(round,side,rnd=Math.random){
  if(side!=='left'&&side!=='right')return {round,said:null}
  const win=round[side],lose=side==='left'?round.right:round.left
  const streak=round.winner===win?round.streak+1:1
  let pool=profiles.filter(p=>p.id!==win&&!round.seen.includes(p.id)),seen=round.seen
  if(!pool.length){pool=profiles.filter(p=>p.id!==win&&p.id!==lose);seen=[win]}
  const challenger=pool[Math.floor(rnd()*pool.length)%pool.length].id
  const line=vvLines[Math.floor(rnd()*vvLines.length)%vvLines.length]
  const name=id=>profiles[id].nick
  let said=line.replace('{win}',name(win)).replace('{lose}',name(lose))
  if(streak>=3)said+=' '+name(win)+' on võitnud '+streak+' korda järjest!'
  return {round:{...round,[side]:win,[side==='left'?'right':'left']:challenger,streak,winner:win,seen:[...seen,challenger]},said,win,lose}
}

// The player's own profile: now and then (chance per visit) a visitor scores it. own is {sum, votes, last}.
export const visitChance=.35
export function visit(own,rnd=Math.random){
  if(rnd()>=visitChance)return {own,visitor:null}
  const score=1+Math.floor(rnd()*10)%10,who=visitors[Math.floor(rnd()*visitors.length)%visitors.length]
  const line=visitorLines.find(([upTo])=>score<=upTo)[1]
  const visitor={who,score,line}
  return {own:{sum:own.sum+score,votes:own.votes+1,last:[visitor,...own.last].slice(0,3)},visitor}
}
export const ownAverage=own=>own.votes?Math.round(own.sum/own.votes*100)/100:null

// What localStorage keeps, checked on the way in: {votes:{id:1–10}, own:{sum,votes,last}, best}.
export function readSave(text){
  let o;try{o=JSON.parse(text)}catch{o=null}
  const votes={}
  if(o?.votes&&typeof o.votes==='object')for(const [k,v] of Object.entries(o.votes)){const id=Number(k);if(profiles[id]&&valid(v))votes[id]=v}
  const own={sum:0,votes:0,last:[]},n=o?.own?.votes,s=o?.own?.sum
  if(Number.isInteger(n)&&n>0&&Number.isInteger(s)&&s>=n&&s<=n*10){own.sum=s;own.votes=n
    if(Array.isArray(o.own.last))own.last=o.own.last.filter(v=>v&&visitors.includes(v.who)&&valid(v.score)&&typeof v.line==='string').slice(0,3)}
  const best=Number.isInteger(o?.best)&&o.best>0?o.best:0
  return {votes,own,best}
}

// 12×12 pixel avatar: a list of rows of colours (null = background), the same picture every time.
export function avatar(profile){
  const [skin,hair,shirt,back,style]=profile.look,S=skins[skin],H=hairs[hair],T=shirts[shirt],B=backs[back]
  const g=Array.from({length:12},()=>Array(12).fill(B))
  const box=(x,y,w,h,c)=>{for(let j=y;j<y+h;j++)for(let i=x;i<x+w;i++)if(g[j]?.[i]!==undefined)g[j][i]=c}
  box(2,9,8,3,T)        // shoulders
  box(5,8,2,1,S)        // neck
  box(3,2,6,6,S)        // face
  box(3,1,6,2,H)        // hair on top
  if(style===1){box(2,2,1,7,H);box(9,2,1,7,H)} // long hair
  if(style===2){box(2,0,8,2,T);box(8,2,3,1,T)}  // cap with a peak
  if(style===4){box(3,1,6,1,S);box(5,-1,2,3,H);box(5,0,2,2,H)} // mohawk
  g[4][4]=g[4][7]='#1b1b1b' // eyes
  if(style===3){box(3,4,6,1,'#1b1b1b');g[4][5]=g[4][6]='#1b1b1b'} // glasses
  g[6][5]=g[6][6]='#a3333d' // mouth
  if(profile.id%3===0)g[6][4]='#a3333d' // a crooked smile on some
  return g
}
