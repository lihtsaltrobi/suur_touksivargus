// B1107 (M023): losing and finding one's balance. A player who runs into a wall, a car or a fence at a sprint is
// stopped dead (foot-momentum-rules.js stopped()) and knocked off balance: the stagger pose of the fists (fists.js,
// arms flung wide and leaning back, sent to the others as an act), and a short bounce back; then they recover. A
// walk into a wall, a glancing slide along one or a climb does nothing of the kind. Pure rules for movement.js.
export const sprint=6,bounce=.35,time=.3,again=1500
// before: the velocity [ahead, across] asked for this tick; after: what the wall left of it.
export const bonked=(before,after)=>before[0]>=sprint&&after[0]<=.5&&Math.abs(after[1])<2
