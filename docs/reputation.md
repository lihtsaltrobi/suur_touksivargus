# Reputation in five directions (B2118)

Rules: `public/fame-rules.js`; store: `server/fame.mjs`; message `maine`: `server/msg/fame.mjs`; panel (I): `public/stats.js`.

- **Five directions**, each -100..100 (Kuulsus 0..100): Seadus (police, officials), Rahvas (ordinary people), Allilm (gangs, dealers), Äri (employers, customers, the bank), Kuulsus (how well known).
- **Only the server writes it.** It hears every pay and fine from the ledger, every crime somebody saw or reported from the wanted level. A page may only say one of the small deeds in `said`, seldom. A crime nobody saw changes nothing.
- **A deed is a habit from 0 to 1**, not points: each time brings the same share (`step`) of what is still missing, half of it is forgotten in `half` days. So repeating brings less and less, one kind of deed alone never takes a direction past about 47, and large things last longer.
- **The old score** (B915) became a memory at the first visit (`hero` or `villain`), half forgotten in 90 days.
- **A new activity: one row in `acts`**, or a word in `none` saying why it tells nothing of a person. `tests/fame.test.mjs` fails otherwise.

## Players over four months

`node dev/fame-sim.mjs` (deeds a day are in the file; everybody stops after day 60):

```
mängija                   päev   Seadus  Rahvas  Allilm     Äri Kuulsus
Aus töötaja                  1       12      17       0      35       0
                             7       27      40       0      67       0
                            30       31      49       0      80       0
                            60       30      48       1      80       1
                           120        4       8       0      20       0
Varas                        1      -34     -18      28     -11       4
                             7      -76     -51      68     -29      16
                            30      -84     -58      76     -37      23
                            60      -86     -60      77     -39      25
                           120      -25     -13      21      -8       5
Ärimees                      1        1       2       0      10       1
                             7        4      14       0      43       5
                            30       11      32       0      69      13
                            60       13      36       0      72      16
                           120        4      12       0      30       6
Kuulsus                      1        0       9       0       0      28
                             7       -8      31       1       0      72
                            30      -11      33       1       0      76
                            60      -13      42       1       0      84
                           120        0       2       0       0       7
Abivalmis                    1        9      22       0       3       2
                             7       33      69      -2      16       8
                            30       53      84     -10      27      14
                            60       56      85     -12      28      15
                           120       12      23      -3       5       3
Kõigega tegeleja             1      -13      -6      11      -1       9
                             7      -21       9      21      20      33
                            30      -34      31      32      48      49
                            60      -34      38      37      52      51
                           120       -2      14       6      16      17
Ainult pakid, 40 päevas      1        5      10       0      28       0
                             7        6      11       0      31       0
                            30        6      11       0      31       0
                            60        6      11       0      31       0
                           120        1       2       0       5       0
Ainult tulistab              1      -29     -25       9      -7      13
                             7      -33     -29      11      -8      16
                            30      -33     -29      11      -8      16
                            60      -33     -29      11      -8      16
                           120       -2      -2       1       0       1
Ainult räpp                  1        0      13       0       0      39
                             7        0      13       0       0      40
                            30        0      13       0       0      40
                            60        0      13       0       0      40
                           120        0       0       0       0       1
```

## What the directions do (B2119)

Rules: `public/fame-effects.js` (pure, used by the server and the page). At nought every number is 1 and nothing is said. Nothing closes for
good: the worst name still has a price, the starter loan and the whole pay.

| direction | high | low |
|---|---|---|
| law | a word instead of a stop's fine (at most every 30 min), a smaller bail, patrols pause longer between stops, smugglers are stopped less | fines up to 30 % and bail up to 20 % dearer, stops sooner, searched more |
| people | food up to 15 % cheaper, crimes are called in from nearer by, greetings | food up to 15 % dearer, called in from further off, "Hoia kotist kinni." |
| underworld | up to 6 % more for goods, robbers and rivals stay away, "Ma ei näinud midagi." | up to 6 % less for goods |
| trade | the bank lends up to 40 % more, haulage, bins and snow pay up to 8 % more, people ask for work | the bank lends less (never under the starter) |
| fame | known in the street, news travels faster | (a known face is recognised at a crime from up to 35 % further off) |

- Two lives: trade from 30 and underworld from 25 at once; an arrest then is the deed `paljastus`.
- News: a crime carries its place. Within 15 km all know at once, beyond that the word goes 2 km a minute, faster for a known face
  (`local`). Prices, police and people go by what is known where one stands; the panel says so while some news is still on its way.
