// B2110: the family's road, 1 „Tagumine laud“ (docs/waste-story.md): the first meeting in the back room. Everybody at the table wants something of
// their own out of the same job. What is decided (waste-family-rules.js): amet (whose plan), vanne (what one tells the inspector).
import {at,ground} from '../waste-story-places.js'
import {some} from '../waste-story-people.js'
const A=(u,v,a)=>at('terrass',u,v,a),v='vanahaerra',l='leida',k='kenno',o='kolk',t='tootaja',PI=Math.PI
export const table=[{who:v,at:A(-1.9,-2.35,PI),sit:true},{who:l,at:A(-3.3,-1.5,-PI/2),sit:true},{who:k,at:A(2.7,.9,PI-.5)},{who:o,at:A(3.9,-1.2,PI/2+.5)}]
export const mission={
  id:'istung1',side:'prygi',owner:true,friend:25,title:'Tagumine laud',line:'Perekond peab istungit. Tool on katki ja kotlet on kuum.',
  start:{...A(-.4,4.6,0),label:'Söökla Kolmas Kotlet, tagumine laud'},minutes:4,people:[1,4],pay:45,with:[t],gentle:true,hour:20,
  solid:ground('terrass'),folk:some(v,l,k,o),
  steps:[
    {id:'laud',text:'Perekond ootab tagumises lauas',cp:A(-.6,3.6,0),stand:table,do:[
      {kind:'reach',text:'Mine tagumise laua juurde',at:A(-.7,.4),r:3,talk:[{who:k,text:'Sa tulid! Ma hoidsin sulle tooli. Üks jalg on puudu, aga see on meil traditsioon.'},{who:v,text:'Tere tulemast perekonda. Esimene reegel: istu. Teine reegel: söö.',wait:.5}]},
      {kind:'answer',listen:true,text:'Kuula ära, mida igaüks tahab',most:3,lost:'Vanahärra koputas lusikaga vastu klaasi. Istung algab uuesti.',asks:[
        {who:l,text:'Proua Asta valged kastid seisavad meie tänavas. Vii need ära. Vaikselt. Kenno peab kella üheksaks koju saama.',options:[{text:'Kui vaikselt?',ok:true,who:l,say:'Nii, et kastid ise ka aru ei saa.'},{text:'(Ole vait)',ok:true,wait:true,who:l,say:'Täpselt nii vaikselt. Sinust saab asja.'}]},
        {who:k,text:'Minu plaan on parem! Tuled põlevad, muusika mängib ja valvurid arvavad, et see on paraad.',options:[{text:'Mis me sellest saame?',ok:true,who:k,say:'Kolmandiku rohkem raha! Ja au. Peamiselt au.'},{text:'Mis muusika?',ok:true,who:k,say:'Akordion. Ma oskan ühte lugu ja pool teisest.'}]},
        {who:o,text:'Ma tunnen üht nende valvurit. Kolmandik mulle ja ta läheb võileiba ostma. Pikka võileiba.',options:[{text:'Miks sina meid aitad?',ok:true,who:o,say:'Ma ei aita. Ma võtan oma kolmandat kotti tagasi. Tükkhaaval.'},{text:'Aga ülejäänud valvurid?',ok:true,who:o,say:'Neile võileib ei maitse. Nendega pead ise hakkama saama.'}]}],
        talk:[{who:v,text:'Laual on üks töö ja kolm arvamust. Kuula kõiki. Siis otsusta, nagu oleks see sinu mõte.'}]},
      {kind:'choose',id:'amet',secs:90,text:'Kelle plaani järgi te kastid ära viite?',options:[{id:'leida',text:'Leida plaan: vaikselt. Valvurid on unised'},{id:'kenno',text:'Kenno plaan: rohkem raha, aga valvurid on ärkvel'},{id:'kolk',text:'Kolgi plaan: üks valvur vähem, kolmandik läheb talle'}],
        talk:[{who:l,when:c=>c.toost==='leida',text:'Sina ei takistanud mind juubelil. Ma arvestan sellega.'},{who:k,when:c=>c.kapp==='politsei',text:'Ainult mitte Sääske kaasa kutsuda. Sul on see komme.'}]},
      {kind:'choose',id:'vanne',secs:90,text:'Vanahärra küsib viimast asja: mida sa ütled, kui Sääsk küsib?',options:[{id:'vaiki',text:'(Ära ütle midagi)'},{id:'kohv',text:'„Ma pakun talle kohvi.“'},{id:'pakk',text:'„Räägin talle prügist. Kaua ja põhjalikult.“'}],
        talk:[{who:v,text:'Sääsk tuleb igal hommikul su väravasse. Kunagi ta küsib. Mida sina vastad?'}]},
      {kind:'use',text:'Võta laualt hapukapsapurk',name:'purk',thing:'purk',verb:'Võta purk',n:1,secs:2,spots:[A(.3,-.7)],
        talk:[{who:v,when:c=>c.vanne==='vaiki',text:'Hm. Hea vastus. Enamik räägib siin kohas ennast laua alla.'},{who:l,when:c=>c.vanne==='kohv',text:'Kohvi! Ära pane suhkrut. Suhkruga jääb ta kauemaks.'},{who:v,when:c=>c.vanne==='pakk',text:'Prügist. Põhjalikult. Vaene naine.'},
          {who:v,text:'See on sinu purk. Kapsas peal, raha all. Kulutada seda raha ei saa. Veel mitte.'}]},
      {kind:'hold',text:'Kuula, mida Leida ukse peal ütleb',secs:16,r:5,spots:[A(-1,2)],
        talk:[{who:l,text:'Üks asi veel. Sääsk teab asju, mida ta teada ei saaks. Keegi räägib talle.'},{who:v,text:'Keegi siit lauast. Või keegi sinu õuest. Söö rahulikult edasi.',wait:.5},{who:o,text:'Mina see ei ole. Ma ütlen selle igaks juhuks kohe ära.',wait:1},{who:t,text:'Ülemus, nüüd vaatavad nad kõik mind. Miks nad vaatavad mind?',wait:.5}]}
    ]}
  ]
}
