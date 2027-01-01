// B2040: every setting of the game is one entry here, whichever module it belongs to. The module says it once, as it
// loads, and settings-window.js draws it on its tab, in the game and on the welcome screen. A new setting:
//   setting({id:'bloom',tab:'graafika',order:60,name:'Valguse kuma',help:'Laternad kiirgavad ümber oma serva.',
//     items:[['off','Väljas'],['on','Sees']],now:()=>mode(),pick:choose,reset:()=>choose(null)})
// items: one of a few, [[value,text]…] (or a function that gives them); range: [least, most, step], a number; neither: on or off.
// now(): what holds, asked again after every change, for one setting may move another; reset(): back to the default, asked by
// the button of the tab. off(): why it cannot be changed here ('' when it can): the line stays and says so.
// lines(win): for what is no single line: its own elements (win.draw() makes the tab anew, win.fresh() asks now() again).
// title: a heading over it. kept: what "Taasta vaikimisi" leaves alone, said there.
// tests/settings-list.test.mjs keeps the list of them all, with their tabs and what they keep in the browser.
export const tabs=[['graafika','Graafika'],['heli','Heli'],['kaamera','Kaamera'],['juhtimine','Juhtimine'],['pult','Pult ja puude'],['klahvid','Klahvid'],['mang','Mäng']]
const all=new Map()
// B2436: on the tab Mäng, what is about the game itself and no setting: {name, word (on the button), help, go}.
export const doings=[]
export const doing=o=>doings.push(o)
export function setting(s){all.set(s.id,s)}
export const settingsOf=tab=>[...all.values()].filter(s=>s.tab===tab).sort((a,b)=>a.order-b.order)
export const itemsOf=s=>typeof s.items==='function'?s.items():s.items
// The defaults of one tab; returns what is said about it.
export function resetTab(tab){
  const list=settingsOf(tab)
  for(const s of list)s.reset?.()
  return ['Vaikimisi seaded on tagasi.',...list.map(s=>s.kept).filter(Boolean)].join(' ')
}
// Asked right before a setting loads the page again (join.js keeps what is typed on the welcome screen).
export const leaving=new Set()
// What the effects drawn into float pictures say where the graphics card has none.
export const noFloats='Selle seadme graafikakaart seda ei võimalda.'
export const tabKey='settingsTab'
export const knownTab=v=>tabs.some(([k])=>k===v)?v:tabs[0][0]
