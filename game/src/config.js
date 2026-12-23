// Petal Panic Grand Prix — shared constants: race shape, kart feel, colours.
// Eight garden karts, three laps, one very smug tulip trophy.

export const VIEW_W = 960;
export const VIEW_H = 640;
export const LAPS = 3;
export const RACERS = 8;

export const KART = {
  accel: 235,          // px/s^2 under power
  brake: 340,
  reverseMax: 95,
  topSpeed: 318,       // px/s on tarmac
  grassTop: 138,       // off-track is a meadow, not a shortcut (mostly)
  drag: 0.55,          // 1/s velocity bleed
  grip: 7.5,           // how fast sideways slide dies
  driftGrip: 1.6,
  steer: 2.55,         // rad/s at full lock, scaled by speed
  radius: 15,
};

export const BOOST = {
  padTime: 0.85,
  chiliTime: 1.5,
  driftTime: 0.95,
  topSpeed: 452,
  accel: 520,
};

// name, body, trim, driver scarf — every kart reads at a glance
export const ROSTER = [
  { name: 'You · Poppy', body: '#e63b4e', trim: '#fff3d6', scarf: '#ffd23e', skill: 1.0 },
  { name: 'Basil', body: '#2fa84f', trim: '#eaffea', scarf: '#ffffff', skill: 0.985 },
  { name: 'Violet', body: '#7b4fd0', trim: '#f2e8ff', scarf: '#ffb3e2', skill: 0.975 },
  { name: 'Sunny', body: '#f5a623', trim: '#fff7e0', scarf: '#e63b4e', skill: 0.965 },
  { name: 'Pond', body: '#1f9bb5', trim: '#e0fbff', scarf: '#ffd23e', skill: 0.955 },
  { name: 'Bramble', body: '#8a5a33', trim: '#ffe9d2', scarf: '#2fa84f', skill: 0.945 },
  { name: 'Petal', body: '#ef7fb1', trim: '#fff0f6', scarf: '#7b4fd0', skill: 0.935 },
  { name: 'Slate', body: '#4a5a6a', trim: '#e8f0f8', scarf: '#f5a623', skill: 0.925 },
];

export const ITEMS = {
  chili: { label: 'Chili Boost', icon: '🌶', blurb: 'a mouthful of turbo' },
  bubble: { label: 'Bubble Shield', icon: '🫧', blurb: 'pops instead of you' },
  acorn: { label: 'Lobbed Acorn', icon: '🌰', blurb: 'spins whoever it bonks' },
  triple: { label: 'Triple Chili', icon: '🌶🌶🌶', blurb: 'three boosts, no regrets' },
};

export const ORDINAL = ['1st', '2nd', '3rd', '4th', '5th', '6th', '7th', '8th'];
