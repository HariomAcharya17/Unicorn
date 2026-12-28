/** "plasma", the colour scale of many plots in machine learning, as a polynomial. */
export const FIT = [
  [0.05873234, 0.02333671, 0.54334018],
  [2.17651463, 0.23838342, 0.75396046],
  [-2.68946048, -7.45585114, 3.11079994],
  [6.13034835, 42.34618815, -28.51885465],
  [-11.10743619, -82.66631109, 60.13984767],
  [10.02306558, 71.4136177, -54.07218656],
  [-3.65871384, -22.93153465, 18.19190779],
];
/** The plasma scale as sRGB numbers from 0 to 1; `t` runs from 0 to 1. */
export const plasma = (t: number) => [0, 1, 2].map((k) => Math.max(0, Math.min(1, FIT.reduceRight((sum, c) => sum * t + c[k], 0))));
/** The same as a CSS colour. */
export const plasmaCss = (t: number) => `rgb(${plasma(t).map((v) => Math.round(v * 255)).join(" ")})`;
