// The 24 m of rails the steam engine by Balti jaam stands on (loco.js), in game metres (rails.json.gz), northeast end first.
// No train runs on them, so they are drawn on its plinth and nothing has to keep out of their way (track-way.js).
export const mapped=[[74.73,-83.71],[64.53,-76.8],[54.67,-70.01]]
export const stub=line=>line.every(([x,z])=>mapped.some(e=>Math.hypot(x-e[0],z-e[1])<1))
