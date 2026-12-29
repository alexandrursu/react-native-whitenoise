export type Sound = {
  id: string;
  name: string;
  /** A bundled file, or the address of a sound the user added. */
  source: number | string;
};

export const SOUNDS: readonly [Sound, ...Sound[]] = [
  {
    id: 'white',
    name: 'White noise',
    source: require('../assets/sounds/generated/white-noise.wav'),
  },
  {
    id: 'pink',
    name: 'Pink noise',
    source: require('../assets/sounds/generated/pink-noise.wav'),
  },
  {
    id: 'brown',
    name: 'Brown noise',
    source: require('../assets/sounds/generated/brown-noise.wav'),
  },
  {
    id: 'river',
    name: 'Spring river',
    source: require('../assets/sounds/recorded/spring-river.wav'),
  },
];
