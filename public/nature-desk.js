// B2103: talking to who sells a book of nature-rules.js, in a room (nature-room.js) or at a kiosk (nature-kiosk.js): the book, a hint, a
// prize, how one looks. Prices and prizes are the server's (server/nature.mjs); this asks it and says what it answered.
import * as N from './nature-rules.js'
import {G,ui} from './game.js'
import {releaseMouse} from './input.js'
import {view,desk,onDesk,askBook} from './nature-book.js'

// {name, lines (said by turns), how: [question, answer], got: {book, all, step(pay)}, who: () => the figure, there: () => whether one still stands
// there}. Gives {open, close, talk}: open when one comes in, close when one leaves.
export function keeper(book,{name,lines,how,got,who,there}){
  const S=N.books[book];let said='',off=null
  function talk(){
    if(!there())return
    const b=view(book),n=b?S.rules.names.filter(k=>b.seen[k]).length:0,due=b&&N.steps(book).find(([m])=>n>=m&&!b.steps.includes(m)),left=b?S.rules.names.filter(k=>!b.seen[k]&&!b.hints.includes(k)).length:0
    releaseMouse()
    ui.choose(name+' · '+S.seller.name,(said||lines[Math.floor(G.elapsed/9)%lines.length])+' '+N.words(book).seen+' '+n+' / '+N.total(book)+'.',[
      ...b&&!b.own?[['Osta '+S.title+' · €'+S.price,()=>desk(book,'book')]]:[],
      ...due&&b.own?[['Võta auhind vastu · €'+due[1],()=>desk(book,'prize')]]:[],
      ...left?[['Küsi vihjet · €'+S.hint,()=>desk(book,'hint')]]:[],
      [how[0],()=>{said=how[1];talk()}],
      ['Aitäh, nägemist',()=>{said=''}]],{who:who()})
  }
  function answer(m){
    if(!there()||m.view&&m.view.book!==book)return // B2212: another book sold in the same room
    said=m.error?'„'+m.error+'.“'.replace('..','.'):m.got==='hint'?'„'+N.hintText(book,m.kind)+'“':m.got==='book'?got.book:m.all?got.all:got.step(m.pay)
    talk()
  }
  return {talk,open(){said='';askBook(book);off?.();off=onDesk(answer)},close(){off?.();off=null;said=''}}
}
