# Rules for windows, menus and the map (B2050)

The direction is **"Linn on menüü"**, chosen by rob on 28.12.2026: the game goes on, and the menu stands on the city in the lettering of the logo. The phone has parts and rules of its own ([phone.md](phone.md)); everything else follows this page.

A new window is made of the parts below and brings no style of its own. An old window moves over when somebody works on it. `npm test` measures what it can.

## Usable

![Rules 1 to 8, good and bad](ui/kasutus.jpg)

1. **Everybody can read it.** What is read is 16 px or more, a second line 13, a source 12. Letters on a canvas count as they stand on the screen: the big map's were 6 px on a phone before B2162.
2. **Text stands out.** Contrast 4.5; 3 for letters from 24 px, or bold from 19. Over the moving city: an ink edge round the letters, or a solid ground.
3. **A finger hits it.** 44 × 44 px.
4. **One look tells where you are and what is chosen.** Focus is a gold band; the choice is a word. Never the same mark for both, never colour alone.
5. **One setting, one line.** Name left, choice right, one sentence of help for the line in focus. A line that cannot be changed stays and says why.
6. **One main thing.** One gold button in a window. At most 8 lines at once, then tabs, headings or a search.
7. **Nothing covers another thing,** is cut, or goes over the edge, at 1440×900, 390×844 and 360×740.
8. **Plain Estonian.** No English but names. A button is a verb: "Osta", "Lahku". An empty list says what to do.

Every window works with the mouse, a finger, the keyboard (arrows, Enter, Q and E for tabs, Esc) and a controller ([gamepad.md](gamepad.md)). While playing, at most four things stay on the screen, and a notice goes away by itself: which, where and when is in [ui/hud.md](ui/hud.md).

## Beautiful

![Rules 9 to 12, good and bad](ui/valimus.jpg)

9. **Big words, few boxes.** One ground in a window and space between the lines; no card in a card, no emoji as icons. At most 6 text sizes, titles in weight 1000.
10. **The city is the picture.** It stays sharp and moving beside the window, on a computer at least a third of the screen. No blur.
11. **Edges lean, corners are sharp.** 7–8°, as the logo leans. Colours have a job, and there are no others: ink `#172233` ground, white text, gold `#ffca28` focus and the main button, mint `#72f6ad` money and "on", red `#ee5f69` danger, blue only in the flag's stripes.
12. **The map is a map.** It fills the screen. Strongest first: the route, me, the goal, big streets, houses. At most 12 names at first sight (`laidOut` in `public/big-map-rules.js`); the rest are signs and dots till one zooms in. A list that belongs to places is a tab of its panel (`public/map-panel.js`, B2418): at the side, upright on a phone a sheet from below; what is shown goes to the middle of what the panel, the card and the bar leave free (`w.map.see`, `w.map.fit`).

**Movement** is 120–250 ms, once, only `transform` and `opacity`; none with `prefers-reduced-motion`. An open window may not make a frame longer than the game alone, on weak devices too.

## The parts

`public/window-ui.js`, styled only by `public/window.css`. To see them all: `node dev/ui-mock.mjs`, then `/parts.html` (`?small` for the small window) on port 8941; `/a.html` there is the drawing for the menu, the map and the phone.

```js
import {windowFrame,choice,toggle,slider,entry,actions,action} from './window-ui.js'
const d=windowFrame({title:'Näidis',tabs:[['pilt','Pilt'],['heli','Heli']],draw:tab=>tab==='pilt'?[
  choice('Pildi kvaliteet',[['auto','Automaatne'],['low','Madal']],now,v=>set(v),{help:'Automaatne valib ise.'}),
  toggle('Liikumisudusus',false,on=>blur(on))]:[slider('Muusika helitugevus',70,v=>volume(v),{step:5})]})
releaseMouse();d.win.open()
```

