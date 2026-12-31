// B2066: whether a ride, a helicopter, a boat or a yacht is somebody's own, by its id (autod-rules.js ownId). Alone here, so that the rules of the
// yacht and those of the shop can both ask it.
export const isOwn=id=>typeof id==='string'&&id.startsWith('own-')
// B2343: a car of the salon on a test drive (salon-rules.js): nobody's own, it cannot be sold, kept or taken by anybody.
export const isTrial=id=>typeof id==='string'&&id.startsWith('proov-')
