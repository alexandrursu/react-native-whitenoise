// Turns a recording into a seamless loop by crossfading its end into its start.
// Usage: node scripts/make-loop.mjs <input> <output.wav> [fadeSeconds] [gainDb]
import { spawnSync } from "node:child_process";

const RATE = 44100;
const EDGE = 0.3; // seconds dropped at both ends (encoder padding, clicks)
const [input, output, fadeArg = "4", gainArg = "0"] = process.argv.slice(2);
if (!input || !output) throw new Error("Usage: make-loop.mjs <input> <output.wav> [fadeSeconds] [gainDb]");

function ffmpeg(args, stdin) {
  const r = spawnSync("ffmpeg", ["-v", "error", ...args.map(String)], { input: stdin, maxBuffer: 2 ** 30 });
  if (r.status !== 0) throw new Error(String(r.stderr));
  return r.stdout;
}

const raw = ffmpeg(["-i", input, "-f", "f32le", "-ar", RATE, "-ac", 2, "-"]);
const all = new Float32Array(raw.buffer.slice(raw.byteOffset, raw.byteOffset + raw.length));
const edge = Math.round(EDGE * RATE) * 2;
const audio = all.subarray(edge, all.length - edge);
const fade = Math.round(Number(fadeArg) * RATE);
const frames = audio.length / 2 - fade;
if (frames <= fade) throw new Error("Recording is too short for this fade");

const gain = 10 ** (Number(gainArg) / 20);
const pcm = Buffer.alloc(frames * 4);
let clipped = 0;
for (let i = 0; i < frames; i++) {
  for (let c = 0; c < 2; c++) {
    let x = audio[i * 2 + c];
    if (i < fade) {
      // Equal-power fade: keeps the level steady for noise-like sounds.
      const t = ((i / fade) * Math.PI) / 2;
      x = x * Math.sin(t) + audio[(frames + i) * 2 + c] * Math.cos(t);
    }
    const v = Math.round(x * gain * 32767);
    if (Math.abs(v) > 32767) clipped++;
    pcm.writeInt16LE(Math.max(-32768, Math.min(32767, v)), i * 4 + c * 2);
  }
}
ffmpeg(["-y", "-f", "s16le", "-ar", RATE, "-ac", 2, "-i", "-", "-c:a", "pcm_s16le", output], pcm);
console.log(`${(frames / RATE).toFixed(1)} s loop, ${clipped} clipped samples`);
