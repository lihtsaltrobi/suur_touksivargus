// B1174 (M106): control schemes on the keyboard. A scheme maps the key pressed (its code) to the key the game
// hears; it is a swap table, so no action is ever lost: every key named in it is also the target of another.
// key-scheme.js applies it before any other listener, controls.js shows the keys as the player has them.
// Escape, Tab, Shift, Ctrl, Alt and the system keys stay where they are.
export const movable=/^(Key[A-Z]|Digit[0-9]|Arrow(Up|Down|Left|Right)|Space|Enter|CapsLock|Backquote|Minus|Equal|BracketLeft|BracketRight|Backslash|Semicolon|Quote|Comma|Period|Slash|Numpad[0-9])$/
const arrows={KeyW:'ArrowUp',KeyS:'ArrowDown',KeyA:'ArrowLeft',KeyD:'ArrowRight'}
export const presets={
  wasd:{},
  arrows:Object.fromEntries(Object.entries(arrows).flatMap(([k,a])=>[[a,k],[k,a]])),
}
export const labels={wasd:'WASD',arrows:'Nooled'}
// The scheme in use; key-scheme.js loads and changes it.
export const scheme={map:{}}
export const logical=(map,code)=>map[code]||code
export const physical=(map,code)=>Object.keys(map).find(k=>map[k]===code)||(map[code]&&map[code]!==code?null:code)
// Swap what two pressed keys do.
export function swap(map,a,b){
  if(a===b||!movable.test(a)||!movable.test(b))return map
  const m={...map},la=logical(map,a),lb=logical(map,b)
  m[a]=lb;m[b]=la
  for(const k of [a,b])if(m[k]===k)delete m[k]
  return m
}
// A stored scheme, if it is a proper swap table of movable keys; otherwise none.
export function clean(map){
  if(!map||typeof map!=='object'||Array.isArray(map))return {}
  const e=Object.entries(map).filter(([k,v])=>k!==v)
  const ok=e.length<=60&&e.every(([k,v])=>typeof v==='string'&&movable.test(k)&&movable.test(v))
    &&new Set(e.map(x=>x[1])).size===e.length&&e.every(([,v])=>e.some(([k])=>k===v))
  return ok?Object.fromEntries(e):{}
}
export const same=(a,b)=>JSON.stringify(Object.entries(a).sort())===JSON.stringify(Object.entries(b).sort())
export const named=map=>Object.keys(presets).find(k=>same(presets[k],map))||null
// The text a key types, for the few handlers that read e.key (digits, + and -).
export function keyOf(code){
  const m=/^(?:Key([A-Z])|Digit(\d)|Numpad(\d))$/.exec(code)
  return m?(m[1]?m[1].toLowerCase():m[2]??m[3]):{Space:' ',Minus:'-',Equal:'=',Comma:',',Period:'.',Slash:'/'}[code]??code
}
// A hint's key ('E', 'F', '1', 'Space') as the player has it now.
export function shown(key,map=scheme.map){
  if(typeof key!=='string')return key
  const code=/^[A-Z]$/.test(key)?'Key'+key:/^\d$/.test(key)?'Digit'+key:key,to=physical(map,code)
  return !to||to===code?key:to.replace(/^(Key|Digit)/,'').replace(/^Arrow(\w+)$/,(_,d)=>({Up:'↑',Down:'↓',Left:'←',Right:'→'})[d])
}
