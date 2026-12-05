// night · how the day turns into the night. one clock, s (seconds from the press); the take says how the light runs on it
// (T: 0 the day's white page, .2 golden hour, .52 the sun on the hills, .66 rose, .8 blue hour, 1 night; the palette is
// in world-art.js), how the valley comes up out of the white page (dev 0 → 1), how the day's flowers go and how long the
// way home takes. the sun follows the light down (SUNX/SUNY) and the moon comes up over the last third (world.js).
// TAKE, about 5 s: the valley develops out of the white page like a print, the meadow first through thinning mist, in
// golden hour; the day's flowers shiver, shed a few petals and sink into the meadow in a wave from the button; the sun
// comes down and lingers on the hills; an afterglow; then the stars, the windows and the moon. dark at 2.7 s, night at 4.6
// reveal: 'stitch' (the drift) or 'fog' (the print in the developer, also the reduced-motion reveal). devOut: the valley
// comes in fastest at the press and settles. moon: [from, to] seconds the moon takes to come up, moonT: [from, to] the
// light it fades in over. soft: the day's flowers sink with real alpha (reduced motion: the fade alone). fall: the day
// flowers' clock against s. back: seconds home. hold: the longest the night waits (s) for its flowers to go back into
// the soil before the sky turns. rm: the clock's speed under reduced motion (a plain fade). optional: darkT, the light
// the type turns cream at (default .56); winT and starsT, [from, to] the light the windows and stars come on over

// golden hour while the valley comes in, the sun's way down slowing as it reaches the hills, a held afterglow, then the
// night comes on and settles
const LIGHT = [[0, .08], [.44, .15], [.89, .22], [1.48, .34], [2.07, .46], [2.66, .56], [3.18, .68], [3.7, .82], [4.14, .93], [4.6, 1]];

export const TAKE = { light: LIGHT, reveal: 'fog', dev: [0, 2.7], devOut: true, soft: true, fall: .9, EVE: 4.6, NIGHT: 5.1, moon: [2.9, 4.9], moonT: [.6, .72], back: 1.8, hold: .9, rm: 1.4 };

// the drift (planting into evening) keeps the first, slow evening: the valley stitched in from the ground up
export const DRIFT = { light: [[0, .18], [1.15, .18], [4, .31], [5.6, .52], [6.8, .66], [7.85, .8], [8.8, 1]], dev: [1.15, 4] };
