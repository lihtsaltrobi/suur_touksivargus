// B1982: the letters for writing with a game controller (pad-write.js).
export const ROWS=['1234567890-','qwertyuiopü','asdfghjklöä','zxcvbnmõ,.?']
// The fields that take text.
export const WRITES='textarea,input:not([type=checkbox],[type=radio],[type=button],[type=submit],[type=reset],[type=color],[type=range],[type=file],[type=hidden],[type=date],[type=time])'
// letters(text): does the next letter begin a word; letters(key,big): the key as it is written.
export const letters=(text,big)=>big===undefined?!text||/\s$/.test(text):big?text.toLocaleUpperCase('et'):text
// The text with one more letter, or null when it is full or would begin with a space.
export const typed=(text,c,most=-1)=>most>=0&&text.length>=most||c===' '&&(!text||text.endsWith(' '))?null:text+c
export const erased=text=>[...text].slice(0,-1).join('')
