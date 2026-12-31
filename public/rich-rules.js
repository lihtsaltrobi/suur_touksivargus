// B2227: the list of the rich, a paper of its own beside Tõuksi Tõde: every player with a face, a place and a story. The server makes
// it (server/rich.mjs); the page shows it (rich-list.js). What both need stands here.
export const paper={name:'Kuldkajakas',motto:'Kajakas luges raha üle'}
export const page=20,away=60,long=200 // people sent at once; days away before one stands below the line; letters of a story of one's own
// The kinds of property, in the order they are shown (server/net-worth.mjs).
export const parts=[['cash','Sularaha'],['bank','Pangakonto'],['terms','Hoiused'],['shares','Väärtpaberid'],['homes','Kodud ja mööbel'],['cars','Sõidukid'],['firms','Ärid'],['other','Projektid'],['loan','Laen']]
export const euro=n=>(n<0?'−':'')+'€'+String(Math.abs(n)).replace(/\B(?=(\d{3})+(?!\d))/g,'\xa0')
export const gain=n=>n>0?'+'+euro(n):euro(n)
export const percent=(n,was)=>{if(!(was>0)||!n)return '';const p=n/was*100;return Math.abs(p)<.1?'':(p>0?'+':'−')+Math.abs(p).toLocaleString('et-EE',{maximumFractionDigits:Math.abs(p)<10?1:0})+'%'}
// How a place has changed since the last issue: ['up'|'down'|'same'|'new', words]
export function moved(n,was){
  if(!was)return ['new','uus']
  return n<was?['up','enne '+was+'.']:n>was?['down','enne '+was+'.']:['same','sama koht']
}
