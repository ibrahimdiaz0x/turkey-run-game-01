// A small seeded random source (splitmix32): the same seed gives the same
// run, which is what makes the screenshot scenes repeatable.
export function makeChance(seed) {
  let s = seed | 0;
  return function chance() {
    s = (s + 0x9e3779b9) | 0;
    let z = s;
    z = Math.imul(z ^ (z >>> 16), 0x21f0aaad);
    z = Math.imul(z ^ (z >>> 15), 0x735a2d97);
    z = (z ^ (z >>> 15)) >>> 0;
    return z / 4294967296;
  };
}
