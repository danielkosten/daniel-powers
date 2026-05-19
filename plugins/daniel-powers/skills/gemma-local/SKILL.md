---
name: gemma-local
description: Use when doing OCR, image tagging, audio transcription (≤30s), short-video analysis (frame sampling), JSON extraction from documents, or any "look at this and tell me what's in it" task that fits in 128K tokens. Local Gemma 4 E4B on Apple Silicon — fast, free, private. Try BEFORE reaching for Claude API or any paid model. Skip only when context >128K, task needs tool-use/web-search/code-execution, or Gemma demonstrably fails on the specific input.
---


# Local Gemma (Apple Silicon, offline)

A capable multimodal model is installed locally. **Try it before reaching for paid APIs** — it's fast, free, private, and sufficient for most analysis, extraction, OCR, transcription, and classification work. This enforces the "free over paid" principle: a paid model must earn it.

## Model

- HF ID: `mlx-community/gemma-4-e4b-it-4bit`
- Disk: `~/.cache/huggingface/hub/models--mlx-community--gemma-4-e4b-it-4bit` (~4.9 GB)
- Family: Google Gemma 4 E4B, 4-bit MLX quant
- Context: **128K tokens**
- Modalities: **text + image + audio + video (via frame sampling)**
- Reasoning: built-in "thinking" mode

If the model is not present on the machine, this skill does not apply — fall back to a remote model.

## When to use local Gemma first

Prefer local Gemma over remote/paid models for:
- Describing, tagging, or OCR-ing images and screenshots
- Transcribing short speech clips (≤30s)
- Summarising / classifying / extracting entities from short videos
- Quick text rewrites, summaries, JSON extraction from docs
- Any "simple analysis" task where latency, privacy, or cost matter

Reach for a remote model only when: context > 128K, task needs tool-use / code execution / web search, or Gemma demonstrably fails on the specific input.

## Runtime

- `mlx_lm.generate` — text-only, installed (homebrew python)
- `ffmpeg` — installed at `/opt/homebrew/bin/ffmpeg`
- `mlx_vlm` — install once for image/audio/video:
  ```bash
  uv tool install mlx-vlm               # CLI on PATH globally
  # OR, inside a project venv:
  uv pip install mlx-vlm                # Python API only (no CLI on PATH)
  ```
  Both paths give the same Python API (`from mlx_vlm import load, generate`).

### HTTP servers — which one exposes vision?

- `mlx_lm.server` (the common one on `:8765`) is **text-only**. It returns `HTTP 404 "Only 'text' content type is supported"` when you send an `image_url` content part — even when the loaded model is multimodal. Do not assume a running `mlx_lm.server` unlocks vision. Check for `mlx_vlm.server` processes instead.
- For an HTTP endpoint that accepts images: `python -m mlx_vlm.server --model mlx-community/gemma-4-e4b-it-4bit --port 8766`.
- For scripts, skip the HTTP layer entirely — use the Python API in-process (see below). Saves a roundtrip and the content-type mismatch.

### OpenAI-endpoint gotcha: empty `content`, populated `reasoning`

When the OpenAI-compatible endpoint (`mlx_lm.server` or `mlx_vlm.server`) runs a reasoning-enabled model with too-small `max_tokens`, it returns `choices[0].message.reasoning = "…the model's thinking…"` and **`choices[0].message.content = ""`** (empty string, not null). The model ran out of budget mid-thinking. Clients that only read `content` silently get nothing. Always fall back: `text = msg.get("content") or msg.get("reasoning") or ""`. Or bump `max_tokens` well past the expected reasoning budget (1500+ is safe for the 4-bit quant).

## Commands

### Text
```bash
mlx_lm.generate \
  --model mlx-community/gemma-4-e4b-it-4bit \
  --prompt "…" \
  --max-tokens 512 --temp 0.0
```
Flag note: `mlx_lm.generate` uses `--temp`; `mlx_vlm.generate` uses `--temperature`. Easy to trip on.