- Dark glasses (Alma äri, €9, 10 min, `public/repute.js` hide): nobody in the street knows one, for good or bad. The server's own
  decisions (fines, bail, loan, pay) see the papers and are not fooled.

## Titles (B2120)

`public/fame-titles.js`: 34 titles, each with what it asks of the directions. The one that asks the most is worn by itself; in the phone (app
Maine, `public/fame-app.js`) one may wear another earned one. The server keeps the choice (`title` in the table `fame`) and sends the title
as a number in the snapshot's `rep` (`OFFSET` + place in the list), so a new title goes to the end of the list.

## Ties with groups (B2121)

The reputation is what people think of one; a tie is what one group does. `public/ties-rules.js`, `server/ties.mjs`, page "Suhted" in the app Maine
(`public/ties.js`). Four made-up parties, the masked gang, Põlva and Võru; −100 to 100, fading by half in 30 days, each change with its reason.

| group | moved by | a friend (from 30) | an enemy (from −30) |
|---|---|---|---|
| party | joining, leaflets, a vote; helping its opposite | 10 % more off its cheap things while in power | its discount does not apply |
| masked gang | the fight in Kopli, smuggled goods sold | they do not shoot first | – |
| Põlva, Võru | whose side one takes, making peace | they shield one in the brawl, peace is likelier | they hit harder |

Players' gangs make pacts (table `crew_pact`, `{crew:{pact:{id,how}}}`): an alliance or a truce needs both leaders and spares each other's districts;
war is declared alone and doubles what a deed takes from the holder; taking a district makes the two rivals. Changes at most every 6 hours a pair.

## The table

What each deed weighs once it is a full habit:

