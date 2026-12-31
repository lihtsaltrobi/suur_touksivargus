// B2110: the family's road, 4 „Must raamat“: the second meeting. One is trusted now and sees the books. What is decided: luik (what to do about the
// white family), raha (who keeps the black book). What lay in the inspector's car (vihje, from the server) is a sign of who talks to her.
import {at,ground} from '../waste-story-places.js'
import {some} from '../waste-story-people.js'
import {table} from './istung1.js'
const A=(u,v,a)=>at('terrass',u,v,a),v='vanahaerra',l='leida',k='kenno',o='kolk',r='virve',t='tootaja',PI=Math.PI
const jaab=c=>c.virve==='jaab',all=[...table,{who:r,at:A(.6,-1.7,PI/2+.3),when:jaab}]
export const mission={
  id:'istung2',side:'prygi',owner:true,friend:25,title:'Must raamat',line:'Purk on täis ja kapsas ei mahu enam ära. Perekond näitab sulle raamatut.',
  start:{...A(-.4,4.6,0),label:'Söökla Kolmas Kotlet, tagumine laud'},minutes:4,people:[1,4],pay:45,with:[t],gentle:true,hour:20,
  solid:ground('terrass'),folk:some(v,l,k,o,r),
  steps:[
    {id:'laud',text:'Istungil räägitakse luigest',cp:A(-.6,3.6,0),stand:all,do:[
      {kind:'reach',text:'Mine tagumise laua juurde',at:A(-.7,.4),r:3,
        talk:[{who:k,when:c=>c.kastid==='alles',text:'Vaata mu pükse! Need ei lähe enam puhtaks. Ma olen uhke.'},{who:o,when:c=>c.kastid==='kolgile',text:'Mind kuulati kolm tundi üle. Kastide pärast. Kellegi kastide pärast.'},{who:v,when:c=>c.kastid==='tagasi',text:'Lehviga. Nelikümmend aastat selles äris ja mitte kordagi lehviga.'},{who:v,text:'Istu. See tool on nüüd parandatud. Sa oled seda väärt.',wait:.5}]},
      {kind:'answer',listen:true,text:'Kuula, mida luigega teha',most:3,lost:'Kõik rääkisid korraga. Vanahärra pani kahvli käest ja istung algab uuesti.',asks:[
        {who:l,text:'Proua Asta ei ole loll. Kutsume ta lauda. Laua taga on inimesed viisakamad, noad on ju nüri.',options:[{text:'Mida ta tahab?',ok:true,who:l,say:'Sama, mida kõik. Poolt linna ja viimast sõna.'},{text:'Kas ta tuleb?',ok:true,who:l,say:'Kartulisalat toob kõik kohale. Ka need, kes seda ei salli.'}]},
        {who:k,text:'Ei! Kõigepealt hirmutame. Ma lähen tema värava taha ja teen häält. Ma olen harjutanud.',options:[{text:'Mis häält?',ok:true,who:k,say:'Rrraaah! Ema, ei ole midagi. Ma räägin tööasju.'},{text:'Ja kui Villem tuleb?',ok:true,who:k,say:'Siis ma jooksen. Joosta olen ma ka harjutanud.'}]},
        {who:v,text:'Mina ootaks kevadeni. Kevadel on daaliad ja inimesed unustavad vihkamise. Aga mina ei pea enam otsustama.',options:[{text:'Miks mitte?',ok:true,who:v,say:'Põlved. Ja und on vaja. Sellest räägime järgmisel istungil.'},{text:'(Ole vait)',ok:true,wait:true,who:v,say:'Sina juba oskad kuulata. Nüüd õpi rääkima.'}]}]},
      {kind:'choose',id:'luik',secs:90,text:'Mida teha proua Astaga, enne kui ta lauda tuleb?',options:[{id:'raagi',text:'Saada viisakas kiri ja kutse'},{id:'hirm',text:'Las Kenno teeb häält. Kutse saadame pärast'}]}
    ]},
    {id:'raamat',text:'Laual on must raamat',cp:A(-.6,3,0),stand:all,do:[
      {kind:'use',text:'Tee must raamat lahti',name:'must raamat',thing:'ringileht',verb:'Loe raamatut',n:1,secs:4,spots:[A(.3,-.7)],
        talk:[{who:v,text:'Purgiraha tuleb firma raamatusse kirjutada. Eriveod. Natuke korraga, nagu soola.'},{who:l,text:'Kirjuta nii palju, kui päris kliendid sulle maksavad. Pool sellest. Rohkem usub ainult ema.',wait:.6}]},
      {kind:'choose',id:'raha',secs:120,text:'Kes peab sinu musta raamatut?',options:[{id:'leida',text:'Leida: võtab viiendiku, raamat on usutav'},{id:'vana',text:'Vanahärra: võtab neljandiku, raamat kannatab kõige rohkem'},{id:'virve',text:'Virve: võtab vähe, sest ta istub juba sinu kontoris',when:jaab},{id:'ise',text:'Mina ise: peaaegu tasuta, aga raamat kannatab vähe'}],
        talk:[{who:r,when:jaab,text:'Ma lubasin endale, et enam mitte ühtegi vihikut. No hästi. Üks. Must.'},{who:k,text:'Mina ka oskan arvutada! Peast! Peaaegu õigesti!',wait:.5}]},
      {kind:'hold',text:'Kuula, mida Leida Sääse kohta teab',secs:18,r:5,spots:[A(-1,2)],
        talk:[{who:l,when:c=>c.vihje==='prillid',text:'Ma kõndisin Sääse autost mööda. Tagaistmel olid päikeseprillid. Kast täis.'},{who:l,when:c=>c.vihje==='sai',text:'Ma kõndisin Sääse autost mööda. Tagaistmel oli saiakott. Soe veel.'},{who:l,when:c=>c.vihje==='kinnas',text:'Ma kõndisin Sääse autost mööda. Tagaistmel oli prügimehe kinnas. Vasak.'},
          {who:k,when:c=>c.vihje==='prillid',text:'Prille on linnas tuhat paari! Me ise tõime need!',wait:.4},{who:o,when:c=>c.vihje==='sai',text:'Saia ostavad kõik. Mina ostan ka, aga mina söön ise ära.',wait:.4},{who:t,when:c=>c.vihje==='kinnas',text:'Vasak? Mul on vasakuid kolm. Paremad kaovad ära.',wait:.4},
          {who:v,text:'Asi ei tõesta midagi. Aga ma jätan asjad meelde.',wait:.4},{who:v,text:'Sa oled nüüd usaldatud. See tähendab, et me usaldame sind. Ja vaatame järele.',keep:true}]}
    ]}
  ]
}
