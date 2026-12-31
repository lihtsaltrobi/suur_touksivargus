// B1309: this frame's daylight (1 noon, 0 night, a room's own light mixed in) and whether it is a room; view.js writes it. In a file of its own, so that
// the police helicopter reads it without the whole view (tests/import-cycles.test.mjs).
export const lightNow={day:1,sky:1,room:false,eye:1}