| key | words | Seadus | Rahvas | Allilm | Äri | Kuulsus | step | half (days) |
|---|---|---|---|---|---|---|---|---|
| parcel | viisid pakke kohale | 4 | 8 |  | 26 |  | 0.06 | 21 |
| taxi | sõidutasid inimesi taksoga | 4 | 14 |  | 26 |  | 0.06 | 21 |
| work | pesid aknaid ja jagasid voldikuid | 4 | 8 |  | 26 |  | 0.06 | 21 |
| errand | käisid kontorile poes | 4 | 8 |  | 26 |  | 0.06 | 21 |
| desk | tegid kontoritööd | 4 | 2 |  | 30 |  | 0.06 | 21 |
| codriver | sõitsid Kaardi-Helduriga | 4 | 8 |  | 26 | 6 | 0.06 | 21 |
| fishing | müüsid kala | 4 | 8 |  | 16 |  | 0.06 | 21 |
| kaup | müüsid linnale kaupa | 4 | 8 |  | 16 |  | 0.06 | 21 |
| farm | pidasid talu | 4 | 12 |  | 28 |  | 0.06 | 21 |
| haul | vedasid koormaid rekkaga | 4 | 8 |  | 32 |  | 0.06 | 21 |
| waste | vedasid prügi | 4 | 18 |  | 26 |  | 0.06 | 21 |
| sorting | sorteerisid jäätmeid | 4 | 14 |  | 12 |  | 0.06 | 21 |
| lumi | lükkasid lund | 4 | 20 |  | 18 |  | 0.06 | 21 |
| zoo | hoolitsesid loomaaia loomade eest | 4 | 20 |  | 16 |  | 0.06 | 21 |
| vabaohu | aitasid vabaõhumuuseumis | 4 | 18 |  | 14 |  | 0.06 | 21 |
| island | tegid saartel tööd | 4 | 20 |  | 16 |  | 0.06 | 21 |
| vargamae | tegid Vargamäel tööd | 4 | 16 |  | 14 |  | 0.06 | 21 |
| cider | tegid siidrit | 4 | 8 |  | 18 |  | 0.06 | 21 |
| kapajev | parandasid mootoreid | 4 | 8 |  | 26 |  | 0.06 | 21 |
| varvitehas | töötasid värvitehases | 4 | 8 |  | 26 |  | 0.06 | 21 |
| vosu | tegid Võsul tööd | 4 | 16 |  | 14 |  | 0.06 | 21 |
| varbola | aitasid Varbolas | 4 | 14 |  | 10 |  | 0.06 | 21 |
| hobuvaras | ajasid hobusevarga asja | 4 | 12 |  | 4 |  | 0.06 | 21 |
| kutse | aitasid metsalaagris | 4 | 20 |  | 8 |  | 0.06 | 21 |
| jasper | tegid Jasperi tellimusi | 4 | 8 |  | 26 |  | 0.06 | 21 |
| gang | panid tänavajõugule vastu | 6 | 18 | -10 |  | 6 | 0.1 | 21 |
| nature | pildistasid loodust |  | 14 |  |  | 12 | 0.05 | 21 |
| plates | kogusid numbrimärke |  | 8 |  |  | 14 | 0.05 | 21 |
| chores | aitasid külas talutöid teha | 6 | 28 |  | 8 | 2 | 0.08 | 21 |
| care | aitasid naabreid | 6 | 34 |  | 3 | 2 | 0.08 | 21 |
| favour | tegid möödujatele teeneid | 6 | 32 |  | 3 | 2 | 0.08 | 21 |
| hitch | võtsid hääletajaid peale | 6 | 26 |  | 3 | 2 | 0.08 | 21 |
| kevadtuli | aitasid kevadtuld teha | 6 | 28 |  | 3 | 6 | 0.08 | 21 |
| canvass | aitasid valimiskampaanias |  | 8 |  | 4 | 10 | 0.08 | 14 |
| event | aitasid tänaval juhtunu juures | 6 | 28 |  | 3 | 2 | 0.08 | 21 |
| finns | aitasid Soome turiste | 6 | 16 |  | 6 | 2 | 0.08 | 21 |
| project | ehitasid ühisprojekti | 4 | 20 |  | 22 | 8 | 0.12 | 40 |
| taara | andsid Pudeli-Ennule taarat |  | 16 | 18 |  | 2 | 0.2 | 21 |
| careful | parkisid tõuksi viisakalt | 16 | 12 |  | 2 |  | 0.1 | 14 |
| thief | püüdsid poevarga kinni | 30 | 16 | -12 | 8 | 4 | 0.15 | 28 |
| mob | ohjeldasid jõuku | 26 | 18 | -30 | 4 | 8 | 0.12 | 28 |
| seaboss | ajasid merepiraadi minema | 26 | 22 | -24 |  | 16 | 0.2 | 28 |
| sniper | lasid õhupalle alla | 6 | 8 |  |  | 14 | 0.1 | 14 |
| insurance | kindlustasid poode |  | 4 |  | 24 |  | 0.08 | 28 |
| business | pidasid oma firmat | 6 | 8 |  | 38 | 6 | 0.05 | 40 |
| dividend | investeerisid |  |  |  | 18 | 2 | 0.05 | 28 |
| bourse | teenisid võlakirjadega |  |  |  | 18 |  | 0.05 | 28 |
| deal | aitasid panga kaudu väikesi firmasid | 4 | 12 |  | 28 |  | 0.1 | 28 |
| laksuamet | käisid võlglaste juures laksu viimas | 12 | 2 |  | 18 |  | 0.06 | 21 |
| risk-won | võitsid riskihoiusega |  |  | 4 | 14 | 4 | 0.06 | 14 |
| race | võistlesid autodega |  | 10 |  |  | 34 | 0.1 | 10 |
| glider | lendasid võistlustel |  | 10 |  |  | 26 | 0.1 | 10 |
| horse | ratsutasid võistlustel |  | 10 |  |  | 26 | 0.1 | 10 |
| turniir | võitsid turniiri |  | 10 |  |  | 36 | 0.25 | 21 |
| diamond | leidsid teemandi |  | 10 |  |  | 26 | 0.3 | 10 |
| tunnel | käisid tunneli läbi |  | 10 |  |  | 14 | 0.1 | 10 |
| ctf | võitsid lipumängu |  | 10 |  |  | 26 | 0.1 | 10 |
| arena | võitlesid areenil |  | 4 |  |  | 26 | 0.1 | 10 |
| duel | võitsid kahevõitlusi |  |  |  |  | 26 | 0.1 | 10 |
| rap | võitsid räpilahingu |  | 10 |  |  | 36 | 0.2 | 10 |
| standup | tegid püstijalakomöödiat |  | 10 |  |  | 34 | 0.1 | 10 |
| singalong | laulsid koos teistega |  | 22 |  |  | 20 | 0.1 | 10 |
| laulupidu | laulsid laulupeol |  | 30 |  |  | 26 | 0.25 | 30 |
| lembitu | täitsid Lembitu ülesande |  | 10 |  |  | 26 | 0.1 | 10 |
| tale | elasid läbi pika loo |  | 16 |  |  | 24 | 0.12 | 40 |
| mission | käisid läbi põhiloo missiooni |  | 18 |  |  | 30 | 0.1 | 60 |
| jaakeegel | mängisid jääkeeglit |  | 10 |  |  | 14 | 0.1 | 10 |
| friends | käisid sõpradega väljas | 6 | 16 |  | 3 | 2 | 0.08 | 21 |
| clip | sinu klipp meeldis teistele |  | 10 |  |  | 38 | 0.05 | 14 |
| kaarsild | käisid üle Kaarsilla kaare | -6 | 6 |  |  | 30 | 1 | 60 |
| poker | võitsid pokkeris |  |  | 10 | 2 | 12 | 0.05 | 14 |
| casino-won | võitsid kasiinos | -2 | -4 | 14 |  | 14 | 0.04 | 14 |
| daam | aitasid daami |  | 14 |  | 2 | 8 | 0.1 | 14 |
| crewjob | tegid jõuga tööd | -20 | -14 | 38 | -4 | 10 | 0.12 | 28 |
| crewday | pidasid linnaosi jõugu käes | -10 | -14 | 30 |  | 6 | 0.05 | 21 |
| smuggle | vedasid Tamsalu kaupa | -14 | -4 | 34 | 2 | 2 | 0.12 | 21 |
| salakaup | müüsid salakaupa | -14 | -6 | 36 | 4 | 2 | 0.08 | 21 |
| burglary | murdsid korteritesse | -26 | -22 | 26 | -6 | 4 | 0.12 | 28 |
| rob | röövisid mängijaid | -24 | -26 | 24 | -4 | 8 | 0.12 | 28 |
| kilekott | jätsid leitud raha endale | -4 | -10 | 12 |  | 2 | 0.3 | 21 |
| shooting | tulistasid linnas | -28 | -24 | 8 | -6 | 12 | 0.06 | 14 |
| pedestrian | sõitsid inimestele otsa | -22 | -40 |  | -6 | 8 | 0.12 | 21 |
| theft | varastasid autosid | -34 | -18 | 20 | -8 | 2 | 0.1 | 21 |
| explosion | lõhkasid linnas | -36 | -32 | 14 | -10 | 20 | 0.12 | 28 |
| arson | süütasid põlema | -36 | -34 | 8 | -10 | 14 | 0.2 | 40 |
| assault | kallasid inimestele kallale | -16 | -28 | 8 | -4 | 4 | 0.06 | 14 |
| shoplifting | varastasid poest | -24 | -12 | 12 | -18 |  | 0.1 | 21 |
| smuggling | jäid salakaubaga vahele | -28 | -4 | 16 | -4 | 4 | 0.2 | 21 |
| robbery | röövisid | -36 | -34 | 24 | -10 | 14 | 0.2 | 40 |
| speeding | kihutasid | -20 | -8 | 2 |  | 2 | 0.06 | 10 |
| cropTheft | varastasid naabri peenralt | -12 | -26 | 6 | -6 |  | 0.12 | 21 |
| crash | tegid avariisid | -8 | -12 |  | -4 | 2 | 0.04 | 10 |
| vandalism | lõhkusid asju | -18 | -22 | 4 | -4 | 2 | 0.06 | 14 |
| redLight | sõitsid punasega | -14 | -6 |  |  |  | 0.06 | 10 |
| resist | hakkasid politseile vastu | -30 | -4 | 18 | -4 | 10 | 0.15 | 21 |
| ram | rammisid politseid | -36 | -10 | 18 | -4 | 14 | 0.15 | 28 |
| hijack | viisid lennuki ära | -40 | -36 | 20 | -14 | 34 | 0.4 | 60 |
| bus | viisid liinibussi ära | -38 | -28 | 22 | -12 | 16 | 0.25 | 30 |
| arrest | istusid kinni | -18 | -6 | 10 | -10 | 6 | 0.12 | 28 |
| surrender | andsid end politseile üles | 14 | 6 | -8 | 0 | 0 | 0.12 | 21 |
| paljastus | sinu kaksikelu tuli välja | -6 | -24 | -10 | -42 | 34 | 0.5 | 28 |
| fine | said trahvi | -8 | -2 |  | -2 |  | 0.08 | 14 |
| gift-send | tegid kingitusi |  | 22 |  | 2 | 2 | 0.08 | 21 |
| business-buy | ostsid firma | 2 | 4 |  | 16 | 4 | 0.3 | 60 |
| hero | vana hea maine | 26 | 40 |  | 8 | 8 |  | 90 |
| villain | vana halb maine | -30 | -40 | 16 | -8 | 10 |  | 90 |
