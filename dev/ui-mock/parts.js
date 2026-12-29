// B2050: every shared part of window-ui.js in one window, to look at and to copy from. ?small: the small window.
import {windowFrame,choice,toggle,slider,entry,fact,meter,heading,note,actions,action} from '/window-ui.js'
const q=new URLSearchParams(location.search),log=[]
const did=v=>{log.push(v)}
const loud=()=>{const m=meter('Mikrofoni tase');m.set(.7,'Hea');return m}
const big=()=>windowFrame({id:'parts',title:'Akende osad',tab:q.get('tab')||'read',tabs:[['read','Read'],['nupud','Nupud'],['tekst','Tekst']],draw:t=>({
  read:()=>[
    choice('Pildi kvaliteet',[['auto','Automaatne'],['low','Madal'],['mid','Keskmine'],['high','Kõrge']],'auto',did,{help:'Valik: vasak ja parem nool muudavad, vajutus võtab järgmise.'}),
    toggle('Liikumisudusus',false,did,{help:'Lüliti: ainult sees või väljas.'}),
    toggle('Teravussügavus',true,did,{help:'Sama lüliti, sees.'}),
    slider('Muusika helitugevus',70,did,{step:5,help:'Liugur: arv kahe otsa vahel.'}),
    slider('Vaate tundlikkus',100,did,{min:20,max:300,step:10,help:'Liugur, mille algus ei ole null.'}),
    entry('Telefon','O',did,{help:'Rida, mis avab või teeb midagi.'}),
    choice('Joonistaja',[['webgl','WebGL']],'webgl',did,{off:'Brauser ei anna mängule WebGPU-d.',help:'Rida, mida praegu muuta ei saa, jääb alles ja ütleb, miks.'}),
    fact('Mänguaeg','3 h 20 min'),loud()],
  nupud:()=>[note('Üks kollane nupp aknas: see, mida enamasti tahetakse.'),actions(action('Osta · €120',()=>did('go'),'go'),action('Loobu',()=>did('no')),action('Kustuta',()=>did('bad'),'bad'))],
  tekst:()=>[heading('Vahepealkiri'),note('Lühike tekst seal, kus rida ei piisa. Üle kolme rea ei loe keegi.'),fact('Mängijaid',12)]})[t]()})
const small=()=>windowFrame({id:'parts',small:true,title:'Kas lahkud mängust?',draw:()=>[note('Raha ja varustus jäävad alles.'),actions(action('Jään mängu',()=>did('stay'),'go'),action('Lahku',()=>did('leave')))]})
const d=q.has('small')?small():big();d.win.open()
Object.assign(window,{d,log,ready:true})
