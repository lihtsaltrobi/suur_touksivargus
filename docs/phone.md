# The phone's parts (B1839)

Every view of the phone is made of the parts in `public/phone-ui.js` and styled by `public/phone.css`. An app brings its data and its words, and no buttons, fields, greys, radii or text sizes of its own. `tests/phone-ui.test.mjs` checks it.

## A new app

```js
import {mount,card,figure,facts,inline,number,button,heading,list,row,empty} from './phone-ui.js'

let box
function draw(){
  box.replaceChildren(
    card(figure('Saldo','€120'),facts(['Tasu','€5'],['Kord','iga tund']),inline(n=number('Summa',10),button('Maksa',pay,'go'))),
    heading('Ajalugu'),list(...rows.map(r=>row({lead:'in',title:r.name,sub:r.when,value:'€'+r.sum}))))
}
onSetup(()=>{
  ({box}=mount('minu','Minu äpp'))        // the tile and the hidden screen (#minuApp)
  phoneApp.addApp('minu',{title:'Minu äpp',el:box,show:on=>{if(on)draw()}})
})
```

Then add an icon named `minu` to `icons` (24 px grid, one path, drawn as a line) and a light accent to phone.css: `:is(#phone,#phoneApps *)[data-app=minu]{--app:#…}`. It colours the tile and, inside the app, the primary button and small marks. Dark text (`--on`) must read on it at 4.5:1. The header with the title, Back and Close comes from the phone; an app does not draw its own.

## Parts

| Part | For |
| --- | --- |
| `card` | what belongs together; a view is a column of cards with a `heading` over a group |
| `figure`, `facts` | the one big number of a view; name and value pairs, values lined up at the right |
| `row`, `list` | `{lead, title, sub, value, under, fn}`; with `fn` the whole row is a button. `lead` is an icon's name, an `avatar` or an element |
| `button(text,fn,kind,icon)` | `'go'` primary (one in a card), `''` secondary, `'bad'` takes something away, `'plain'` text only, `'sm'` 40 px high. `label(button,text)` changes the text |
| `actions`, `inline` | buttons side by side; a field with its buttons on one line |
| `input`, `number`, `euros`, `select`, `textarea`, `field` | fields; each has a name, seen (`field`) or read out |
| `segmented` | one of a few choices; `wrap` for many |
| `press(class,fn,…)` | a picture or a card that is pressed as a whole (B2065) |
| `swatches` | one of a few colours or pictures, each with a name that is read out |
| `limit(name,used,of,{plus,fmt,sub})` | a limit the server keeps, with how much of it is used; `plus` is what the choice at hand adds (B2028) |
| `table(names,rows)` | short texts in columns, numbers at the right (B2035) |
| `total` | the last line of a sum, before the button that moves the money |
| `sheet(title,shut,…)`, `redraw(box,…)`, `keyed(e,key)` | a sheet over the bottom of the view; `redraw` puts it there, keeps what is under it out of reach, keeps the focus on the element of the same key when a view is drawn again, and a sheet of the same title where it was scrolled to (B2037) |
| `chip`, `bar`, `note`, `text` | a state, a share, small print, body text |
| `empty(icon,title,sub,button)` | nothing here yet: `sub` says what comes here and how, `button` (B2361) takes the player there when there is a place to go |

An app with pages gives `addApp` two more functions: `page()`, the name of the page for the header (`phoneApp.refresh()` shows it at once), and `back()`, which goes one step back inside the app (shuts the sheet, then leaves the page) and returns true, or false when the phone should go home. Bank (`bankapp.js`) and Börs (`bourse.js`) use both.

## Rules

