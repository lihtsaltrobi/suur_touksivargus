// B1536: a crash on an open ride (motorbike, scooter, bicycle, quad…). The rider is thrown off and hurt by the
// blow, nothing below the crash threshold, a knockout well before 130 km/h; the ride takes damage like a car.
export const threshold=6
export const riderHurt=impact=>impact<=threshold?0:Math.min(100,Math.round((impact-threshold)*3.2))