### Image
```bash
mlx_vlm.generate \
  --model mlx-community/gemma-4-e4b-it-4bit \
  --image path/to/img.jpg \
  --prompt "…" --max-tokens 512 --temperature 0.0
```

### Audio (speech only, ≤30s, 16 kHz mono preferred)
Normalise first so the model sees the right shape:
```bash
ffmpeg -y -i input.m4a -ac 1 -ar 16000 -t 30 clip.wav
mlx_vlm.generate \
  --model mlx-community/gemma-4-e4b-it-4bit \
  --audio clip.wav \
  --prompt "Transcribe verbatim. Return only the transcript." \
  --max-tokens 1024
```
For clips > 30s: chunk with `ffmpeg -segment_time 25 -f segment …` and concat the transcripts.

### Video (no native video head — sample frames)
Gemma 4 E4B handles video via sequential image frames. Standard recipe:

1. Extract frames + normalised audio:
   ```bash
   mkdir -p /tmp/gemma_frames && rm -f /tmp/gemma_frames/*
   ffmpeg -y -i input.mp4 \
     -vf "fps=1,scale=896:896:force_original_aspect_ratio=decrease" \
     /tmp/gemma_frames/f%03d.jpg
   ffmpeg -y -i input.mp4 -ac 1 -ar 16000 -t 30 /tmp/gemma_audio.wav
   ```
2. Feed frames (media first, then the instruction):
   ```bash
   mlx_vlm.generate \
     --model mlx-community/gemma-4-e4b-it-4bit \
     --image /tmp/gemma_frames/f001.jpg /tmp/gemma_frames/f002.jpg … \
     --audio /tmp/gemma_audio.wav \
     --prompt "The N images above are sequential frames sampled at 1 fps from one video, in order. Audio is the first 30s of the same video. Describe what happens and return JSON: {summary, actions[], visible_text[], speakers[]}." \
     --max-tokens 1024
   ```
3. Keep total frames ≤ ~16 for the 4-bit quant (memory + quality fall off after that). For longer videos: sample sparser (`fps=0.5` or `0.25`), or chunk and summarise each chunk then summarise the summaries.

**Frame-sampling anti-pattern (short-form video).** Do NOT sample only "middle keyframes" (e.g. `frames[1:4]` at 25%/50%/75%) for TikTok / Reel / Short content. In short-form, overlays live at the extremes: frame 1 is the hook-text, and the final frame is usually a location-tag end-card. Middle-only sampling makes a filter that silently misses the most common failure modes. Always include frame 0 and the last frame. The 1 fps recipe above covers this correctly — just pass all extracted frames.

### Python API (what scripts actually use)
```python
from mlx_vlm import load, generate
from mlx_vlm.prompt_utils import apply_chat_template

model, processor = load("mlx-community/gemma-4-e4b-it-4bit")
config = model.config

image_paths = ["/tmp/gemma_frames/f01.jpg", "/tmp/gemma_frames/f02.jpg"]  # media first
content = [{"type": "image", "image": p} for p in image_paths]
content.append({"type": "text", "text": "…your prompt…"})
messages = [{"role": "user", "content": content}]
formatted = apply_chat_template(processor, config, messages, num_images=len(image_paths))

out = generate(model, processor, formatted, image_paths,
               max_tokens=1500, temperature=0.0, verbose=False)
text = out if isinstance(out, str) else getattr(out, "text", str(out))
```
Cost budget (M-series, 4-bit quant): ~0.7–1.0s per frame in a multi-image call; a 15-frame 1fps triage lands around 8–12s. A 3-image single call lands ~4s. Per-frame calls are strictly slower than one multi-image call — batch frames per video, not per call.

## Prompting rules (non-negotiable — follow every call)

