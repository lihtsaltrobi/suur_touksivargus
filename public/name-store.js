// B990: progress kept per player name in localStorage, one JSON object per store key ({name: state}).
// Shared by canvass, cider, cotton, garden, kutse, secret, smuggle and work; the keys stay as they were.
// read() turns the saved entry (undefined if none) into state; broken JSON, a throwing read() or a
// blocked localStorage give fallback() instead, and a failed save is dropped so the game goes on.
const all=store=>JSON.parse(globalThis.localStorage.getItem(store)||'{}')
export function load(store,name,read,fallback){try{return read(all(store)[name])}catch{return fallback()}}
export function save(store,name,state){try{const a=all(store);a[name]=state;globalThis.localStorage.setItem(store,JSON.stringify(a))}catch{}}
