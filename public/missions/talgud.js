// B2109: the waste firm's story, 5 „Talgud“ (docs/waste-story.md): a whole district tidies the wood where the family has buried things for
// twenty years. One leads it to the right place or away from it, and then stands in a clearing with a spade on one side and a cup on the
// other. What is decided: koht, kasi. The end is read by the two chapters that follow: endOf() of waste-story-rules.js.
import {at,ground} from '../waste-story-places.js'
import {some} from '../waste-story-people.js'
import {offered,spoken,last} from '../waste-story-rules.js'
const A=(u,v,a)=>at('mets',u,v,a),t='tootaja',v='vanahaerra',s='saask',r='virve',PI=Math.PI
const crowd=[{who:'mari',at:A(-13.4,1.4,PI)},{who:'harri',at:A(-8,.8,PI-.4)},{who:'tiiu',at:A(-10.6,2,PI)},{who:'kolk',at:A(9.6,-4.6,.6)}]
const away={...A(11,6),r:3.4},pine={...A(-1.4,-9.6),r:3.4}
const signs=[A(-8.4,-5.6),A(-7.2,-5.4),A(-6,-5.4),A(-9.4,-5.8),A(-5.2,-5),A(-10.2,-5.6)]
const mooda=c=>c.koht==='mooda',leiavad=c=>c.koht==='leiavad',drop=[{who:'mari',text:'Supp maas! Õnneks on mul teine pada. Alati on teine pada.'}]
export const mission={
  id:'talgud',side:'prygi',owner:true,friend:70,title:'Talgud',line:'Terve linnaosa koristab metsa. Labidad on kõigil käes.',
  start:{...A(0,16,0),label:'Talgud, Kloostrimetsa'},minutes:7,people:[1,4],pay:90,with:[t],gentle:true,
  solid:ground('mets'),folk:some(v,s,r,'kenno','kolk','mari','harri','tiiu'),
  steps:[
    {id:'kogu',text:'Vanahärra avab talgud',cp:A(0,12,0),hour:11,stand:[...crowd,{who:'kenno',at:A(4.6,2.6,1.2)},{who:v,at:A(-1,-1,PI)},{who:s,at:A(5,-2.4,PI-.5)}],do:[
      {kind:'reach',text:'Mine kõnet kuulama',at:A(-.6,3.4),r:4,talk:[{who:'kenno',text:'Onu peab kõne. Plaksuta siis, kui mina plaksutan. Ma eksin ka vahel.'}]},
      {kind:'choose',id:'koht',secs:90,text:'Kõvera männi all on koht, mida keegi leidma ei pea. Rahvas ootab, kuhu sina nad saadad.',options:[{id:'mooda',text:'Vii rahvas männist eemale'},{id:'leiavad',text:'Saada rahvas männi juurde'}],
        talk:[{who:v,text:'Mets on meie kõigi oma. Palun, ärge kaevake sügavalt. Juured on tundlikud.'},{who:t,text:'Kakskümmend aastat on nad siia midagi matnud. Mänd on sellest kõveraks läinud.',wait:1},{who:s,text:'Kena mänd. Kas keegi on selle alt juba riisunud?',wait:1}]}
    ]},
    {id:'too',text:'Talgulised vajavad juhatamist',cp:A(0,8,0),hour:12,stand:[...crowd,{who:v,at:A(-1,-1,PI)},{who:s,at:A(5,-2.4,PI-.5)}],do:[
      {kind:'carry',when:mooda,text:'Pane sildid valesse kohta',name:'silt',thing:'silt',n:[3,.6],items:signs,to:away,talk:[{who:t,text:'Silt „Siit alustame“. Panen sinna, kus ei ole midagi. Nagu päris linnaplaneerija.'}]},
      {kind:'carry',when:leiavad,text:'Pane sildid kõvera männi juurde',name:'silt',thing:'silt',n:[3,.6],items:signs,to:pine,talk:[{who:t,text:'Silt „Siit alustame“ otse männi alla. Vanahärra hammustas praegu lusikat.'}]},
      {kind:'carry',when:mooda,text:'Vii supp valesse kohta. Rahvas tuleb järele',name:'supp',thing:'supp',n:1,load:.62,gentle:3.9,up:.6,items:[A(-10.6,-1.8)],to:away,quips:{drop},talk:[{who:'mari',text:'Kuhu supp läheb? Supp läheb ära! Inimesed, supi järele!'}]},
      {kind:'carry',when:leiavad,text:'Vii supp männi juurde. Rahvas tuleb järele',name:'supp',thing:'supp',n:1,load:.62,gentle:3.9,up:.6,items:[A(-10.6,-1.8)],to:pine,quips:{drop},talk:[{who:'harri',text:'Kus supp, seal mina. Kas siin võib kaevata, kuni see jahtub?'}]},
      {kind:'use',when:mooda,text:'Aja kopp kraavi, enne kui see männini jõuab',name:'kopp',thing:'puks',verb:'Tõmba valet kangi',n:1,secs:6,spots:[A(11,-6.4)],talk:[{who:'kolk',text:'Minu kopp! Ma laenasin selle! Ära näpi seda kangi! Just seda!'}]},
      {kind:'use',when:leiavad,text:'Kaeva kõvera männi all',name:'mänd',thing:'labidas',verb:'Kaeva',n:2,secs:8,spots:[A(-2.6,-9.4),A(-5.6,-9.6)],talk:[{who:'tiiu',text:'Siin on midagi kõva! Ja veel midagi! Ja see on klaver!'},{who:v,text:'Juured. Ma ju ütlesin.',wait:1}]}
    ]},
    {id:'lagendik',text:'Lagendikule jäi neli inimest',cp:A(0,5,0),bring:true,hour:16.5,stand:[{who:v,at:A(-5.4,-6.6,PI+.5)},{who:s,at:A(1.4,-6.2,PI-.6)},{who:r,at:A(3.6,-3.4,PI-.9),when:c=>c.virve==='jaab'||c.virve==='saask'},{who:r,at:A(-7.6,-4.6,PI+.7),when:c=>c.virve==='vana'}],do:[
      {kind:'reach',text:'Mine kõvera männi juurde',at:A(-2,-3.4),r:4,
        talk:[{who:v,when:mooda,text:'Rahvas läks koju. Kaks tonni prügi ja mitte ühtegi küsimust. Ilus päev.'},{who:v,when:leiavad,text:'Kakskümmend aastat vaikust. Ja siis tuled sina supiga.'},{who:s,text:'Meid on siin vähe. Nii on parem rääkida. Või kaevata.',wait:.6}]},
      {kind:'choose',id:'kasi',secs:120,text:'Nüüd tuleb valida, kumb käsi.',
        options:[{id:'labidas',text:'Võta labidas: „Kata kinni.“',when:c=>offered(c,'labidas')},{id:'tass',text:'Võta tass: „Või istu natuke.“',when:c=>offered(c,'tass')}],
        talk:[{who:v,when:c=>offered(c,'labidas'),text:'Kata kinni. Rohkem ma ei palu. Täna.'},{who:v,when:c=>!offered(c,'labidas'),text:'Sulle ma labidat ei paku. Sa kaevaksid vales suunas.'},{who:s,when:c=>offered(c,'tass'),text:'Või istu natuke. Kohv on kuum ja mul ei ole kiiret.'},{who:s,when:c=>!offered(c,'tass'),text:'Teist tassi ma täna kaasa ei võtnud. Kahju.'},
          {who:r,when:c=>c.virve==='jaab'||c.virve==='saask',text:'Ma olen sinu poolel. See on mul esimest korda kirjas.'},{who:r,when:c=>c.virve==='vana',text:'Ära minu poole vaata. Mina ainult loen labidaid.'}]}
    ]},
    {id:'ots',text:'Töötaja ütleb, mida ta arvab',cp:A(0,3,0),hour:16.5,stand:[{who:v,at:A(-5.4,-6.6,PI+.5)},{who:s,at:A(1.4,-6.2,PI-.6)}],do:[
      {kind:'use',when:c=>c.kasi==='labidas',text:'Kata auk kinni',name:'auk',thing:'labidas',verb:'Kata kinni',n:2,secs:8,spots:[A(-2.6,-9.4),A(-5.6,-9.6)],talk:[{who:v,text:'Nii. Ühtlaselt. Daaliad armastavad seda kohta.'}]},
      {kind:'use',when:c=>c.kasi==='tass',text:'Joo Sääsega kohvi',name:'tass',thing:'tass',verb:'Joo kohvi',n:1,secs:8,spots:[A(.6,-4.6)],talk:[{who:s,text:'Alusta kust tahad. Mina alustaksin külmkapist.'}]},
      {kind:'hold',text:'Kuula, mida töötaja arvab',secs:20,r:5,spots:[A(-1,1)],
        talk:[...spoken().map(l=>({who:t,...l})),{who:t,when:c=>c.kasi==='labidas',text:last.pere},{who:t,when:c=>c.kasi==='tass',text:last.aus}]}
    ]}
  ]
}
