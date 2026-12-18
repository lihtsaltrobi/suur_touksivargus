// B1519: Valga and Valka are one town with a border through the middle. Some of the people on Valga's pavements have
// come over from Valka: they speak Latvian, walk with a slightly longer stride and a bit more swing in the arms (or
// a small jaunty bounce), and now and then wear a scarf in the flag's carmine and white. The nearer the border, the
// more of them: about 45% right at it, fewer further into town, none past Valga (and most, in the bit of Valka
// the map shows). Decided once per walker from its
// id and where it starts, so every player sees the same people as Latvian. Pure, for road-art.js, chats-rules.js,
// talk.js, jostle.js, valka.js and the tests.

// The border round Valga, from the county outline the country map uses (server/country.json.gz, Maa- ja
// Ruumiamet's ehak_maakond, points 305–316 of ring 12), in world metres, from south-east of the station to the
// north of the town. Estonia lies to the north-east of it, Latvia to the south-west.
export const border=[[80895,185202],[80379,185100],[80006,184477],[79345,184048],[78785,184406],[78555,184052],
  [78942,183724],[78940,182971],[78769,182775],[79001,182130],[79239,182035],[79504,179767]]
// Valga's middle (the town hall is 260 m from the border) and how far the town reaches from it.
export const centre={x:79200,z:183456},town=3200
// The share of Valka people: `top` within `near` metres of the border, falling off to none at `far` (the station,
// 900 m in, has about 28%). The town's map reaches a little into Valka (Latgales iela). The outline is simplified
// by up to a few hundred metres, so on the Latvian side it stays `top` for `slack` metres and only then rises to
// `home` over `rise` metres, where Valka people are at home.
export const top=.45,near=100,far=2200,slack=300,rise=500,home=.85

// The distance from x,z to the border line, and the side: 1 Estonia, -1 Latvia.
export function borderAt(x,z){
  let best=Infinity,side=1
  for(let i=1;i<border.length;i++){
    const [ax,az]=border[i-1],[bx,bz]=border[i],dx=bx-ax,dz=bz-az,l=dx*dx+dz*dz
    const f=Math.max(0,Math.min(1,((x-ax)*dx+(z-az)*dz)/l)),d=Math.hypot(x-ax-dx*f,z-az-dz*f)
    // The line runs from the south-east round to the north; Estonia lies on its left as it goes (+z is south).
    if(d<best){best=d;side=dx*(z-az)-dz*(x-ax)<0?-1:1}
  }
  return {d:best,side}
}
export const inValga=(x,z)=>Math.hypot(x-centre.x,z-centre.z)<town
// How many of the people starting at x,z come from Valka.
export function share(x,z){
  if(!inValga(x,z))return 0
  const {d,side}=borderAt(x,z)
  if(side<0)return top+(home-top)*Math.max(0,Math.min(1,(d-slack)/rise))
  return d>=far?0:Math.min(top,top*(far-d)/(far-near))
}
// A stable number from a text (FNV-1a with a final mix), the same on every client.
export function hash(s){
  let h=2166136261
  for(const c of String(s)){h^=c.codePointAt(0);h=Math.imul(h,16777619)}
  h^=h>>>16;h=Math.imul(h,0x45d9f3b);h^=h>>>16
  return h>>>0
}
const frac=n=>(n>>>0)/4294967296
// Whether the walker id (road-art.js "tileX,tileZ,seed") starting at x,z is over from Valka.
export const visitor=(id,x,z)=>frac(hash('valka:'+id))<share(x,z)
// How they walk: a longer stride with more arm swing, or a small jaunty bounce. Subtle on purpose (npc-motion.js).
export function stride(id){
  const h=hash('stride:'+id)
  return h&1?{stride:1.12,arms:1.35,bounce:0}:{stride:1.05,arms:1.15,bounce:.03}
}
// About one in four wears a carmine-white-carmine scarf (person-art.js profile.scarf).
export const scarf=id=>hash('scarf:'+id)%4===0
// The carmine red of the Latvian flag.
export const carmine=0x9e3039

// What is said. lv: Latvian, et: the Estonian neighbours. Bubble lines, short and friendly.
export const say={
  lv:{
    // Bumped into (jostle.js), in place of the Estonian shouts.
    shouts:['Atvainojiet!','Uzmanīgi!','Lēnāk, lūdzu!','Kur jūs tā steidzaties?'],
    // Passing the player.
    hello:['Labdien!','Sveiki!','Labdien, kaimiņ!'],
    // The answer to an Estonian "Tere, naaber!".
    reply:['Sveiki!','Sveiki, kaimiņ!'],
    // The talk of a pair standing on the pavement (chats.js), a line a turn.
    chat:['Labdien! Kā iet?','Paldies, labi!','Kur ir veikals?','Cik maksā kafija?','Alus tur ir lētāks, kafija te ir labāka.',
      'Benzīns otrā pusē esot lētāks.','Viens solis, un esmu Igaunijā!','Uz redzēšanos!','Paldies!','Atvainojiet, kur ir stacija?',
      'Pusdienas Valgā, vakariņas Valkā.','Mums abiem ir viens un tas pats laiks.']
  },
  et:{
    // An Estonian local meeting one of them.
    greet:['Tere, naaber!','Tere-tere, naaber!']
  }
}
// The toast the first time the player talks to or bumps into someone from Valka, once a session (valka.js).
export const notice='Valga-Valka: pool linna räägib läti keelt'
// A line from a list, by a seed.
export const line=(list,seed)=>list[(seed>>>0)%list.length]
// The greeting between a local (a) and a Valka visitor (b) who meet: one meeting in three in each half minute,
// the same for everybody. key: the two ids; t: seconds of the shared clock.
export const spell=30
export function greets(a,b,t){
  const h=hash(a+'|'+b+'|'+Math.floor(t/spell))
  return h%3===0?{greet:line(say.et.greet,h>>>3),reply:line(say.lv.reply,h>>>7)}:null
}
// Words that have no place in these lines, in Latvian, Estonian and English: the joke is neighbourly, never mean.
export const unkind=['muļķ','stulb','dumj','idiot','nejēg','loll','rumal','debiil','tola','stupid','dumb','lazy','slinkt','laisk','cheap','skop','ihne','krants']