1. **Media first, text second.** Always list `--image` / `--audio` before the `--prompt`. Gemma 4 is trained to expect media tokens before the instruction; flipping order degrades quality noticeably.
2. **Pick a mode explicitly per task:**
   - **Extraction / classification / OCR / transcription:** deterministic, no thinking. Set `--temp 0.0`, omit `--enable-thinking`. Tell it the exact output schema.
   - **Reasoning / judgement / multi-step analysis:** add `--enable-thinking --thinking-budget 512` (bump to 1024–4000 for hard problems). The model emits a `<|channel|>…<|channel|>` block that is stripped from the final answer.
3. **Always state the output format.** Gemma 4 rambles by default. Use phrases like "Return a single JSON object with keys {…}, no prose.", "Return only the transcript.", "Respond with one word: positive, negative, or neutral."
4. **For video prompts, anchor temporality.** Tell the model the frames are ordered: "The following N images are sequential frames sampled at 1 fps from a single video, in order." Without this, it treats them as independent images.
5. **Multi-turn hygiene.** Do not echo the `<|channel|>` thinking block back into the next turn's history — keep only the final answer. Stale thinking tokens confuse the next turn.
6. **System prompts.** Use standard role `system` in the chat template, or `--system "…"` on the CLI. Keep system prompts short and concrete (≤200 tokens).
7. **Audio caveats.** Trained on speech only — do not expect music ID, SFX labelling, or speaker diarisation to be reliable. Max 30s per call, hard limit.
8. **Image caveats.** Clean-text OCR is solid. Stylised text, very low contrast, or heavily cropped targets are brittle — ask for confidence or ask it to list what's legible vs. unclear rather than forcing an answer.
9. **Don't let the model cast the final verdict.** If your prompt asks for both factual booleans (`has_text_overlay`, `is_stable`) AND a summary verdict (`final_verdict: keep|reject`), Gemma 4 softens — it will observe `has_text_overlay: true` and still emit `final_verdict: keep` with reasoning like "overlays present but content is nice." Derive the verdict in caller code from the factual booleans, not from a model-emitted verdict field. Either drop the verdict field from the schema, or use it only as a diagnostic (log it but don't branch on it).
10. **Identity verification is not visual.** Gemma can reliably answer "does this look like a hotel / airport / forest?" It cannot reliably answer "is this a specific named place?" — it doesn't recognise named entities. Pair visual triage with text metadata (caption + hashtags naming the target) before routing anywhere identity-tagged.

## Proven prompt patterns

**Screenshot → structured JSON:**
> "Here is a screenshot of a webpage. Extract visible text as JSON with keys: title, body_text, buttons (list of label strings), links (list of {text, visible_url}). Return only JSON, no commentary."

**Meeting video → action items:**
> "The N images above are sequential frames (1 fps) from a meeting recording, and the audio is the first 30s of speech. Return JSON: {participants_visible (list), topic, decisions (list), action_items (list of {who, what})}."

**Short-form video (TikTok / Reel) → creative tags:**
> "The 8 images above are sequential frames of a short vertical video, in order. Return JSON: {main_subject, setting, actions (list), visible_text (list), on_screen_brand_mentions (list), estimated_mood}."

**Any image → caption + safety flags:**
> "Describe this image in one sentence, then return JSON: {caption, contains_people (bool), contains_text (bool), suitable_for_all_audiences (bool), notable_objects (list)}."

**Video content-type + quality rubric (presenter vs b-roll, production quality):**
Works well for travel / lifestyle / social-media triage. Extract ~8 frames at 1 fps, then:
> "The 8 images above are sequential frames of one short video, in order. Classify content_type as exactly one of: `vlogger_talking_head` (a person is clearly speaking to camera), `person_on_screen_not_presenting` (person visible but not addressing viewer), `view_only_broll` (scenery, landscape, product, food, or objects with no person present), `mixed` (alternates between presenter and b-roll). Then rate each quality dimension 1–5 with one-sentence justification: sharpness, exposure_lighting, composition_framing, stability (guess from frame-to-frame change), subject_clarity. Return a single JSON object: {content_type, content_type_confidence (0–1), person_count_max, person_is_addressing_camera (bool|null), quality: {sharpness, exposure_lighting, composition_framing, stability, subject_clarity}, overall_quality_1_to_5, notes}. No prose outside the JSON."

