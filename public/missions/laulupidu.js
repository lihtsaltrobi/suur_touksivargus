// B2111: the honest road, 7 „Laulupidu“: a hundred thousand people sing before the arch and then go home without their cups. What is decided: pidu. Cups that
// come back, sacks for the people, or as cheap as it gets; how much is left on the square at night is what was decided.
import {at} from '../waste-story-places.js'
import {some} from '../waste-story-people.js'
const L=(u,v,a)=>at('laul',u,v,a),k='kaja',m='mari',h='harri',i='tiiu',a='arvo',t='tootaja',PI=Math.PI,lorry={id:'auto',type:'BinLorry',...L(-21,27.4,PI/2),color:0x3b7f4a}
const choir=[{who:m,at:L(-2.4,8,0)},{who:h,at:L(0,8.4,0)},{who:i,at:L(2.4,8,0)}],away=[{who:h,at:L(8,24,PI-.4)},{who:i,at:L(9.8,23.4,PI/2)}]
const carts=[{...L(-14,24.4),r:3},{...L(15,23.4),r:3}],field={up:.19,...L(0,12.4),a:1.23,w:52,d:19}
const night=(when,n,secs,need,talk,quips)=>({kind:'sweep',when,text:'Korista tantsuväljak, enne kui valve tuled kustutab',name:'praht',field,to:carts,hold:14,n,secs,need,home:'kaldteele',lost:'Tuled kustusid ja Arvo astus topsi peale. Alusta uuesti.',talk,quips})
const tipped=[{who:t,text:'Tühi! Järgmine! Mul on tunne, et topsid paljunevad.'},{who:t,text:'Seal oli üks taskurätt. Märg. See oli küll ilus laul.'}],full=[{who:t,text:'Kott on täis. Kott ütles „krõks“. Vii ära.'}]
export const mission={
  id:'laulupidu',side:'prygi',owner:true,friend:60,title:'Laulupidu',line:'Sada tuhat inimest laulab. Pärast peab keegi topsid kokku korjama.',
  start:{...L(0,30,0),label:'Tallinna lauluväljak'},minutes:6,people:[1,4],pay:85,with:[t],
  folk:some(k,m,h,i,a),
  steps:[
    {id:'enne',text:'Lauluväljakul proovitakse hääli',cp:L(0,28,0),hour:17,cars:[lorry],stand:[...choir,{who:a,at:L(5.4,17,PI)}],do:[
      {kind:'reach',text:'Mine Arvo juurde',at:L(3.6,19),r:3,talk:[{who:a,text:'Teie! See, see... prügi! Tere! Sada tuhat inimest ja igaühel on tops. Ma ainult ütlen.'},{who:h,text:'Mina laulan bassi. Bass on see, mida ainult põrand kuuleb.',wait:.4}]},
      {kind:'choose',id:'pidu',secs:120,text:'Kuidas sada tuhat topsi maha ei jää?',options:[{id:'tops',text:'Pestavad topsid ja pandiraha'},{id:'rahvas',text:'Anna kotid rahva kätte'},{id:'saast',text:'Las viskavad maha. Öösel vaatame'}],
        talk:[{who:t,text:'Pestav tops maksab. Kott maksab vähem. Mitte midagi maksab hommikul.'},{who:i,text:'Mina joon oma tassist. Mul on see kaasas juba viiendat pidu.',wait:.4}]}
    ]},
    {id:'laul',text:'Väravad on lahti ja rahvas tuleb',cp:L(0,28,0),hour:19,cars:[lorry],stand:choir,do:[
      {kind:'carry',when:c=>c.pidu==='tops',text:'Vii topsikastid laua juurde, enne kui koor janu tunneb',name:'topsid',thing:'topsid',n:[3,.6],load:.78,items:[L(-18.4,24.6),L(-17,24.8),L(-18.4,23.2),L(-17,23.2),L(-15.6,24.6),L(-15.6,23.2)],to:{...L(3,12),r:3},
        talk:[{who:m,text:'Viiskümmend senti panti! Ma joon seitse korda ja saan rikkaks!'},{who:h,text:'Tops on päris! Kas sellega võib kokku lüüa? Klirr! Võib!',wait:2}]},
      {kind:'use',when:c=>c.pidu==='rahvas',text:'Jaga kotirullid rahvale',name:'kotid',thing:'kotirull',verb:'Anna kotid',n:[4,.5],secs:3,spots:[L(-4.4,11),L(4.6,10.6),L(-12,14),L(12,13),L(-20,9),L(20,8),L(0,14)],
        talk:[{who:m,text:'Kott igale reale! Aldid korjavad vasakult, tenorid paremalt!'}],quips:{done0:[{who:h,text:'Mina hoian kotti. See on ka hääleliik.'}],done1:[{who:i,text:'Sopranid tahavad roosat kotti. Ma ütlesin, et sinine on ka kõrge toon.'}],done2:[{who:t,text:'Nad juba korjavad! Laulavad ja korjavad! Ma lähen ka üle põlve nutma.'}]}},
      {kind:'hold',when:c=>c.pidu==='saast',text:'Oota laulu lõppu. Ära vaata maha',secs:20,r:5,spots:[L(0,13)],
        talk:[{who:i,text:'Kuhu ma topsi panen? Maha? No kui te ütlete.'},{who:h,text:'Mul on neid juba viis. Ma ehitasin torni. Torn kukkus.',wait:.5},{who:t,text:'Ma vaatasin maha. Ma ei oleks pidanud maha vaatama.',wait:.5}]}
    ]},
    {id:'oo',text:'Rahvas läks koju. Väljak jäi',cp:L(0,28,0),bring:true,hour:22.6,cars:[lorry],stand:away,do:[
      night(c=>c.pidu==='tops',[30,12],110,.9,[{who:t,text:'See ongi kõik? Kolmkümmend asja. Ja üks king. King on pandita.'}],{tipped,full,half:[{who:h,text:'Ma leidsin pandiraha! Kaks eurot! Pidu tasus ära!'}]}),
      night(c=>c.pidu==='rahvas',[44,16],130,.9,[{who:t,text:'Suurem osa on kottides. Need siin jäid nende alla, kes tantsisid.'}],{tipped,full,half:[{who:i,text:'Meie rida on puhas! Me käisime oma rea ise üle! Kaks korda!'}]}),
      night(c=>c.pidu==='saast',[78,30],165,.8,[{who:t,text:'Oh sa. Väljak on valge. Detsembris oleks see ilus.'},{who:i,text:'Ma panin oma topsi maha. Te ju ütlesite. Nüüd ma aitan. Natuke.',wait:2}],{tipped,full,half:[{who:t,text:'Pool! Ainult pool! Mu selg laulab teist häält!'}]})
    ]},
    {id:'ots',text:'Kell on hilja ja kaar on pime',cp:L(0,28,0),hour:23.5,cars:[lorry],stand:[...away,{who:k,at:L(-2.6,21,PI)}],do:[
      {kind:'hold',text:'Istu hetk Kaja kõrvale',secs:15,r:5,spots:[L(-1.6,24)],
        talk:[{who:k,when:c=>c.pidu==='tops',text:'Ma otsisin ühte topsi, mida pildistada. Ei leidnud. Pildil on nüüd tühi väljak.'},{who:k,when:c=>c.pidu==='rahvas',text:'Pealkiri: „Bassid korjasid kõige rohkem.“ Harri palus seda. Ma ei kontrollinud.'},{who:k,when:c=>c.pidu==='saast',text:'Ma pildistasin kell kümme. Ja kell pool kaksteist. Panen need pildid kõrvuti.'},
          {who:t,when:c=>c.pidu!=='saast',text:'Kuuled? Keegi laulab bussis edasi. Buss laulab ka.',keep:true},{who:t,when:c=>c.pidu==='saast',text:'Me hoidsime kokku nelikümmend eurot. Mu selg küsib, kuhu need läksid.',keep:true},{who:h,text:'Järgmine pidu on viie aasta pärast. Ma jään siia. Siis ma ei pea parkima.',keep:true}]}
    ]}
  ]
}
