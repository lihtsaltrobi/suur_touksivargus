// B1161 (M093): blows and dodges follow one another in a fist fight. A punch or a kick pressed while the last blow
// still cools down, at most early seconds before it may go, or while a dodge still runs, is kept and thrown the
// moment it can be; one kept longer than keep seconds is dropped, so a stray press does not fire much later.
// The spinning kick and the counter uppercut, with their own conditions, are never kept. Pure rules for melee.js.
export const early=.25,keep=.45
export const queueable=kind=>kind==='punch'||kind==='kick'
// Whether a press with ms left of the cooldown (or during a dodge) is kept.
export const kept=(kind,left,dodging)=>queueable(kind)&&(dodging||left>0&&left<=early*1000)
export const stale=(q,now)=>now-q.at>keep*1000
