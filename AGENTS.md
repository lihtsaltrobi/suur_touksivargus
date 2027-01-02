# For AI sessions

Read [docs/almanahh.md](docs/almanahh.md) first (in Estonian, one page). It lists everything there is to do in the game: where it is, how to begin, and which files and docs it is made of. Its last table, "Kus mis koodis on", says where each area of the code begins. Then read only the doc and the files it names. Do not scan the whole repository.

- A question about the game ("how do I …", "where is …"): the almanac answers it. Check the rule in the named file if a number matters.
- A change: [docs/contributing.md](docs/contributing.md) says what it needs, [docs/ai-workflow.md](docs/ai-workflow.md) how a session works with the others here.
- Something new to do in the game gets an entry in `public/almanac-list.js` (paid work: `public/job-list.js`, a mission: its own file). Then run `node tools/almanac.mjs`; `tests/almanac.test.mjs` says what is missing.