| Part | For |
| --- | --- |
| `windowFrame({title,tabs,tab,draw,onTab,onShut,small,id})` | the window with its ×, tabs, scrolling and keys; `small` for a question or a short list. `d.win`: `open`, `shut`, `go(tab)`, `draw` again, `body` `locked`: it cannot be shut before an answer; `key`: that key presses the focused button; `win.title(text)`: another title |
| `choice(name,items,value,pick)` | one of a few, `[[value,text],…]` |
| `toggle(name,on,pick)`, `slider(name,value,pick,{min,max,step,unit})` | on or off; a number |
| `colour(name,value,pick)` | a colour of one's own |
| `search(words,value,type)`, `words(items,value,pick)`, `tiles(list)` | a list too long for lines: a search, its kinds as one row of words, pictures with names; a tile may show a canvas, `on` marks the chosen one |
| `entry(name,value,fn)`, `fact(name,value)` | a line that opens or does something; one that only tells; `{whole:true}`: a press anywhere on the line does it |
| `writing(words,type,{long,rows})` | a place to write in, one line or many |
| `formLines(form,box,tint)` | the lists and colours of an ordinary form as lines; the form keeps the answers |
| `ui.choose`, `#panel` (hud.js) | the common small window: plain `h3`, `p`, `small`, `button` (one `.go`), `#choose` answers and `.r` lines get the look from window.css, so nothing in it has a style of its own |
| `meter(name)` | a bar that moves by itself, with a word beside it: `e.set(0.7,'Hea')` |
| `heading`, `note`, `actions(…)`, `action(text,fn,kind)` | between and under the lines; `kind` is `'go'` (one a window), `''` or `'bad'` |

**The model is the settings window** (B2040, `public/settings-window.js`). It draws the entries of `public/settings-list.js`: a new setting is one `setting({…})` there from its own module, never a line put in by hand.

`stay: fn` makes a window that cannot be shut, with the page beside it in use: the welcome screen (B2164, `public/join-booth.js`), name, look and start as three tabs with one gold button each. Esc calls `fn`.

The lines take `{help, off}` last; `off` is the reason why it cannot be changed now. A line has `set(value)`, for a change that came from elsewhere.

## The check

`npm test` runs `dev/ui-check.mjs` over `style.css`, `window.css` and the styles inside the modules: letters under 12 px, buttons under 44, foreign colours, round corners, blur, dialogs made without `windowFrame`, and words too wide for a 360 px phone in the windows made of the parts. What was there before is counted for each window in `dev/ui-old.json`. **That list may only get shorter:** more than it allows fails, and so does less, until `node dev/ui-check.mjs --write` has made it shorter. The tool never makes it longer.

What needs a browser (contrast, text over the edge in the old windows, things over each other) is measured by `dev/ui-shots.mjs`, which takes a picture of every window: `--size desk`, `phone` and `pad`, then `--report`. The order of the old windows, worst first, is in `dev/ui-look.mjs`; a new window gets a line in `dev/ui-views.mjs` and there.

## The menu and the map (B2435, B2436)

The ☰ menu has four entries: Kaart, Telefon, Seaded, Lahku. What is done in the world is done there (clothes at a shop's mirror or the wardrobe at home), the chat and *Mina* are tiles of the phone (`public/phone-doors.js`), a fault, another device and the peace mode are on the tab *Mäng* of the settings (`doing({name, word, help, go})` of `settings-list.js`). A phone shows ⋯ only while there is something without a button of its own (`spare()` of `actions.js`).

The big map opens whole: what lies over it covers at most 6 % (8 % on a phone on its side; `dev/stories-check.mjs` measures). A column of signs stands at the left; a sign opens its list beside it and shuts it again. A list is a `tab({id, name, sign, sections, …})` of `public/map-panel.js`; `public/map-kinds.js` has one for every kind of place, the nearest first, and one that says what the map shows. Held upright a phone has one button, *Nimekirjad*, and the signs over the list.
