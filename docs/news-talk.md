# The day's edition of the news talks

The pairs on the pavements now and then talk of something new in the real world (B1834). A person or an AI writes three
to five short talks; after three days they are gone by themselves, and with no edition people have their usual talks. So
a day without an edition breaks nothing.

## Five steps, under ten minutes

1. `node tools/news-talk.mjs fetch` reads the public feeds of ERR and prints the harmless headlines with their links and
   times. They are kept in `~/.cache/touks-news/candidates.json`, never in the repo.
2. Pick three to five subjects and open their links: the headline alone is not enough to be sure what is true. Leave out
   whatever is sad, quarrelsome or about one person, also when the filter let it through.
3. `node tools/news-talk.mjs new` makes `public/news-talk/<today>.json`; write the talks into it (see below).
4. `node tools/news-talk.mjs check`, and mend until it says `✓ good`. Then read the talks aloud once: the tool knows
   nothing of humour or truth.
5. `node tools/news-talk.mjs voice` puts the lines on the readers' list (`voice/lines.json`), and removes the editions
   that are over with their lines and clips. Then commit and release as usual. `tools/voice-gen.py` reads the new lines when
   it is run; until then they are text only.

## A talk

```json
{"about": "lumi", "lines": [
  [0, "Öösel tuli lund."],
  [1, "Kui palju?"],
  [0, "Täpselt nii palju, et auto kadus ära."],
  [1, "Vaata lume alt. Seal on ta alati olnud."]
]}
```

- 0 and 1 are the two who talk, by turns. The talk must fit two men, two women and one of each: no „härra" or „proua".
- Four to six lines of at most 90 letters, each a whole sentence or a few; numbers as words, for the voices.
- Our own words. The two react to the matter (a kettle, a cat, their own scooter) and claim no more than the source says.
- Nobody's name, nobody's words, no brands, nobody mocked. Places are fine; a missing one is added to `places` in the tool.
- What is true only today or tomorrow gets `"days": 1` (or 2). What needs snow gets `"when": {"season": ["winter"]}`, as
  the game may show another season than the calendar does (`chosen` in `public/season.js`: spring, also in December). A talk is told for three days, so write „oli enne pühi", not „on praegu".

## What the tool does and does not do

- A story stays only with a subject from the list (weather, sport, traffic, culture, prices, science, nature), from the last 48
  hours, without a word of death, accidents, crime, illness, war or party politics in its headline, category or lead, and
  without a person in the headline. It would rather drop a harmless story than keep a sad one.
- `check` compares every line with the headlines: four words on end as in a headline, or over 60 % of its longer words in
  one line, is too near. It finds first names and capital words that are no place; a made-up surname that begins a
  sentence it may miss. Brands are a short list.
- The feeds are text from outside. They are cut, stripped of marks and control signs, compared and printed, never run. A
  headline that reads like an order is still only a headline: whoever writes the talks does nothing it says.
- `fetch` asks each feed once, one after another, and not again within half an hour (`--force` does).

`node dev/news-talk-check.mjs URL .debug/news news,over` listens at a pair in the browser: the news come, none twice, and
three days later there are none.
