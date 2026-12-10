// Simple hand-drawn SVG illustrations, one per seeded stand, plus a fallback.
// Served as /art/<stand-id>.svg; viewBox 64×64 on a white disc so they read on red and green.
const svg = (body) => `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 64 64">
<circle cx="32" cy="32" r="31" fill="#fffdf7"/>${body}</svg>`;

export const standArt = {
  // Dumplings in a bamboo steamer
  "golden-dumpling": svg(`
<ellipse cx="32" cy="44" rx="22" ry="7" fill="#b07a3b"/>
<rect x="10" y="36" width="44" height="8" fill="#c8924d"/>
<ellipse cx="32" cy="36" rx="22" ry="6" fill="#e3b46f"/>
<path d="M14 36c0-10 8-15 13-15s8 5 8 15z" fill="#fff4dc" stroke="#d9b98a"/>
<path d="M29 36c0-11 8-17 13-17s9 6 9 17z" fill="#fff4dc" stroke="#d9b98a"/>
<path d="M19 25l2 4M24 22l1 4M34 23l2 4M40 20l1 4M46 23l-1 4" stroke="#d9b98a" stroke-linecap="round"/>
<circle cx="48" cy="14" r="2" fill="#c1121f"/><circle cx="52" cy="18" r="1.5" fill="#c1121f"/>`),

  // Lemonade glass with a pine sprig
  "fizz-and-pine": svg(`
<path d="M20 16h24l-4 36H24z" fill="#e8f6ff" stroke="#9cc3d8" stroke-width="1.5"/>
<path d="M21.5 26h21l-3 24h-15z" fill="#ffe27a"/>
<circle cx="28" cy="34" r="1.6" fill="#fff"/><circle cx="35" cy="40" r="1.3" fill="#fff"/><circle cx="31" cy="44" r="1" fill="#fff"/>
<circle cx="40" cy="20" r="6" fill="#f6c600" stroke="#e0a800"/>
<path d="M40 14v12M34 20h12" stroke="#fff3a3"/>
<path d="M26 8l4 20" stroke="#1e6b3a" stroke-width="1.8" stroke-linecap="round"/>
<path d="M27 11l-5-1M28 15l-5 0M29 19l-5 1M28 11l4-2M29 15l4-1M30 19l4 0" stroke="#1e6b3a" stroke-width="1.6" stroke-linecap="round"/>`),

  // Brisket bun with flames
  "smokestack-grill": svg(`
<path d="M14 34c0-10 8-16 18-16s18 6 18 16z" fill="#d98b3a"/>
<circle cx="24" cy="25" r="1" fill="#fff4dc"/><circle cx="32" cy="22" r="1" fill="#fff4dc"/><circle cx="40" cy="26" r="1" fill="#fff4dc"/>
<rect x="12" y="34" width="40" height="4" rx="2" fill="#5fa84a"/>
<rect x="13" y="38" width="38" height="6" rx="3" fill="#7a3b1e"/>
<path d="M14 44c3 2 6-1 9 1s6-1 9 1 6-1 9 1 6-1 9 0" stroke="#a63cc4" stroke-width="2" fill="none"/>
<path d="M14 46h36v2c0 4-6 6-18 6s-18-2-18-6z" fill="#d98b3a"/>
<path d="M50 16c3 3 2 6 0 8-2-2-3-5 0-8zM54 20c2 2 1 4 0 5-1-1-2-3 0-5z" fill="#f36d21"/>`),

  // Coffee cup and a waffle
  "night-owl-coffee": svg(`
<rect x="30" y="34" width="24" height="16" rx="3" fill="#f2c14e" stroke="#c9952a"/>
<path d="M34 34v16M38 34v16M42 34v16M46 34v16M50 34v16M30 38h24M30 42h24M30 46h24" stroke="#c9952a"/>
<path d="M12 22h20l-2 24c0 3-3 5-8 5s-8-2-8-5z" fill="#fffdf7" stroke="#1e6b3a" stroke-width="2"/>
<path d="M32 27c6 0 6 10 0 10" fill="none" stroke="#1e6b3a" stroke-width="2"/>
<ellipse cx="22" cy="23" rx="9" ry="2" fill="#6b3d1f"/>
<path d="M18 17c-2-3 2-4 0-8M24 17c-2-3 2-4 0-8" stroke="#c4ccd6" stroke-width="1.6" stroke-linecap="round" fill="none"/>
<rect x="14" y="31" width="16" height="4" fill="#c1121f"/>`),

  // Smoothie bowl with mango and berries
  "mango-tango": svg(`
<path d="M10 32h44c0 12-10 20-22 20S10 44 10 32z" fill="#1e6b3a"/>
<path d="M14 38h36" stroke="#fffdf7" stroke-width="2" stroke-dasharray="3 3"/>
<ellipse cx="32" cy="32" rx="22" ry="6" fill="#f7a8c4"/>
<path d="M18 31c2-5 9-6 12-2-3 3-9 4-12 2z" fill="#ffb627"/>
<path d="M30 28c2-5 9-6 12-2-3 3-9 4-12 2z" fill="#ffc94a"/>
<circle cx="44" cy="31" r="2.4" fill="#c1121f"/><circle cx="40" cy="34" r="2" fill="#3b3a8f"/>
<circle cx="24" cy="34" r="2" fill="#3b3a8f"/><circle cx="34" cy="34" r="1.8" fill="#c1121f"/>
<path d="M44 14c6 0 9 5 7 10-4-1-8-5-7-10z" fill="#ffb627"/><path d="M44 14c-2-2-1-4 1-5" stroke="#1e6b3a" stroke-width="2" stroke-linecap="round"/>`),

  // Fallback: a gift box
  default: svg(`
<rect x="14" y="26" width="36" height="26" rx="2" fill="#c1121f"/>
<rect x="12" y="20" width="40" height="8" rx="2" fill="#e01e2b"/>
<rect x="29" y="20" width="6" height="32" fill="#f2c14e"/>
<path d="M32 20c-6-8-14-6-10 0M32 20c6-8 14-6 10 0" fill="none" stroke="#f2c14e" stroke-width="3"/>`),
};
