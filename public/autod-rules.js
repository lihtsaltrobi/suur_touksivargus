// B2066: cars of one's own. Until now the game had none: any parked car may be driven off by anyone (server/rides.mjs).
// A car bought here (the phone's "Autod", public/autod.js) is the player's on the server (server/autod.mjs): it is brought
// to the street by the player, comes back when it is lost or wrecked (a fee), and its ride id starts with 'own-', so
// Kapajev and Jasper never buy it (a bought car must not become a money machine). Anyone may still steal it to drive.
import {cars as names} from './parody-names.js'

// The cars on sale, cheapest first: their vehicle type (motion.js), price in euros and a line.
export const catalogue=[
  {type:'Laada',price:900,line:'Klassika. Käivitub enamasti.'},
  {type:'Car',price:1800,line:'Linnaauto, mahub igale poole.'},
  {type:'Wagon',price:2600,line:'Pakiruum suvilaskäikudeks.'},
  {type:'Estate',price:3200,line:'Rootsi kindlus.'},
  {type:'Saloon',price:4500,line:'Kontoriparkla kuningas.'},
  {type:'SUV',price:6500,line:'Kõrgelt on parem vaade.'},
  {type:'Crossover',price:8500,line:'Pere, aga kiire.'},
  {type:'Pemm',price:9500,line:'Suunatuled lisavarustusena.'},
  {type:'Aukude',price:11000,line:'Neli rõngast, palju kiirust.'},
  {type:'Coupe',price:16000,line:'Kaks ust, palju häält.'},
  {type:'Sport',price:24000,line:'Lambakari, mis ei ole lambakas.'},
  {type:'Fantoom',price:45000,line:'Vaikne nagu pank.'},
].map(c=>({...c,name:names[c.type]||c.type}))
export const byType=Object.fromEntries(catalogue.map(c=>[c.type,c]))
// Paint as the rides keep it (an integer, server/state.mjs validColor); css() for a swatch.
export const colors=[0xc8102e,0x0072ce,0x1d1d1f,0xf5f5f7,0x8a8d91,0x2e7d32,0xf2a900,0x5b2a86]
export const css=c=>'#'+c.toString(16).padStart(6,'0')
export const most=10 // cars one identity may own
// Euros to bring a car to the street (free, karl #23710: it changes nothing in play), and to get back one that is a wreck
// or sank (the repair and the tow).
export const delivery=0
export const recovery=c=>Math.max(60,Math.round((byType[c.type]?.price||0)*.04))
// A car of one's own: its ride id. n is the identity's running number of cars.
export const ownId=(who,n)=>'own-'+String(who).replace(/[^a-z0-9]/gi,'').slice(0,10)+'-'+n
export const isOwn=id=>typeof id==='string'&&id.startsWith('own-')
export const validColor=c=>colors.includes(c)
// Where the car is brought: a spot the page says, within reach of the player and not under them.
export const reach=40
export function spotOk(p,s){
  if(!s||![s.x,s.z,s.a].every(Number.isFinite)||!p||![p.x,p.z].every(Number.isFinite))return false
  const d=Math.hypot(s.x-p.x,s.z-p.z)
  return d<=reach&&d>=2
}
