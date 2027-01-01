# One player on several devices (B2008)

A player is a random secret token in the browser (B1368), without an account or a password. **Seo seade** lets a second browser play as the same player: ☰ → Seaded → Mäng, or the line "Teine seade" of the welcome screen. A browser with no player yet has **Mul on juba mängija teises seadmes** there.

## How it goes

1. The device that has the player shows a QR code and the same code in large letters (`ABCD-2345`). It lives five minutes.
2. The other device opens the QR code's link, or types the code. It sees the player's name, and what will happen to its own player, and confirms.
3. It loads again as that player. The first device sees at once that a device was linked. Either device may show the code.

The window also lists the devices, each with a name (Arvuti, Telefon, Tahvel…) and when it last played, and **Eemalda**. A removed device's game closes at once and its token opens nothing any more. The last device cannot be removed, as nobody could reach the player then.

**One device plays at a time.** The newest one takes over; the other shows "Mängid teises seadmes" and **Mängi siin edasi**. This is because of what was measured with two pages of one player: money and progress agree, but each page reports all the gear it holds, so a €40 grenade bought on one was gone after a single shot on the other. A page whose connection merely comes back does not take the game from the one that plays. A page with an old state loads again and takes everything from the server. Two tabs of one browser are not affected and still have the old gear problem.

## What comes along

| | |
| --- | --- |
| With the player (kept on the server) | money, bank and loan, gear, progress (`public/progress-rules.js`), bought homes and their furniture, the furniture one has bought (B2075), Korter 62, locks, gang, job, votes, plots, scores, last place, peaceful mode, the phone's number and messages |
| Copied when linking, later the newest look and name are taken | name, jacket colour, looks |
| Stays with each device | graphics, sound, music, view, controls and other settings |
| Does not come | clothes sets of the seasons, furniture of a self-built house (B926), best times kept by the browser (Ringrada, Raudkoridor, tunnel, slalom), the text of an unfinished office task, small memories of talks, the last start place |

The device's own earlier player is put aside in the browser (`playerAside`) with everything of theirs, and nothing is merged. **Tagasi** in the same window brings them back and removes the device from the linked player. Clearing the browser's data loses the one put aside.

## Security

- The code is 8 of 31 signs (39.6 bits), works once, lives in the server's memory only, and a player has one at a time. A server restart ends it.
- Wrong codes: 5 a connection, then it closes; 20 an address (an IPv6 /64 counts as one) and 2000 over all in five minutes. Past a limit right codes are refused too.
- In the link the code stands after `#`, which browsers do not send, so it is in no access log. The page removes it from the address bar.
- The player's own token never leaves its device. Each device gets a token of its own, and only its hash is stored (`player_devices`). Tokens from before go on working.
- Whoever sees the code while it lives can take part in the player. That is why the first device is told and can remove the other.
- Rolling the server back to a release from before B2008 makes the linked devices (not the first one) new players, as that release does not know their tokens.

## Files

`public/link-rules.js` (the code, device names, what belongs to the player), `public/link.js` (the window), `public/link-boot.js` (changes the player before the game reads anything), `public/link-live.js` (a running game is taken over or removed), `public/qr.js` (our own QR generator), `server/link.mjs` (codes and limits), `server/msg/link.mjs` (the window's socket, `?link=1`, and who plays), `server/identity.mjs` (tokens and devices). A new browser key is taken to be the player's; add it to `settings` in `link-rules.js` when it is a setting of the device.

Check: `node --test tests/link.test.mjs tests/qr.test.mjs`, and `node dev/link-check.mjs --url …` with two real pages (its first lines say how to start the server).
