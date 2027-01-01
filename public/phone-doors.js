// B2436: tiles of the phone that open a window of their own in place of a screen: the chat (Enter). It was
// a button of the ☰ menu; a phone and a controller find them here, the keyboard has its keys besides.
import {mount} from './phone-ui.js'
import {open as chat} from './chat.js'
import {onSetup,phoneApp} from './game.js'

onSetup(()=>{
  phoneApp.addApp('chat',{title:'Vestlus',el:mount('chat','Vestlus').box,go:chat})
})
