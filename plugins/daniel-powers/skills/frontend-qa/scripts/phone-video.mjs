// phone-video: a phone copy of every page video: <name>.m.mp4 next to <name>.mp4.
//
//   node phone-video.mjs <media-dir> [name.mp4 ...]
//
// Why: phones should get much smaller files than desktops. Phones get the .m.mp4 (pick it with
// <source media="(max-width: 760px)"> or one matchMedia check at load); desktop keeps the full
// file. pagecheck row 49 holds the budget.
// Each phone file: short side 540px, 30 fps, SDR bt709 (iPhone clips are HLG/bt2020 and look
// washed out when played as SDR without converting), H.264 High 3.1, AAC 64k, capped at 600 kb/s,
// moov atom first (+faststart) so playback starts before the whole file is in.
// Needs ffmpeg and ffprobe on the PATH. Encoding is heavy: run big batches on a machine you can spare.
import { execFileSync } from "node:child_process";
import { readdirSync, statSync } from "node:fs";
import path from "node:path";

const [dirArg, ...only] = process.argv.slice(2);
if (!dirArg) { console.error("usage: node phone-video.mjs <media-dir> [name.mp4 ...]"); process.exit(2); }
const dir = path.resolve(dirArg);
const files = readdirSync(dir).filter(f => /\.mp4$/i.test(f) && !/\.m\.mp4$/i.test(f) && (!only.length || only.includes(f)));
if (!files.length) { console.error(`phone-video: no .mp4 to encode in ${dir}`); process.exit(1); }

const probe = (f, what) => JSON.parse(execFileSync("ffprobe", ["-v", "error", "-select_streams", what, "-show_entries",
  "stream=width,height,color_transfer", "-of", "json", path.join(dir, f)]).toString()).streams;
const mb = b => (b / 1e6).toFixed(2) + " MB";

for (const f of files) {
  const [v] = probe(f, "v"), hasAudio = probe(f, "a").length > 0;
  if (!v) { console.warn(`${f}: no video stream, skipped`); continue; }
  const hdr = /arib-std-b67|smpte2084/.test(v.color_transfer || "");
  // short side to 540px, never upscaled
  const scale = v.width >= v.height ? "scale=-2:'min(540,ih)':flags=lanczos" : "scale='min(540,iw)':-2:flags=lanczos";
  const vf = [hdr ? "colorspace=all=bt709:iall=bt2020:itrc=bt709:fast=1" : null, "format=yuv420p", scale, "fps=30", "setsar=1"].filter(Boolean).join(",");
  const out = path.join(dir, f.replace(/\.mp4$/i, ".m.mp4"));
  execFileSync("ffmpeg", ["-v", "error", "-y", "-i", path.join(dir, f), "-vf", vf,
    "-c:v", "libx264", "-profile:v", "high", "-level:v", "3.1", "-pix_fmt", "yuv420p", "-preset", "slow",
    "-crf", "29", "-maxrate", "600k", "-bufsize", "1200k",
    "-color_primaries", "bt709", "-color_trc", "bt709", "-colorspace", "bt709",
    ...(hasAudio ? ["-c:a", "aac", "-b:a", "64k", "-ac", "2"] : ["-an"]),
    "-movflags", "+faststart", out], { stdio: "inherit" });
  console.log(`${f} -> ${path.basename(out)}: ${mb(statSync(path.join(dir, f)).size)} -> ${mb(statSync(out).size)}${hdr ? " (HDR -> SDR)" : ""}`);
}
