// B2436: tiles of the phone that open a window of their own in place of a screen: the chat (Enter) and oneself (I). They were
// buttons of the ☰ menu; a phone and a controller find them here, the keyboard has its keys besides.
import {mount} from './phone-ui.js'
import {open as chat} from './chat.js'
import {open as me} from './stats.js'
import {onSetup,phoneApp} from './game.js'

onSetup(()=>{
  phoneApp.addApp('mina',{title:'Mina',el:mount('mina','Mina').box,go:me})
  phoneApp.addApp('chat',{title:'Vestlus',el:mount('chat','Vestlus').box,go:chat})
})
