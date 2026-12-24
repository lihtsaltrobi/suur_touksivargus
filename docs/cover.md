# Mängu kaanepilt (B1987)

Koomiksiruutudest kaas kahes mõõdus: püstine 1600 × 2260 (mängukarbi kuju) ja lai 1200 × 630 linkide jaoks. Lai on `public/cover.jpg`, mille
`index.html` nimetab `og:image` ja `twitter:image` pildiks; täisaadressi paneb server ette (`PUBLIC_ORIGIN`). Kõik tegelased, sõidukid ja kohad on
mängu omad, nimi on mängu enda logo. Nali on tõsidus: väga tõsised inimesed, väga väikesed kuriteod.

| ruut | mis seal on | koht | värvid | püstisel | laial |
|---|---|---|---|---|---|
| varas | Rein lükkab võõrast tõuksi ja vaatab kavalalt, kas keegi nägi | Soo tänav | oranž | suur, müts üle raami | suur, käsi üle raami |
| jaht | politseinik jookseb, patrullautod järel | Uus tänav | öösinine | jah | jah |
| hobune | hobune tankuri ees | tankla | oranž | jah |  |
| limusiin | proua vihmavarju ja limusiiniga, vihma ei saja | kesklinn | roosa | jah | jah |
| tiib | Aino tiivaga vanalinna kohal, surmtõsine | vanalinn | meriroheline | jah |  |
| laht | Tallinn loojangus, selle ees mängu nimi | Tallinna laht | lilla | jah | jah |
| kolimine | auto katusel kapp, tugitool ja diivan | Laagna tee | meriroheline | jah, kapp üle raami | jah, kapp üle raami |
| tank | tank annab tuvile teed | Narva maantee | koobaltsinine | jah |  |
| kajakas | kajakas viib tõuksi üle linna | Tallinna laht | lilla | jah | jah |

## Failid

- `dev/cover-shots.mjs`: **kõik andmed**. Stseenid (kes, kus, mis asendis, kellaaeg), ruutude kohad (`rect`), kui palju tohib üle raami tulla
  (`bleed`: vasak, üla, parem, ala), kaamera (`v`) ja värvid (`ink`).
- `dev/cover-ink.js`: joonistab. Vaikimisi väärtused on seal `defaults`.
- `dev/cover.mjs`: käsud. Lavastus (näitlejad, ilm, kell, tühjad tänavad) on treileri oma: `dev/trailer.mjs`, `dev/trailer-page.js`
  ([trailer.md](trailer.md)).

## Uuesti tegemine

```
DEBUG=1 PORT=8760 node server.mjs
node dev/cover.mjs --url http://127.0.0.1:8760       # mõlemad kaaned kausta .debug/cover ja lai ka faili public/cover.jpg
```

Ühe ruudu kallal töötades jääb brauser lahti ja failid loetakse iga käsuga uuesti:

```
export TRAILER_OUT=.debug/cover
node dev/trailer.mjs serve --cover --url http://127.0.0.1:8760
node dev/trailer.mjs still t-varas,t-tank --at 0 --w 700   # ruut nii, nagu mäng seda näitab: kaamera ja asendi otsimiseks
node dev/trailer.mjs panels t-varas                        # selle ruudu kihid kausta pass
node dev/trailer.mjs draw tall,wide                        # kaaned kihtidest; --only t-varas üks ruut, --w 300 väike
node dev/trailer.mjs close
```

Ainult värvide või joonte muutmiseks piisab käsust `draw` (umbes 15 s).

## Kuidas joonistus tekib

- **Kihid.** Igast ruudust võetakse mängu pilt, tegelaste puhtad värvid ilma valguseta, pindade suund ja kaugus ning kes on kes. Ruut on kaks või
  kolm korda suurem kui kaanel, et jooned jääksid siledad.
- **Vari.** Tegelasi valgustab ruudu enda valgus (`light`), mitte mängu päike. Kandiline kuju silutakse enne ümaraks, siis jääb kolm tooni: hele,
  vari (`shade`) ja sügav vari (`deep`), nende vahel viirutus.
- **Taust.** Linn saab viis tooni tumedast heledani (`ground`), oma värvist jääb kolmandik (`keep`). `black` ja `white` ütlevad, milline osa mängu
  heledusest nendeks jaguneb: kauge ja udune linn tahab kitsamat vahemikku. Taevas on ribadena (`sky`), nende vahel rastritäpid; `sun` lisab päikese.
- **Jooned.** Kõige jämedam on joon tegelase ümber (`heavy`, väiksel tegelasel peenem), siis tema enda servad (`thin`), siis linn (`town`).
- **Üle raami** tulevad ainult need, kelle ruut ise lavale tõi, mitte taust. `late` ruut käib ka mängu nime ette.

Vaata tulemust alati täissuuruses (käed, silmad, ära lõigatud jalad) ja 300 piksli laiusena, nagu seda vestluses näeb.
