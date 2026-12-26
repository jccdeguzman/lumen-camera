// Filter recipes, in the units of the "Filter set proposal" doc.
// Any field left out is neutral. Values are first estimates, to be tuned on real photos.
//
// temp, tint        -100..100 (warmer / more magenta)
// exposure          EV stops
// mono              [r, g, b] weights summing to 1 (black and white looks only)
// black, white      output black and white point, 0..255
// curve             up to two [in, out] points on 0..255, e.g. [64, 54] deepens shadows
// contrast          -100..100, S-curve around middle grey
// sat, vibrance     -100..100
// shadows, highs    split tone: [hue in degrees, strength 0..100]
// halation, bloom   0..100 glow around highlights (halation is red-orange)
// softness          0..100 blur mixed in
// edgeBlur          0..100 blur that grows toward the edges
// vignette, grain   0..100;  grainSize 1..3
// fringe            colour fringing in px;  leak: "random"
// snow              falling snow overlay, 0..100 (animated in the preview, frozen in the photo)
// frame             print border: "instant" (square), "mini", "wide" or "peel" (dark border); also sets the crop
// bands             per-colour tweaks: { red|green|blue: [hue shift in degrees, saturation -100..100] }

export const GROUPS = ["Everyday", "Film", "Mono", "Optical", "Instant", "Holiday"];

