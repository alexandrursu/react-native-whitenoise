export type Sound = {
  id: string;
  name: string;
  description: string;
  source: number;
};

export const SOUNDS: readonly [Sound, ...Sound[]] = [
  {
    id: 'white',
    name: 'White noise',
    description: 'Bright and even, like static',
    source: require('../assets/sounds/generated/white-noise.wav'),
  },
  {
    id: 'pink',
    name: 'Pink noise',
    description: 'Softer, like steady rain',
    source: require('../assets/sounds/generated/pink-noise.wav'),
  },
  {
    id: 'brown',
    name: 'Brown noise',
    description: 'Deep, like a distant rumble',
    source: require('../assets/sounds/generated/brown-noise.wav'),
  },
  {
    id: 'river',
    name: 'Spring river',
    description: 'Recorded outdoors',
    source: require('../assets/sounds/recorded/spring-river.wav'),
  },
];