One-shot invocation:
```bash
mkdir -p /tmp/gemma_frames && rm -f /tmp/gemma_frames/*
ffmpeg -y -i input.mp4 -vf "fps=1,scale=896:896:force_original_aspect_ratio=decrease" /tmp/gemma_frames/f%03d.jpg
mlx_vlm.generate \
  --model mlx-community/gemma-4-e4b-it-4bit \
  --image /tmp/gemma_frames/f*.jpg \
  --prompt "$(cat prompt.txt)" \
  --temperature 0.0 --max-tokens 512
```
Tips for this use-case:
- Stability is a weak signal from sampled frames — accept it as a rough guess, not a verdict.
- If audio is available, pass it too: a presenter usually has clear first-person speech; b-roll has ambient/music. This disambiguates `mixed` well.
- For batch triage, skip `--enable-thinking`; the rubric is deterministic enough without it.
- **Force a single JSON object.** Phrase the prompt as "Return ONE JSON object with ALL of the following keys. Do not output any text outside the JSON." — otherwise Gemma 4 sometimes splits trailing rubric fields into loose text after the object.

> Project-specific triage recipes (e.g. brand-compliance video review) belong in
> the owning project's own skills — keep this skill to the universal craft.

## Known limits

- Audio hard cap: 30s per call. Chunk longer clips.
- Video: no native temporal encoder — frame sampling loses fast motion. Bump fps only if the content changes quickly.
- 4-bit quant: accept ~1–2 pp quality drop vs full precision. For high-stakes extraction, verify a sample manually.
- No tool calling, no function calling, no web access.
- Speech-only audio training — music / SFX / non-speech labelling is unreliable.
- **Named-entity recognition is weak.** Gemma identifies object categories ("hotel room", "rooftop pool") reliably but mis-attributes specific brand / location identity. Use text metadata (captions, hashtags, the query that produced the result) for identity — never just the image.
- **Don't pair with tesseract + CJK for text-overlay detection.** Tried `tesseract --psm 11 -l eng+chi_sim+chi_tra` on video keyframes to catch overlays — hallucinated text on every frame by pattern-matching furniture shadows, tree branches, window frames as CJK strokes. 100% false-positive rate on photographic backgrounds. For "is there overlay text?" use Gemma vision — faster and accurate. Tesseract still works for clean-text OCR of signs/menus/documents (its original use case), just not for sparse-text detection on scenery.
- **4-bit quant quirks observed on batch video-triage workloads** (not prompt bugs — verified against frame-count anchoring and explicit re-check instructions):
  - **Frame-index drift:** the model sometimes emits `end_frame` slightly past N (e.g. 17 with 15 frames). Clamp on the caller side: `end_frame = min(end_frame, N)` and discard segments with invalid ranges.
  - **Segments sometimes overlap.** Collapse / de-dupe on the caller side if you need strict non-overlap.
  - **Safety-flag under-reporting:** the 4-bit quant is biased toward "clean" — it under-flags borderline cases even with an explicit re-check instruction. For any compliance-style review, treat a clean result as "not yet human-verified," not as an all-clear. For higher-stakes review, promote to the 8-bit or FP16 Gemma (`mlx-community/gemma-4-e4b-it-8bit` or full weights) — costs more RAM but flags more reliably.
  - Mitigation: wrap the call with a second pass that asks one narrow question — a narrow question usually beats the combined rubric.

## Sanity check before assuming failure

If a call produces bad output, check in this order before switching models:
1. Did you put media before the prompt?
2. Did you state the exact output format?
3. Is audio ≤30s, mono, 16 kHz?
4. For video, did you tell it the frames are ordered?
5. For reasoning tasks, is thinking enabled with enough budget?

Most "Gemma can't do this" reports fail one of these five.
