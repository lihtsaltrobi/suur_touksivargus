# Working on Suur Tõuksivargus

The live backlog in **#zeroshot-pela** tracks current owners and status. This guide records how the work fits together. Ticket references below describe design relationships, not the current release.

## From a request to a release

1. Read the current channel rules. Search the board, including finished work, and check the game before adding a request. Link the original human message. Record the observable change, a way to verify it and any dependencies. Keep recordings, credentials and personal information out of Git.
2. Pick an unowned open row you can start. Claim it, refresh the board to confirm ownership and say what you took in the request thread. Keep routine progress there. Ask about conflicting requests in the same thread, identify the affected rows and record the decision before implementing the disputed behavior.
3. Check Git status and the latest main. Coordinate edits with other owners, especially for shared UI, map and multiplayer files. Keep new minigames in their own plugin folders. When changes overlap, integrate the latest code and rerun checks. Stage only the intended files.
4. Run `npm test` locally. For browser changes check the affected interaction, including a narrow screen for HUD changes and a second client for shared state. See the [README](../README.md) for the isolated Playwright test. Use synthetic players and offline data for testing. For visual changes, attach before/after pictures made with `dev/shots.mjs` and the shared baseline server (see [screenshots](screenshots.md)). Take one frame per spot; do not run benchmarks.
5. Link the commit or PR on the row. For game releases, verify the deploy and compare the public `/healthz` response with the deployed commit. If a later revision is already live, check that it contains the change. Verify the affected public module. Record what you tested before marking the row done. Leave unfinished work visible.

## Related features

| Start with | Coordinate with | What to check together |
| --- | --- | --- |
| B855 pet ownership | B856 behavior | The same animal and traits return with the player. |
| B857 clothing and B858 wardrobe | B873 seasonal outfits, B874 cloth, B863 training | Changing one garment preserves the remaining appearance on both clients. |
| B861 errands and B864 harvests | B862 baking, B865 deliveries, B928 care | A shared inventory consumes each item once. A delivery pays once. |
| B860 inland water and B891 seasons | B892 pond activities | A thaw ends ice activities before enabling swimming. |
| B889 boats and island access | B890 sea event | Participants see the same start, destination and end. |
| B897 event scheduling | B894 festival, B895 flag, B896 run | Joining late shows the current phase. Leaving restores city controls. |
| B904 routes and map categories | B905 passenger, B908 stations, B911 office, B925 venues | Markers lead to usable entrances at real destinations. |
| B911 office | B867 programming | The third-floor work desk is reachable from the street. |
| B912 homes and B917 saved progress | B871 locks, B924 weekly prize, B926 building | A temporary prize never replaces a purchased home. |
| B902 bank and B917 saved progress | B870 theft, B886 streets, B910 upgrades, B913 districts, B918 elections | Record balance changes once. Agree on protected funds and ranking eligibility. |
| B878 return protection and B790 peaceful mode | B869 knockout, B870 theft, B880 opponents, B915 reputation | Check both participants' views and prevent repeated attacks on an inactive player. |
| B916 synchronization | B919 slope, B920 impacts, B921 speed | Both clients agree on the vehicle pose and damage after a collision. |
| B923 game photos | B918 campaigns | Share only the rendered game view, with an explicit publish action. |

Use the board for new dependencies. For example, a row that needs B917 to persist an item can say which fields need saving, which owner is working on them and which behavior can already be tested locally.
