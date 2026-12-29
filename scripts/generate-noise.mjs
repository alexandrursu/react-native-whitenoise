// Generates seamless white, pink and brown noise loops (needs ffmpeg).
// Usage: node scripts/generate-noise.mjs
//
// Each loop is built in the frequency domain and inverse-FFT'd, so it is
// periodic: the last sample flows into the first with no crossfade needed.
// WAV is used because MP3/AAC padding can add a gap at the loop point, and iOS
// cannot open FLAC from the Expo development server.
import { spawnSync } from "node:child_process";
import { fileURLToPath } from "node:url";

const RATE = 44100;
const N = 2 ** 20; // ~23.8 s
const OUT = fileURLToPath(new URL("../assets/sounds/generated/", import.meta.url));

// slope: amplitude ~ 1/f^slope. rmsDb: chosen so the loops sound similarly loud.
const COLORS = [
  { name: "white", slope: 0, rmsDb: -29, seed: 1 },
  { name: "pink", slope: 0.5, rmsDb: -27, seed: 2 },
  { name: "brown", slope: 1, rmsDb: -23, seed: 3 },
];
const LOW_CUT = 30; // Hz; rumble below this only wastes headroom
const HIGH_CUT = 18000;

// Seeded PRNG (mulberry32) so output is reproducible.
function rng(a) {
  return () => {
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 2 ** 32;
  };
}

// In-place radix-2 FFT; the sign convention does not matter for random phases.
function fft(re, im) {
  const n = re.length;
  for (let i = 1, j = 0; i < n; i++) {
    let bit = n >> 1;
    for (; j & bit; bit >>= 1) j ^= bit;
    j ^= bit;
    if (i < j) {
      [re[i], re[j]] = [re[j], re[i]];
      [im[i], im[j]] = [im[j], im[i]];
    }
  }
  for (let len = 2; len <= n; len <<= 1) {
    const half = len >> 1;
    for (let k = 0; k < half; k++) {
      const wr = Math.cos((2 * Math.PI * k) / len);
      const wi = Math.sin((2 * Math.PI * k) / len);
      for (let i = k; i < n; i += len) {
        const j = i + half;
        const xr = re[j] * wr - im[j] * wi;
        const xi = re[j] * wi + im[j] * wr;
        re[j] = re[i] - xr;
        im[j] = im[i] - xi;
        re[i] += xr;
        im[i] += xi;
      }
    }
  }
}

function channel({ slope, rmsDb }, random) {
  const re = new Float64Array(N);
  const im = new Float64Array(N);
  for (let k = 1; k < N / 2; k++) {
    const f = (k * RATE) / N;
    if (f < LOW_CUT || f > HIGH_CUT) continue;
    // Rayleigh magnitude + uniform phase = Gaussian noise
    const mag = Math.sqrt(-2 * Math.log(1 - random())) / f ** slope;
    const phase = 2 * Math.PI * random();
    re[k] = re[N - k] = mag * Math.cos(phase);
    im[k] = mag * Math.sin(phase);
    im[N - k] = -im[k];
  }
  fft(re, im);
  const rms = Math.sqrt(re.reduce((s, x) => s + x * x, 0) / N);
  const gain = 10 ** (rmsDb / 20) / rms;
  return re.map((x) => x * gain);
}

for (const color of COLORS) {
  const random = rng(color.seed);
  const channels = [channel(color, random), channel(color, random)];
  const pcm = Buffer.alloc(N * 4);
  let peak = 0;
  for (let i = 0; i < N; i++) {
    channels.forEach((data, c) => {
      peak = Math.max(peak, Math.abs(data[i]));
      pcm.writeInt16LE(Math.round(data[i] * 32767), i * 4 + c * 2);
    });
  }
  const file = `${OUT}${color.name}-noise.wav`;
  const result = spawnSync(
    "ffmpeg",
    ["-v", "error", "-y", "-f", "s16le", "-ar", RATE, "-ac", 2, "-i", "-", "-c:a", "pcm_s16le", file].map(String),
    { input: pcm, stdio: ["pipe", "inherit", "inherit"] }
  );
  if (result.status !== 0) throw result.error ?? new Error("ffmpeg failed");
  console.log(`${color.name}: peak ${(20 * Math.log10(peak)).toFixed(1)} dBFS`);
}
