// Canonical American English display names for all 24 characters in the cast
export const CAST_NAMES: Record<string, string> = {
  hero: 'Dovvi',
  kabir: 'Marcus',
  meera: 'Maya',
  zoya: 'Chloe',
  arjun: 'Ethan',
  dev: 'Sam',
  sana: 'Emma',
  rohan: 'Lucas',
  naya: 'Noah',
  maa: 'Mom',
  papa: 'Dad',
  tinni: 'Lily',
  tmum: 'Claire',
  sir: 'Mr. Clark',
  bhaiya: 'Tony',
  sci: 'Dr. Miller',
  uncle: 'Mr. Davis',
  debt: 'Bill Collector',
  didi: 'Hannah',
  guard: 'Officer Ray',
  king: 'King',
  rani: 'Queen',
  nani: 'Grandma',
  miss: 'Ms. Cole',
};

export function getCastDisplayName(key: string): string {
  return CAST_NAMES[key] || key;
}

// Human-friendly English shot names for story keys that used Hindi/character abbreviations
export const SHOT_DISPLAY_NAMES: Record<string, string> = {
  kabir: 'marcus',
  naniS: 'grandma',
  meeraS: 'maya',
  vihS: 'noah',
  yaad: 'remember',
  subsS: 'subscribe',
  seeS: 'see_you',
  wallp: 'wall_of_fear',
  lastp: 'last_pancake',
  tiffin: 'lunchbox',
};

export function getShotDisplayName(key: string): string {
  return SHOT_DISPLAY_NAMES[key] || key;
}
