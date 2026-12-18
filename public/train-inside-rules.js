// B1556: the Vikerrong cars inside as Elron's (karl.s's photos, #21020): what the two classes look like, the screens'
// speed and outside temperature, and the 1st class passengers, who all sit at their laptops doing important business.
// Pure, for trainride-art.js, train-crowd.js, trainride.js and the tests.

// The two classes. 2nd: a smooth grey floor, blue-grey seats with the orange headrest cover. 1st: behind a glass
// partition, a brown carpet, taupe walls below the windows, dark grey high-backed seats with orange stripes and a
// big table between every pair of facing seats.
export const looks={
  2:{floor:0x7c8086,stripe:0x6a6f75,wall:0xe7e5df,cloth:0x34414f,head:0xf07c1e,stripes:false,tables:false},
  1:{floor:0x5a4637,stripe:0x4a392c,wall:0xa39586,cloth:0x2e3135,head:0xd8d4cc,stripes:true,tables:true}
}
export const lookOf=first=>looks[first?1:2]

// Outside temperature for the screen, °C: the season's mean and a daily swing, warmest at 15:00.
const means={winter:-4,spring:7,summer:18,autumn:6}
export function temperature(season,minutes){
  const mean=means[season]??7,swing=season==='winter'?2:4
  return Math.round(mean+swing*Math.cos((minutes-900)/1440*2*Math.PI))
}
export const degrees=t=>(t>0?'+':t<0?'−':'')+Math.abs(t)+' °C'
// The speed as the screen shows it, from metres a second.
export const kmh=v=>Math.round(Math.max(0,v||0)*3.6)+' km/h'

// A 1st class passenger by seed: a jacket or a shirt in office colours, trousers or a skirt, proper shoes, glasses on
// some; and what they do: most type at a laptop, some are on the phone over the open laptop.
const office=[2,3,5,10,1]
export function business(seed){
  const n=Math.abs(seed|0),model=n%2,colour=office[(n>>1)%office.length]
  return {look:n%4,profile:{model,hair:[0,1,3,4][(n>>2)%4],hairColor:(n>>3)%6,skin:(n>>4)%4,gear:n%5===0?4:0,
    fit:[(n>>2)%3===0?4:5,colour,model&&n%3===0?3:1,colour,1,2],bag:3,jewel:0},
    phone:n%4===1}
}
// Lines overheard from the next table, one every so often.
export const overheard=[
  'Saadan sulle slaidid kohe üle, vaata need enne kõnet läbi.',
  'Ei, eelarve on lukus, aga küll me lahenduse leiame.',
  'Pane mind koopiasse, ma vaatan õhtul üle.',
  'Wifi kukkus jälle ära, helistan Tapalt tagasi.',
  'Me skaleerime selle järgmisel kvartalil üle Baltikumi.',
  'Investorid tahavad numbreid reedeks näha.',
  'Kuuled mind? Levi kadus vist korraks ära.',
  'Võtame selle detaili koosolekul eraldi läbi.',
  'Mul on kell kolm järgmine kõne, lõpetame viiega.',
  'Leping on peaaegu valmis, jääb ainult allkiri.',
  'See on puhas sünergia, ma ütlen sulle.',
  'Tee mulle sellest üks lühike kokkuvõte, ühe lehe peale.'
]
// The line for the n-th time and the seconds until the next: 18 to 30 s apart.
export const line=n=>overheard[Math.abs(n*7+3)%overheard.length]
export const pause=n=>18+(Math.abs(n*13)%13)
