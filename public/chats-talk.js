// B1517: what the Estonian pairs on the pavements (B1334, chats.js) really say, voiced by Chatterbox: short talks
// of four lines, a man's lines (m) to a man, a woman's (w) to a woman; in a pair of two men or two women the
// second one speaks in another voice (m2, w2), so it never sounds like one person talking to themselves. A pair takes a talk that fits who they are,
// by its seed; the voice clips are public/voice/<voiceId(text)>.ogg (tools/voice-lines.mjs puts them first).
// Pure, for chats.js, the extractor and the tests.
export const talks=[
  {pair:'mw',lines:[['m','Kas sa nägid, tramm oli täna jälle täis?'],['w','Nägin. Ma läksin jala, oli kiirem.'],['m','Tõuksiga oleks veel kiirem olnud.'],['w','Kui keegi poleks seda ära varastanud.']]},
  {pair:'mw',lines:[['w','Kas sa vihmavarju võtsid?'],['m','Ei, ilmateade lubas päikest.'],['w','Ilmateade lubab alati päikest.'],['m','Siis ma ostan uue vihmavarju.']]},
  {pair:'mw',lines:[['m','Kuule, kus siin lähim kohvik on?'],['w','Nurga taga, aga seal on alati järjekord.'],['m','Järjekord on hea märk.'],['w','Või siis on kohvimasin jälle katki.']]},
  {pair:'mw',lines:[['w','Mu naaber ehitab juba kolmandat kuud.'],['m','Mida ta seal ehitab?'],['w','Seda ei tea keegi. Aga trell käib iga hommik.'],['m','Võib-olla ehitab ta trelli.']]},
  {pair:'mm',lines:[['m','Kas sa mängu eile nägid?'],['m2','Nägin küll. Kohtunik oli pime.'],['m','Kohtunik on alati pime, kui meie kaotame.'],['m2','Just. Täpselt nii.']]},
  {pair:'mm',lines:[['m','Bensiin läks jälle kallimaks.'],['m2','Ma ostsin tõuksi. Pole muret.'],['m','Aga talvel?'],['m2','Talvel ma jalutan ja kurdan.']]},
  {pair:'mm',lines:[['m','Kuule, mu auto ei käivitunud täna.'],['m2','Aku on tühi. Külmaga juhtub.'],['m','Või siis on keegi selle ära varastanud.'],['m2','Siis ta käivituks küll, lihtsalt mitte sinu jaoks.']]},
  {pair:'mm',lines:[['m','Kas sa kalal käisid?'],['m2','Käisin. Ei saanud midagi.'],['m','Aga ilm oli ilus?'],['m2','Ilm oli ka halb. Aga termos oli soe.']]},
  {pair:'ww',lines:[['w','Kas sa jõulukingid oled juba ostnud?'],['w2','Ei ole. Ma alustan alati kakskümmend kolmandal.'],['w','Siis on poed ju täis.'],['w2','Just see ongi traditsioon.']]},
  {pair:'ww',lines:[['w','Mu kass ei tulnud eile õhtul koju.'],['w2','Oh ei. Kas ta on nüüd tagasi?'],['w','Jah, hommikul istus ukse taga, nagu midagi poleks juhtunud.'],['w2','Kassid on sellised. Elavad oma elu.']]},
  {pair:'ww',lines:[['w','Turul olid täna maasikad.'],['w2','Detsembris? Kust nad need said?'],['w','Ma ei küsinud. Hind oli selline, et parem ei küsi.'],['w2','Targalt tehtud. Mõned asjad jäägu saladuseks.']]},
  {pair:'ww',lines:[['w','Kas sa uut kohvikut vanalinnas proovisid?'],['w2','Proovisin. Kook oli hea, aga tool oli kõva.'],['w','Toolid on alati kõvad, et keegi kauaks ei jääks.'],['w2','Siis ma võtan järgmine kord kaasa padja.']]}
]
// The talk a pair of people (people: [{woman}]) says: one whose pattern fits them, picked by seed.
export function talkFor(seed,people){
  const w=people.filter(q=>q.woman).length,pair=w===0?'mm':w===2?'ww':'mw'
  const fit=talks.filter(t=>t.pair===pair)
  return fit[(seed>>>0)%fit.length]
}
