# The game controller (B1591, B1614, B1982, B2140)

Everything the game can do is within reach of a controller. Both makers' marks are known; the text below uses Xbox names.

## Where things are

| File | What |
| --- | --- |
| `public/pad-buttons.js` | the buttons, their marks and the player's own order (`moved`, kept as `padOrder` on the device) |
| `public/pad-street-rules.js` | what each button does on foot, at a wheel, in a seat, in the air, on the water; the hints' words |
| `public/pad-rules.js` | the tables of the mini-games (`rooms`, by the id of `w.game`) and of what lies over the game (`layers`); the rows of the wheel |
| `public/pad-extras.js` | what a module tells the controller: `offer`, `quits`, `layer` |
| `public/gamepad.js` | the frame: sticks, buttons, windows, the wheel, the letters |
| `public/pad-wheel.js`, `pad-wheel-rules.js` | the choice wheel (LB held) |
| `public/pad-cursor.js` | a pointer on the left stick, for the drawing board and the bug report |
| `public/pad-caps.js` | key caps and fixed lines of the page (`data-pad`) in the controller's marks |
| `public/pad-panel.js`, `pad-panel-rules.js` | the picture in ☰ → Seaded → Pult ja puude and the trading of buttons |

## Rules

- **X does what the yellow hint says**, and nothing without a hint. What has no button is on the wheel.
- **LB held** (0.28 s) opens the wheel of what has no button of its own; the right stick points, letting go does it, B leaves it. RB turns the page. A tap of LB is the next weapon (at a wheel the cruise control). On skis and in mini-games there is no wheel: ☰ → Tegevused has the same list.
- **B asks first** when it would end a favour, a job, a run or an errand. The keyboard's X ends it at once, as before.
- **The phone**: the left stick walks on, the D-pad goes over the phone. A hint shows beside the open phone only if X does it there; then the phone goes away. The rule is one for all hints (`handy` in `public/actions.js`); passing hints hide while the phone is open. With its camera open the right stick turns the view, and RT or A takes the picture (B2411).
- **In windows** the D-pad or the stick moves, A or X takes, B goes back, the right stick scrolls, LB and RB change a list, a colour, a date or a slider by more. Sliders also take ◀ ▶. In a window made of the shared parts (`window-ui.js`, [docs/ui.md](ui.md)) ◀ ▶ change the line in focus and LB and RB turn the tab. A field for text opens the letters.
- **On the map** (B2428, `public/map-pad-rules.js`) a cross stands in the middle of the free part of the map. Both sticks move the map under it, and it slows down and comes to rest on a sign it passes close by. The D-pad goes from one sign to the next in that direction. A chooses what is under the cross (a place, a mission's start: its card), X adds it to the way, Y comes back to the player, LT and RT zoom. LB goes to the panel beside it (*Missioonid*), RB to the bar (filters, search, taxi): in both the left stick and the D-pad go over the choices, A chooses, B comes back to the map. B on the map shuts it. The line below the map says all this.

## A new action

Bind the key as usual. `tests/pad-keys.test.mjs` fails until a controller reaches it:

- a button of its own: the table of the state in `pad-street-rules.js`, or of the mini-game in `pad-rules.js`;
- rare: `offer('KeyK',()=>canIt&&'Words for the wheel')` next to its `onKey`;
- something B would end: `quits(()=>running?'Its name':'')`;
- something drawn over the game that is no `<dialog>`: `layer(name,{on,el,back,turn,zoom,cursor,foot})` (foot: the sticks go on walking and looking) and its buttons in `layers`.

Lines on the screen are written for the keyboard; `plain()` (`hud.js`, in a mini-game `w.plain`) turns them into the controller's marks. The scanner tells which line it has no word for.

## Tools

    node dev/pad-keys.mjs                      every key and hint of the code against the tables: missing, double, hints
    node dev/pad-play.mjs --url … [--only …]   plays from the start screen on with a made-up controller alone
    node dev/mission.mjs --url … --mission oovahetus --pad --skip
    node dev/favours-check.mjs --url … --pad [--lost]

`dev/pad-hand.mjs` is the made-up controller and the hand that uses it: `press`, `stick`, `to` (the focus to a choice by the D-pad), `pick`, `wheel`, `write`, `letters` (lines that still name a key), `lost` (what the focus never reaches). A teleport of over 150 m shows the loading screen, which takes no keys: wait for `!test.loading.active` before a press.
