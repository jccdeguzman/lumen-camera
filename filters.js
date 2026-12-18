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
// fringe            colour fringing in px;  leak: "random";  frame: "instant"

export const GROUPS = ["Everyday", "Film", "Mono", "Optical"];

export const FILTERS = [
  // Everyday color
  { id: "daylight", group: 0, name: "Daylight", contrast: 8, curve: [[64, 60], [192, 196]], sat: -5, vibrance: 5 },
  { id: "punch", group: 0, name: "Punch", contrast: 18, black: 4, sat: 20, vibrance: 15, temp: 4, vignette: 10 },
  { id: "heritage", group: 0, name: "Heritage", contrast: 22, curve: [[64, 50], [200, 205]], sat: -25, temp: -3, shadows: [200, 15], grain: 10, grainSize: 1, vignette: 12 },
  { id: "modern", group: 0, name: "Modern", exposure: 0.1, contrast: 12, curve: [[128, 134]], sat: -8, vibrance: 10, temp: -6 },
  { id: "timeless", group: 0, name: "Timeless", contrast: 10, white: 245, curve: [[64, 58], [192, 200]], sat: -10, shadows: [190, 12], highs: [35, 15], grain: 8, vignette: 15 },
  { id: "burnished", group: 0, name: "Burnished", contrast: 15, black: 8, sat: -15, temp: 20, tint: 4, shadows: [25, 15], highs: [45, 25], grain: 10, vignette: 20 },
  // Film stocks
  { id: "golden200", group: 1, name: "Golden 200", contrast: 5, black: 10, curve: [[192, 205]], sat: 10, temp: 15, shadows: [30, 10], grain: 25, grainSize: 2, vignette: 15 },
  { id: "portrait400", group: 1, name: "Portrait 400", exposure: 0.2, contrast: -10, black: 14, white: 245, sat: -10, vibrance: -5, temp: 6, highs: [25, 10], grain: 18, grainSize: 1 },
  { id: "slide50", group: 1, name: "Slide 50", contrast: 28, curve: [[64, 48]], sat: 30, vibrance: 10, tint: 3, shadows: [230, 10], grain: 6, vignette: 18 },
  { id: "night500", group: 1, name: "Night 500", contrast: 10, black: 6, sat: -5, temp: -15, shadows: [185, 25], highs: [30, 20], halation: 45, grain: 22, grainSize: 2 },
  { id: "faded70s", group: 1, name: "Faded ’70s", contrast: -15, black: 40, white: 235, sat: -25, temp: 12, tint: 8, shadows: [300, 10], highs: [55, 20], grain: 20, grainSize: 2, vignette: 25 },
  { id: "throwaway", group: 1, name: "Throwaway", exposure: 0.15, contrast: 20, black: 12, sat: 5, tint: -8, shadows: [120, 15], grain: 40, grainSize: 2, vignette: 35, fringe: 1.5, leak: "random" },
  { id: "instant", group: 1, name: "Instant", contrast: -20, black: 30, white: 238, curve: [[192, 200]], sat: -20, temp: 5, shadows: [170, 20], highs: [50, 15], softness: 15, vignette: 30, grain: 12, frame: "instant" },
  { id: "cross", group: 1, name: "Cross", contrast: 35, black: 10, sat: 25, shadows: [220, 30], highs: [70, 35], grain: 15, vignette: 20 },
  { id: "silverbleach", group: 1, name: "Silverbleach", contrast: 40, curve: [[64, 50]], sat: -50, temp: -4, grain: 20, vignette: 15 },
  // Monochrome
  { id: "silver", group: 2, name: "Silver", mono: [0.30, 0.59, 0.11], contrast: 10, grain: 12, grainSize: 1 },
  { id: "noir", group: 2, name: "Noir", mono: [0.50, 0.40, 0.10], contrast: 45, curve: [[64, 40], [192, 215]], grain: 15, vignette: 25 },
  { id: "push3200", group: 2, name: "Push 3200", mono: [0.33, 0.50, 0.17], contrast: 30, curve: [[64, 45]], grain: 70, grainSize: 3, vignette: 20 },
  { id: "selenium", group: 2, name: "Selenium", mono: [0.30, 0.59, 0.11], contrast: 18, shadows: [270, 20], highs: [220, 8], grain: 10 },
  { id: "sepia", group: 2, name: "Sepia", mono: [0.30, 0.59, 0.11], contrast: 5, black: 18, shadows: [30, 35], highs: [45, 25], grain: 15, vignette: 20 },
  { id: "blueprint", group: 2, name: "Blueprint", mono: [0.25, 0.60, 0.15], contrast: 10, black: 20, shadows: [215, 60], highs: [200, 30], grain: 8 },
  // Optical looks
  { id: "halo", group: 3, name: "Halo Portrait", contrast: -10, sat: -5, temp: 4, bloom: 50, softness: 25, vignette: 20 },
  { id: "y1925", group: 3, name: "1925", contrast: -15, black: 15, white: 240, sat: -30, temp: 8, softness: 20, vignette: 35, grain: 20, grainSize: 2 },
  { id: "wideopen", group: 3, name: "Wide Open", contrast: 8, edgeBlur: 35, bloom: 15, vignette: 25 },
];