export const FILTERS = [
  // Everyday color
  { id: "daylight", group: 0, name: "Daylight", contrast: 8, curve: [[64, 60], [192, 196]], sat: -5, vibrance: 5 },
  { id: "punch", group: 0, name: "Punch", contrast: 18, black: 4, sat: 20, vibrance: 15, temp: 4, vignette: 10 },
  { id: "heritage", group: 0, name: "Heritage", contrast: 22, curve: [[64, 50], [200, 205]], sat: -25, temp: -3, shadows: [200, 15], grain: 10, grainSize: 1, vignette: 12 },
  { id: "storybook", group: 0, name: "Storybook", contrast: -8, black: 10, white: 245, sat: 5, vibrance: 15, temp: 10, tint: 6, highs: [40, 12], grain: 10 },
  { id: "timeless", group: 0, name: "Timeless", contrast: 10, white: 245, curve: [[64, 58], [192, 200]], sat: -10, shadows: [190, 12], highs: [35, 15], grain: 8, vignette: 15 },
  { id: "burnished", group: 0, name: "Burnished", contrast: 15, black: 8, sat: -15, temp: 20, tint: 4, shadows: [25, 15], highs: [45, 25], grain: 10, vignette: 20 },
  // Film stocks
  { id: "golden200", group: 1, name: "Golden 200", contrast: 5, black: 10, curve: [[192, 205]], sat: 15, temp: 20, shadows: [30, 10], softness: 5, grain: 30, grainSize: 2, vignette: 15 },
  { id: "portrait400", group: 1, name: "Portrait 400", contrast: 0, black: 8, white: 245, curve: [[192, 188]], sat: 5, temp: 10, tint: 2, highs: [25, 10], bloom: 8, grain: 18, grainSize: 1, bands: { blue: [0, -20] } },
  { id: "slide50", group: 1, name: "Postcard 64", contrast: 25, curve: [[64, 44]], sat: 15, temp: 6, shadows: [30, 8], grain: 8, vignette: 12, bands: { red: [0, 15], blue: [-5, -5] } },
  { id: "coastline400", group: 1, name: "Coastline 400", contrast: 18, black: 6, temp: -8, tint: -6, shadows: [180, 15], highs: [190, 10], grain: 22, grainSize: 2, bands: { green: [25, 0], red: [8, -15] } },
  { id: "night500", group: 1, name: "Night 500", contrast: 10, black: 6, sat: -5, temp: -20, shadows: [185, 25], highs: [30, 20], halation: 45, grain: 22, grainSize: 2 },
  { id: "faded70s", group: 1, name: "Faded ’70s", contrast: -15, black: 40, white: 235, sat: -25, temp: 12, tint: 8, shadows: [300, 10], highs: [55, 20], grain: 20, grainSize: 2, vignette: 25 },
  { id: "throwaway", group: 1, name: "Throwaway", exposure: 0.15, contrast: 20, black: 12, sat: 5, tint: -8, shadows: [120, 15], grain: 40, grainSize: 2, vignette: 35, fringe: 1.5, leak: "random" },
  { id: "pocket03", group: 1, name: "Pocket ’03", contrast: 20, curve: [[192, 215]], sat: 10, temp: 8, bloom: 20, softness: 10, grain: 10, grainSize: 1, fringe: 0.5 },
  { id: "cross", group: 1, name: "Cross", contrast: 35, black: 10, sat: 25, shadows: [220, 30], highs: [70, 35], grain: 15, vignette: 20 },
  { id: "silverbleach", group: 1, name: "Silverbleach", contrast: 40, curve: [[64, 50]], sat: -50, temp: -4, grain: 20, vignette: 15 },
  // Instant prints
  { id: "instant", group: 4, name: "Instant", contrast: -20, black: 30, white: 238, curve: [[192, 200]], sat: -20, temp: 5, shadows: [170, 20], highs: [50, 15], softness: 15, vignette: 30, grain: 12, frame: "instant" },
  { id: "seventytwo", group: 4, name: "Seventy-Two", contrast: -15, black: 28, white: 232, sat: -30, temp: 18, tint: 4, shadows: [20, 20], highs: [45, 25], softness: 25, bloom: 15, vignette: 30, grain: 15, frame: "instant" },
  { id: "expired", group: 4, name: "Expired Pack", contrast: -10, black: 35, white: 230, sat: -20, temp: 10, tint: 18, shadows: [190, 30], highs: [30, 30], vignette: 40, grain: 20, leak: "random", bands: { green: [-20, -30] }, frame: "instant" },
  { id: "flashparty", group: 4, name: "Party Flash", exposure: 0.2, contrast: 15, black: 20, curve: [[192, 220]], sat: 5, temp: 6, bloom: 15, softness: 10, vignette: 60, grain: 10, frame: "instant" },
  { id: "instantmono", group: 4, name: "Instant Mono", mono: [0.30, 0.59, 0.11], contrast: -10, black: 25, white: 235, shadows: [30, 10], softness: 10, vignette: 25, grain: 10, frame: "instant" },
  { id: "minicard", group: 4, name: "Mini", exposure: 0.15, contrast: 8, black: 12, sat: 5, vibrance: 10, temp: 3, shadows: [200, 8], highs: [40, 8], softness: 5, bloom: 10, vignette: 15, grain: 8, frame: "mini" },
  { id: "wideprint", group: 4, name: "Wide Print", black: 15, white: 242, sat: -10, temp: -3, shadows: [175, 18], highs: [50, 10], softness: 8, vignette: 20, grain: 10, frame: "wide" },
  { id: "peelapart", group: 4, name: "Peel-Apart", contrast: 15, black: 10, sat: -15, temp: -8, tint: -6, shadows: [160, 20], highs: [60, 10], vignette: 15, grain: 12, frame: "peel" },
  // Holiday: old Christmas photos and home movies
  { id: "tinsel82", group: 5, name: "Tinsel ’82", exposure: 0.1, contrast: 15, black: 14, white: 240, sat: 15, temp: 18, tint: 4, highs: [40, 15], halation: 30, vignette: 35, grain: 25, grainSize: 2, bands: { red: [0, 25], green: [-8, 10] } },
  { id: "treelights", group: 5, name: "Tree Lights", exposure: -0.1, contrast: 20, black: 8, sat: 10, temp: 15, bloom: 45, halation: 35, vignette: 40, grain: 18, grainSize: 2, bands: { red: [0, 20], green: [0, 15] } },
  { id: "candlelight", group: 5, name: "Candlelight", exposure: -0.2, contrast: 12, black: 10, sat: -10, temp: 35, tint: 4, highs: [35, 30], bloom: 30, softness: 8, vignette: 45, grain: 22, grainSize: 2 },
  { id: "mantel", group: 5, name: "Mantel Print", contrast: -12, black: 38, white: 232, sat: -15, temp: 12, tint: 14, shadows: [320, 15], highs: [45, 25], vignette: 30, grain: 22, grainSize: 2, bands: { red: [-5, 15] } },
  { id: "homemovie", group: 5, name: "Home Movie", contrast: 18, black: 20, white: 232, sat: -5, temp: 20, tint: 6, shadows: [30, 15], halation: 15, softness: 18, vignette: 55, grain: 50, grainSize: 3, fringe: 1.2, leak: "random" },
  { id: "snowday", group: 5, name: "Snow Day", exposure: 0.2, contrast: 5, black: 18, white: 248, sat: -10, temp: -10, shadows: [210, 20], highs: [40, 10], vignette: 15, grain: 15, snow: 60 },
  { id: "xmascard", group: 5, name: "Christmas Card", contrast: 10, black: 10, sat: 10, temp: 6, softness: 10, bloom: 20, vignette: 20, grain: 8, snow: 30, bands: { red: [0, 30], green: [10, 20] }, frame: "instant" },
  // Monochrome
  { id: "silver", group: 2, name: "Silver", mono: [0.30, 0.59, 0.11], contrast: 12, curve: [[64, 70]], grain: 8, grainSize: 1 },
  { id: "street400", group: 2, name: "Street 400", mono: [0.35, 0.50, 0.15], contrast: 25, curve: [[64, 48]], grain: 35, grainSize: 2, vignette: 10 },
  { id: "noir", group: 2, name: "Noir", mono: [0.50, 0.40, 0.10], contrast: 45, curve: [[64, 40], [192, 215]], grain: 15, vignette: 25 },
  { id: "push3200", group: 2, name: "Push 3200", mono: [0.33, 0.50, 0.17], contrast: 30, curve: [[64, 45]], grain: 70, grainSize: 3, vignette: 20 },
  { id: "sepia", group: 2, name: "Sepia", mono: [0.30, 0.59, 0.11], contrast: 5, black: 18, shadows: [30, 35], highs: [45, 25], grain: 15, vignette: 20 },
  // Optical looks
  { id: "halo", group: 3, name: "Halo Portrait", contrast: -10, sat: -5, temp: 4, bloom: 50, softness: 25, vignette: 20 },
  { id: "y1925", group: 3, name: "Old Glass", contrast: -15, black: 15, white: 240, sat: -30, temp: 8, softness: 20, vignette: 35, grain: 20, grainSize: 2 },
];
