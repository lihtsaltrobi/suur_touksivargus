// B990: progress kept per player name in localStorage, one JSON object per store key ({name: state}).
// Shared by canvass, cider, cotton, garden, kutse, secret, smuggle, work and the others; the keys stay as they were.
// read() turns the saved entry (undefined if none) into state; broken JSON, a throwing read() or a
// blocked localStorage give fallback() instead, and a failed save is dropped so the game goes on.
// B1622: a store key in progress-rules.js goes through progress.js: the server keeps it per identity (the name only
// picks this browser's old copy until the identity's progress has moved there), localStorage stays the offline copy.
// A module that keeps the loaded state loads again when stale(store) says the value changed under it.
import {progress} from './progress.js'
import {knownKey} from './progress-rules.js'

const all=store=>JSON.parse(globalThis.localStorage.getItem(store)||'{}')
export function load(store,name,read,fallback){
  try{return read(knownKey(store)?progress.get(store,name):all(store)[name])}catch{return fallback()}
}
export function save(store,name,state){
  if(knownKey(store))return progress.set(store,name,state)
  try{const a=all(store);a[name]=state;globalThis.localStorage.setItem(store,JSON.stringify(a))}catch{}
}
export const stale=store=>knownKey(store)&&progress.stale(store)
