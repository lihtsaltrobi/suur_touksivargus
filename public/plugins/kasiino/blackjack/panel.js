// B2081: what stands over a blackjack table for the player who sits at it: the bar above, the chips and buttons below are the roulette's (rulett/panel.js); its
// own are the small words on the cloth: what each hand counts, who has bet how much.
import {mount as bar,esc} from '../rulett/panel.js'
import {over} from '../../../screen.js'
export {esc}

const CSS=`
#rl.bj :is(.last,.who,.marks){display:none}
body.rl-on #objective{visibility:hidden}
#rl.bj .cloth{cursor:pointer}#rl.bj .cloth.shut{cursor:default}
#rl.bj .words{position:absolute;inset:0;overflow:hidden}
#rl .word{position:absolute;left:0;top:0;padding:0 8px;font-size:17px;line-height:24px;background:var(--ink);color:#fff;white-space:nowrap;will-change:transform}
#rl .word.own{font-size:22px;line-height:30px}
#rl .word.bet{font-size:14px;line-height:20px;max-width:150px;overflow:hidden;text-overflow:ellipsis}
#rl .word.turn{background:var(--gold);color:var(--ink)}
#rl .word.won{background:var(--mint);color:var(--ink)}
#rl .word.lost{color:var(--dim)}
@media(max-height:420px),(max-width:760px){
  #rl .word{font-size:15px;line-height:20px;padding:0 6px}#rl .word.own{font-size:18px;line-height:24px}#rl .word.bet{font-size:12px;line-height:16px;max-width:110px}
}`
export function mount(o){
  const ui=bar({...o,kind:'bj'}),style=document.createElement('style'),box=document.createElement('div');style.textContent=CSS;box.className='words';over(style,ui.root);over(box,ui.root);ui.cloth.after(box)
  // [{x, y (px), text, kind}]: each word with its middle there.
  ui.words=list=>{
    while(box.children.length<list.length)box.append(document.createElement('div'))
    for(let i=0;i<box.children.length;i++){
      const d=box.children[i],m=list[i];if(d.hidden!==!m)d.hidden=!m;if(!m)continue
      const kind='word '+m.kind;if(d.className!==kind)d.className=kind;if(d.textContent!==m.text)d.textContent=m.text
      const to='translate('+m.x.toFixed(1)+'px,'+m.y.toFixed(1)+'px) translate(-50%,-50%)';if(d.style.transform!==to)d.style.transform=to
    }
  }
  return ui
}