* Colours are tokens: `--bg`, `--s1` card, `--s2` control, `--tx`, `--dim`, `--app` accent, `--bad`, `--good`, `--warn`. Text is at least 4.5:1 on its surface.
* Text sizes are `--xs` 12, `--sm` 13, `--md` 15, `--lg` 19 and `--xl` 30 px. Fields are 16 px, because iOS zooms into smaller ones. Space comes in steps of 4 px.
* A control is at least 40 px high (`--tap` is 44), and 44 with touch (B2037).
* No emoji in headings, buttons or lists: use an icon. Toasts over the city keep theirs.
* A brand or a paper may keep its own look inside the same layout: Tõuksi Tõde is printed on cream paper, the food apps have a band and an accent in their colour (`delivery-brands.js`).
* Nothing blurs or animates over the city, and a closed phone does no work: an app draws only while `phoneApp.open&&phoneApp.app===` its name.
* On a computer the page lies tilted on the glass of a 3D phone (B1799, `public/phone-view.js`), zoomed and with a matrix of its own. An app that works out a place from the pointer must use `getBoundingClientRect` of what was hit, or better a control of the browser. W, A, S, D and the arrows left and right walk while no field has the focus, so do not use them as an app's keys.
* While the phone is in the hand the player looks through the character's eyes (B1958). An app that needs the player's own view, as Kaamera does, is named in `eyesUp` (`public/phone-view-rules.js`).
* Vilks (B1798, `public/vilks.js`) fills the whole glass, under the status bar and the header (`#phone[data-app=vilks]` in phone.css), and takes the wheel, the up and down arrows and Space while it is open; W, A, S, D and the left and right arrows walk on.

## Mina (B2412)

Key I, and the app "Mina": what one has done, as pictures. `public/mina-rules.js` says which figure stands where (`figures`, `pages`), `public/mina.js` draws it, `public/stats.js` only keeps the book.

- The first page is one screen without scrolling: oneself in the middle, six numbers with a word each, six pictures. At most `MOST` (40) words; `tests/mina.test.mjs` counts them, `test.mina.words()` counts the real page.
- A new figure of `stats-rules.js` or `travel-rules.js` needs a row in `figures`, else the test fails.
- A theme with nothing in it yet shows its own pale icon, never an empty box.
- Pictures: `node dev/ui-shots.mjs --only statistika,mina-taidetud,mina-tee,…` (`mina-taidetud`: a made-up player who has played).

## Groups (B2442)

The home screen has at most twelve tiles. `public/phone-groups-rules.js` says which apps share one: each has its place there (`[name, word]`), and
`tests/phone-groups.test.mjs` fails for an app without one. The first app that is there lends the tile its icon and colour; the pages stand on a strip
under the header, books on a second one. `phoneApp.use('kulud')` works from anywhere as before and shows the strip of its group. A tile counts the
unread of all its pages and opens the page that has something new. LB and RB go to the page beside it (in Vilks they change the clip).

An app that is needed only at times gives `when: () => boolean` to `addApp`: the map reader by a car, Kohver by a market or while one's days run,
Uksematt for those with a home or an appointment, Otsitav for those the police know. It stays while it is open or has something unread.

## Mida proovida (B2457)

The first page of the tile Proovi: everything there is to do beside the paid work, and a tick on what one has tried. Tööotsad stays an app of its
own: it is paid work with a guide that goes along step by step, this is a list to look through. One button at the end leads there.

- The entries are in `public/almanac-list.js`, the same that [the almanac](almanahh.md) is written from. A new thing to do gets an entry there:
  a line of at most 90 characters, one to four short steps, its place from the feature's own rules, and `tried`, what marks it.
  Then `node tools/almanac.mjs`; `tests/almanac.test.mjs` and `tests/tried.test.mjs` say what is missing.
- A key in a step is written `{E}`, or `{seat:K}` where it is another state's; the page shows the button of the keyboard, the controller or the screen.
- `tried` (`public/tried-rules.js`): `press` the beginning of a hint that was done, `sent` a message to the server (`zoo.o=ticket`), `room`, `deed`,
  `paid` the reason of an earning, `app` a page of the phone, `near` metres from its place, `is` a look at the state, `went` and `did` from the book of results.
- `public/tried.js` only listens and keeps the ticks (progress key `proovitud`). The list and the page (`public/try-app.js`) come when the page is first
  opened, and a minute into the game for a player who has opened it before.
