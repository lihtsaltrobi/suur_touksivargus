// B909: one list of the game's made-up business and model names, so no real brand
// shows on a sign, a prompt or a panel. Every name is a playful Estonian parody that
// copies no trademark. Bolt keeps its real name for now (the crew's choice).
export const keep=['Bolt']
// Banks (bank-rules.js ids).
export const banks={kalev:'Kalevipoja Pank',toomas:'Vana Toomase Hoius',veski:'Tuuleveski Krediit'}
// Car makes by vehicle type, shown with the drive prompt (rides.js).
export const cars={Car:'Kärbes 1.4',Estate:'Kombi-Kalle',Van:'Pakipunn',SUV:'Põdramobiil',Sport:'Tuulispask GT',Moto:'Pirita Pörr'}
// Shops and eateries (shop-rules.js ids).
export const shops={kribu:'Kalamaja Kribu-Krabu',purks:'Purksikunn',part:'Pardiburger'}
// Spare names for the next shops, so new ones stay in the same voice.
export const spare=['Sprotisahver','Sõõrikusaar','Tõuksitankla','Kilukarbi Kohvik','Räimeraudtee','Kringliklubi']
// B903: pension sellers on the street; made-up funds, no real fund or bank.
export const pensions={porsas:'Pensionipõrsas',kiik:'Kindla Kiiktooli Fond',kuld:'Kuldsete Aastate Kassa'}
// B923/B918: the four made-up game parties (photo adverts, the campaign bus, city elections). No real party.
export const parties=[
  {id:'tousk',name:'Tõukside Liit',color:'#59f7ac'},
  {id:'seapraad',name:'Seapraadi Erakond',color:'#ffb347'},
  {id:'kass',name:'Vanalinna Kasside Partei',color:'#c58cff'},
  {id:'ratas',name:'Rattarahva Ühendus',color:'#5ab8ff'}
]
export const partyOf=id=>parties.find(q=>q.id===id)
