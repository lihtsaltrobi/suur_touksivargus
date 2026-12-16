// Bookkeeping for the fallen characters left behind after a knockout,
// kept free of the browser so it can be tested.

export const bodyLimit=6
export const bodyLife=25

// Newest first. Returns the bodies to keep and the oldest ones to remove.
export function keepRecent(bodies,body,limit=bodyLimit){
  const all=[body,...bodies]
  return {kept:all.slice(0,limit),dropped:all.slice(limit)}
}

// Splits the bodies into the ones still shown and the ones whose time is up.
export function sweep(bodies,now,life=bodyLife){
  const kept=[],gone=[]
  for(const body of bodies)(now-body.at<life?kept:gone).push(body)
  return {kept,gone}
}
