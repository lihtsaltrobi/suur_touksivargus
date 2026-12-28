// A job as a tile worker gets it (tile-pool.js send(), tile-worker.js): the points of its rows in one buffer, the rest copied.
import {thin,thick} from '../public/quick-lists.js'
export function posted(job){
  const {lines,over,put}=thin(job);let m
  try{m=structuredClone({job,lines},{transfer:over})}finally{put()}
  thick(m.lines);return m.job
}
