// B2140: what modules tell the game controller, without it knowing them.
// offer(code, label): a key of theirs that has no button of its own; label() gives its words while it does something here,
// else nothing. It stands in the wheel (pad-wheel.js) and in ☰ → Tegevused. code: the key, as a plain string (dev/pad-keys-rules.mjs reads it).
export const offers=[]
// run: instead of a key, for a button of the page that only a pointer reaches (code '').
// touch: a phone has no other way to it either, so it stands in ☰ → Tegevused there too (B2248).
export const offer=(code,label,run,touch=false)=>{offers.push({code:code||'run'+offers.length,label,run,touch})}
// quits(name): ○ (B) would end what name() says; asked first, so that a slip of the thumb loses nothing.
const ends=[]
export const quits=name=>{ends.push(name)}
export const quitting=()=>{for(const f of ends){const s=f();if(s)return s}return ''}
// layer(name, o): something over the game that is no window (dialog) of the page: the lock pick, the wardrobe, the flat's
// drawing board, the old computer game. name: its buttons in pad-rules.js layers. on(): is it up; el(): its element when its
// buttons and lists are gone over as in a window; back(): what ○ does then; turn(x,y,dt), zoom(by,dt): the right stick, the triggers.
// foot: the sticks walk and look as on the street (furnishing a home from inside, B2068).
export const layers=[]
export const layer=(name,o)=>{layers.push({name,...o})}
export function layerNow(){for(let i=0;i<layers.length;i++)if(layers[i].on())return layers[i];return null}
