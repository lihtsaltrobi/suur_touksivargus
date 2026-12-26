// B1982: how the work of one picture is cut into pieces that fit between two frames of the screen, and which moment each
// frame shows; pure, for slices.js, between.js and the tests.
// budget: work of ours in a frame (ms): the screen's 16.7 less what the browser needs. least: a drawing piece shorter than
// this is not begun. build: the most a tile's building gets of a frame, for who draws whole pictures here and shows those
// between them on another thread (the Xbox app). ahead: how far past the last known place a view is carried on (ms).
export const piece={budget:12.5,least:4.5,build:Infinity,ahead:36,ease:.12,hitch:110}
// The usual length of a step (ms): grows at once, shrinks slowly, one hitch does not count.
export const usual=(was,took)=>was===undefined?Math.min(took,12):took>was?was+(Math.min(took,was*2+2)-was)*.4:was+(took-was)*.08
// Whether a step that usually takes `need` still fits. A frame that has done nothing yet begins anything.
export const fits=(spent,need,budget=piece.budget)=>spent<.8||spent+need<=budget
// How far behind the clock the shown moment is: as long as a picture takes from its thought to the screen, eased so that
// the way shown neither stops nor jumps when pictures come faster or slower.
// A hitch is no measure, and it catches up quicker than it falls back: behind the last picture its edges have nothing to show.
export const behind=(was,took)=>was===undefined?Math.min(took,piece.hitch):took>piece.hitch?was:was+(took-was)*(took>was?piece.ease:piece.ease*3)
// The moment s between two known places at a and b: 0 to 1, past 1 where it is carried on.
export function along(s,a,b){
  if(!(b>a))return 1
  return Math.max(0,Math.min(1+piece.ahead/(b-a),(s-a)/(b-a)))
}
