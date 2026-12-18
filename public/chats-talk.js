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
  {pair:'ww',lines:[['w','Kas sa uut kohvikut vanalinnas proovisid?'],['w2','Proovisin. Kook oli hea, aga tool oli kõva.'],['w','Toolid on alati kõvad, et keegi kauaks ei jääks.'],['w2','Siis ma võtan järgmine kord kaasa padja.']]},
  // More talks, so a pair goes from one to the next and does not repeat so soon (Andres #21207).
  {pair:'mw',lines:[['m','Lumi tuli jälle maha.'],['w','Ja keegi pole veel kõnniteed lükanud.'],['m','Ma lükkasin oma maja eest ära.'],['w','Siis sa oled tänava kangelane.']]},
  {pair:'mw',lines:[['w','Kas sa ka kuulsid, et bussiliini muudetakse?'],['m','Jälle? Ma alles harjusin vanaga.'],['w','Uus läheb ümber terve linna.'],['m','Siis ma võtan raamatu kaasa.']]},
  {pair:'mw',lines:[['m','Mis sa õhtul teed?'],['w','Mõtlesin, et lähen sauna.'],['m','Hea mõte. Mina vaatan telekat.'],['w','Sina vaatad alati telekat.']]},
  {pair:'mw',lines:[['w','Poes oli täna nii pikk järjekord.'],['m','Kõik ostavad pühadeks.'],['w','Üks mees ostis kakskümmend pakki verivorsti.'],['m','Tal on kas suur pere või suur isu.']]},
  {pair:'mm',lines:[['m','Kas su suvila katus pidas vastu?'],['m2','Pidas. Ainult üks ämber oli all.'],['m','Üks ämber on täitsa hea tulemus.'],['m2','Kevadel panen teise ämbri.']]},
  {pair:'mm',lines:[['m','Kuule, kas sa oled seda uut grilli proovinud?'],['m2','Detsembris? Ei ole.'],['m','Mina grillisin eile. Lumi ümberringi.'],['m2','Eestlane grillib alati, kui tahab.']]},
  {pair:'mm',lines:[['m','Mu poeg tahab tõuksi jõuludeks.'],['m2','Osta talle siis tõuks.'],['m','Ta tahab kahte. Üks on varuks, kui esimene ära varastatakse.'],['m2','Tark poiss. Mõtleb ette.']]},
  {pair:'mm',lines:[['m','Kas sa töölt said vaba päeva?'],['m2','Sain. Aga ülemus helistas kaks korda.'],['m','Siis see polnud päris vaba.'],['m2','Pool vaba. Telefon oli hääletu peal.']]},
  {pair:'ww',lines:[['w','Ma hakkasin hommikuti jooksmas käima.'],['w2','Tõesti? Mitu korda oled käinud?'],['w','Üks kord. Aga tossud on mul uued.'],['w2','Tossud on kõige tähtsam osa.']]},
  {pair:'ww',lines:[['w','Mu ema saatis jälle hoidiseid.'],['w2','Jälle? Sul on ju kapp juba täis.'],['w','Nüüd on ka voodi all kurgid.'],['w2','Talveks oled sa küll valmis.']]},
  {pair:'ww',lines:[['w','Kas sa oled seda uut sarja näinud?'],['w2','Kolm osa vaatasin. Siis jäin magama.'],['w','Mina vaatasin kõik ühe õhtuga.'],['w2','Siis räägi mulle, kes mõrvar on. Ei, ära räägi!']]},
  {pair:'ww',lines:[['w','Ma värvisin köögi seinad ümber.'],['w2','Mis värvi?'],['w','Pakil oli „päikeseline hommik“. Päriselt on see väga kollane.'],['w2','Siis sul on köögis alati päike.']]}
]
// The talk a pair of people (people: [{woman}]) says: one whose pattern fits them, picked by seed.
export function talkFor(seed,people){return talksFor(seed,people)[0]}
// All the talks that fit them, starting from the one picked by seed: the pair goes through them in turn.
export function talksFor(seed,people){
  const w=people.filter(q=>q.woman).length,pair=w===0?'mm':w===2?'ww':'mw'
  const fit=talks.filter(t=>t.pair===pair),k=(seed>>>0)%fit.length
  return [...fit.slice(k),...fit.slice(0,k)]
}
