// B2109: the waste firm's story, 3 „Leida juubel“ (docs/waste-story.md): a long table at the summer house, six potato salads, a dog with a
// grey book, a cake, a sauna where everybody tells the truth, and a toast that says too much. What is decided: toost.
import {at,ground} from '../waste-story-places.js'
import {some,cast} from '../waste-story-people.js'
const A=(u,v,a)=>at('suvila',u,v,a),t='tootaja',l='leida',k='kenno',v='vanahaerra',r='virve',PI=Math.PI
const towel=id=>({...cast[id],profile:{...cast[id].profile,kit:4,gear:0}})
const guests=[{who:l,at:A(1,1.6,PI)},{who:v,at:A(5.6,3,1.3)},{who:r,at:A(-6.2,1.2,PI-.5)},{who:'kolk',at:A(6.6,7.2,.6)},{who:'mari',at:A(-4.4,5.6,.4)},{who:'harri',at:A(-.6,6.6,.1)},{who:'tiiu',at:A(3,6.6,-.2)}]
const talks=[A(-4.6,7.4),A(-.6,8.6),A(3,8.6),A(8.4,8.4),A(7.4,1.4),A(-7.8,3)]
export const mission={
  id:'juubel',side:'prygi',owner:true,friend:70,title:'Leida juubel',line:'Leida saab seitsekümmend. Sina vastutad prügi eest, nii pääsed igale poole.',
  start:{...A(-1,16,0),label:'Leida suvila, Kloostrimetsa'},minutes:8,people:[1,4],pay:100,with:[t],gentle:true,hour:16,
  solid:ground('suvila'),folk:{...some(v,k,l,r,'kolk','mari','harri','tiiu'),kennos:towel(k),kolks:towel('kolk'),vanas:towel(v)},
  steps:[
    {id:'laud',text:'Juubelilauas räägitakse palju',cp:A(-1,13,0),stand:[...guests,{who:k,at:A(-2.8,1.6,PI)}],do:[
      {kind:'hold',text:'Käi laua ümber ja kuula, mida räägitakse',name:'jutt',n:6,r:3,secs:5,spots:talks,
        talk:[{who:l,text:'Prügimees! Tule edasi. Kõik kuus kartulisalatit tuleb ära kiita. Eraldi.'},{who:t,text:'Võta kott kätte. Kotiga inimest ei näe keegi.',wait:1}],
        quips:{done0:[{who:'mari',text:'Minu salatis on hapukurk. Teiste omades on süütunne.'}],done1:[{who:'harri',text:'Sadamas käiakse öösiti. Mina ei tea midagi, ma ainult müün paati.'}],done2:[{who:'tiiu',text:'Leida ütles eile, et Kenno saab ise hakkama. Siis me kõik naersime.'}],
          done3:[{who:'kolk',text:'Minu kolmas kott läheb alati siia perekonda. Arva, miks see mul tühi on.'}],done4:[{who:v,text:'Salatit kiida valjult. Ülejäänust räägi vaikselt.'}],done5:[{who:r,text:'Mina ainult loen taldrikuid. Harjumus. Kakskümmend kolm. Üks on puudu.'}]}}
    ]},
    {id:'koer',text:'Koer jooksis halli vihikuga minema',cp:A(-2,11,0),stand:[...guests,{who:k,at:A(-2.8,1.6,PI)}],do:[
      {kind:'stray',look:'koer',name:'Kviitung',power:'koeral jaksu',flat:'koer on väsinud',verb:'Võta Kviitungil rihmast',home:'vii ta Virve juurde',text:'Püüa Kviitung kinni. Tal on hall vihik',tire:260,from:4,to:{...A(-7.4,2.4),r:3},
        way:[A(-18,16),A(-8,18.5),A(4,18),A(17,16),A(18.5,4),A(18,-8),A(16.5,-16),A(4,-17),A(-6,-17),A(-17,-16),A(-18.5,-5),A(-19,6)],lost:'Kviitung kadus metsa ja tuli üle aia tagasi. Vihik on ikka suus.',
        talk:[{who:r,text:'Kviitung! Ei! See ei ole kont! See on kakskümmend aastat!',wait:.3},{who:v,text:'Mis raamat see on, Virve?',wait:1},{who:r,text:'Retseptid. Kartulisalati omad.'}],
        quips:{stuck:[{who:t,text:'Nurgas! Ilus koer. Anna onule raamatupidamine.'}],flat:[{who:t,text:'Ta istus maha. Mina istuks ka.'}],led:[{who:r,text:'Aitäh. Kui sa seda lugesid, siis sa ei lugenud.'}]}}
    ]},
    {id:'tort',text:'Tort tuleb verandale viia',cp:A(-1,11,0),stand:guests,do:[
      {kind:'carry',text:'Vii tort verandale. Ära jookse',name:'tort',thing:'tort',n:1,load:.62,gentle:3.9,up:.95,ahead:.55,items:[A(-1,12.6)],to:{...A(2.2,-1.8),r:3},
        talk:[{who:l,text:'Seitse küünalt, üks iga kümne aasta kohta. Kui see kukub, siis ma mäletan.'},{who:t,text:'Kõnni. Ära hinga. Või hinga, aga vaikselt.',wait:1}],
        quips:{drop:[{who:l,text:'Kukkus? Mul on varuks veel üks. Ma tunnen oma külalisi.'},{who:l,text:'See oli varutort. Nüüd on varutordi tort.'}]}}
    ]},
    {id:'saun',text:'Saunas räägitakse tõtt, kuni leili jätkub',cp:A(6.4,0,0),hour:19,stand:[{who:'kennos',at:A(7.2,-3.9,PI)},{who:'kolks',at:A(8.9,-3.5,PI-.2)},{who:'vanas',at:A(10.6,-4,PI-.5)}],do:[
      {kind:'reach',text:'Mine sauna juurde',at:A(8.6,-2),r:4,talk:[{who:'kennos',text:'Tule leili! Saunas räägitakse tõtt. Reegel on selline.'}]},
      {kind:'answer',listen:true,text:'Küsi, kuni leil lõpeb',most:4,secs:13,lost:'Leil sai otsa ja kõik valetavad jälle. Viska uus kulbitäis.',asks:[
        {who:'kolks',text:'Küsi kiiresti. Leil lõpeb ja siis ma olen jälle Kolk.',options:[{text:'Miks su kolmas kott tühi on?',ok:true,who:'kolks',say:'Selle võtab Vanahärra. Iga kuu. Ma olen kakskümmend aastat kahe kotiga elanud.'},{text:'Miks sa mind vihkad?',ok:true,who:'kolks',say:'Ma ei vihka. Sa läksid ära ja mul ei ole nüüd kedagi, kellele karjuda.'},{text:'(Ole vait)',wait:true,who:'kolks',say:'Vaikid? No siis higista.'}]},
        {who:'kennos',text:'Minult ka! Keegi ei küsi minult kunagi midagi päris.',options:[{text:'Kas sa tahad seda ametit?',ok:true,who:'kennos',say:'Ma tahtsin pagariks. Onu ütles, et jahu teeb ülikonna valgeks.'},{text:'Mis sadamas on?',ok:true,who:'kennos',say:'Seda ma ei tohi öelda. Aga see on väga tume ja käib nina peal.'},{text:'(Ole vait)',wait:true,who:'kennos',say:'Näed. Keegi ei küsi.'}]},
        {who:'vanas',text:'Üks küsimus. Vali see hoolega.',options:[{text:'Kas sa kahetsed midagi?',ok:true,who:'vanas',say:'Ühte daaliat. Ja üht venda. Daalia oli punane.'},{text:'Kes tegelikult otsustab?',ok:true,who:'vanas',say:'Leida. Aga seda ma ütlesin leilis. Väljas ma seda ei öelnud.'},{text:'(Ole vait)',ok:true,wait:true,who:'vanas',say:'Sina õpid. Leil on otsas.'}]}]}
    ]},
    {id:'kenno',text:'Kenno tõuseb toosti ütlema',cp:A(-1,10,0),hour:20.5,stand:[...guests,{who:k,at:A(-2.8,1.6,PI)}],do:[
      {kind:'reach',text:'Mine laua juurde',at:A(-1,7.6),r:4,talk:[{who:k,when:c=>c.kapp==='peida',text:'Sina! Sa ütlesid, et kappi ei olnud. Ma magasin kaks ööd papi peal.'},{who:k,when:c=>c.kapp==='kennole',text:'Minu sõber! See, kes andis kapi. Istu minu kõrvale.'},{who:k,when:c=>c.kapp==='politsei',text:'Tere. Ma istun sinust kaugemale. Ema tahtis nii.'}]},
      {kind:'choose',id:'toost',secs:60,text:'Kenno nimetas toostis sadama kaupa. Laud jäi vait. Kõik vaatavad sind.',options:[{id:'nali',text:'Tee nali: ta räägib oma prillidest'},{id:'vaiki',text:'Vaata taldrikut ja vaiki'},{id:'leida',text:'Las Leida küsib ise'}],
        talk:[{who:k,text:'Emale! Kes õpetas mulle, et töö on töö ja sada kasti prille ühe ööga on ka töö!'},{who:v,text:'Kenno.',wait:.6},{who:l,text:'Mis prille, Kenno?',wait:.6}]},
      {kind:'hold',text:'Jää lauda, kuni jutt edasi läheb',secs:16,r:5,spots:[A(-1,7.6)],
        talk:[{who:l,when:c=>c.toost==='nali',text:'Ha. Ta kannab neid öösel ka. Isa oli tal sama loll. Sööge salatit.'},{who:v,when:c=>c.toost==='nali',text:'Hea nali. Ma jätan selle meelde. Sinu ka.'},
          {who:l,when:c=>c.toost==='vaiki',text:'Vaikus. Selge. Kes tahab veel salatit, tõstab käe.'},{who:k,when:c=>c.toost==='vaiki',text:'Ma mõtlesin lugemisprille. Paljudele. Halva nägemisega inimestele.'},
          {who:l,when:c=>c.toost==='leida',text:'Kenno. Tule kööki. Võta prillid kaasa. Kõik sada kasti.'},{who:k,when:c=>c.toost==='leida',text:'Ema, siin on inimesed.'},
          {who:r,text:'Sa oled autoga, jah? Viid mu koju. Kohver on juba pakitud.',keep:true}]}
    ]},
    {id:'kohver',text:'Virve tahab koju, kohver kaasas',cp:A(-1,10,0),hour:21,stand:[{who:r,at:A(-4.6,14.6,-.4)}],do:[
      {kind:'carry',text:'Vii Virve kohver värava juurde',name:'kohver',thing:'kohver',n:1,load:.8,up:.45,items:[A(-6.4,3)],to:{...A(-2.6,15.4),r:3},
        talk:[{who:r,text:'Koju tähendab lihtsalt ära siit. Edasi ma võtan takso. Ma helistan sulle.'},{who:t,when:c=>c.raamat==='loe',text:'Saaremaa. Üksteist kuud. Tal sai vist aeg enne otsa.',wait:1},{who:t,text:'Raske kohver. Kodus käivad inimesed kergemate asjadega.',wait:1}]}
    ]}
  ]
}
