// night · what the garden of light is made of. production uses these picks; in dev the "night flowers" bar changes them
// live (flower-bar.js)
export const OPT = {
  flowers: 'cells',     // cells: flowers whose tips turn into pixels (blooms.js) · light: the first garden (flowers.js), dev only
  look: 'both',         // both: smooth at the heart, pixels toward the tips · whole: every bit is pixels · tips: only the upper petals
  size: 4,                // css px of one pixel of a near flower
  cover: .45,           // how much of a resting bloom is dots
  kind: '',             // '' : every kind · or one kind's name
  shy: true,            // some flowers half close when nobody's near
  wings: true,          // the one pixel butterfly among the ones of light
};
