# Video playback on a page: what breaks, and the check for each

Read this when a page plays video. Each line was a real failure, measured or seen.

## Contents

- Streams (HLS)
- Sound
- Loading and hosting
- Testing video in a headless browser

## Streams (HLS)

- **Chrome cannot be trusted with native HLS.** `canPlayType('application/vnd.apple.mpegurl')` answers "maybe" in
  desktop Chrome, then the video fails with MEDIA_ERR 4, or with `preload="none"` sits on a blank player forever.
  Two teams hit this separately. Use hls.js wherever `MediaSource` exists; native HLS only when
  `MediaSource` is missing (older iPhones) or `canPlayType` says "probably" (Safari).
- Load hls.js on first play, not at page load, and set `capLevelToPlayerSize: true` so a small tile does not pull
  the 1080p rung.
- **hls.js keeps playing after the `<video>`'s `src` is removed.** Call `hls.destroy()` when the player closes.
  Check: close a player and confirm network requests for segments stop.
- Hand out the stream's master playlist, never one rung: a host only makes rungs at or below the source size, so a
  pinned `high` rung is missing for a 720p source and the player waits forever.
- A freshly uploaded stream can answer 403 for a minute or two while the host transcodes. Show "still processing",
  not an error.

## Sound

- **A phone gives no sound before a real tap.** One tap the user already makes (opening, turning a page) can unlock
  sound for every video on the page; no separate sound button needed. A video that went silent after a refresh or a
  phone lock gets sound back on the next tap.
- **A detached or hidden `<video>` can keep playing sound.** Play a video only while it is visible in its open view;
  stop every other start at once; stop all on `visibilitychange` hidden and `pagehide`. Check: navigate fast
  back and forth and listen; in the test, patch `document.createElement` to track every `<video>` made and fail if
  one plays while not visible.
- **One video with sound at a time.** Starting one pauses the others.
- **Music that must be heard on a phone goes inside the mp4 as its sound track**, not through Web Audio: a separate
  Web Audio track was barely audible on a phone speaker.
- Autoplay needs `muted playsinline`; `loop` and a `poster` make tiles look alive without a tap.

## Loading and hosting

- **The live host must answer byte ranges.** iPhone Safari will not play an mp4 from a server
  that answers a `Range` request with `200` and the whole file. A static host
  did exactly that: a black box, then a poster drawn stretched,
  then a frozen frame, on every iPhone, while every desktop test passed. The local test server
  answered ranges, so nothing local could see it. Check the live url:
  `curl -s -o /dev/null -r 0-1 -w '%{http_code}' <video-url>` must print `206` (pagecheck row 48
  does this). The fix was a small worker or server rule that serves video with real `206`
  answers.
- **Phones get lighter files.** Encode a phone copy next to each clip (`name.m.mp4`: 540p, 30 fps,
  about a third to half the size) and pick it with `<source media="(max-width: 760px)">` or one
  check at load (`matchMedia` plus `navigator.connection.saveData`). Budget: 3 MB a clip on a
  phone (pagecheck row 49). `node ../scripts/phone-video.mjs <media-dir>` (needs ffmpeg) makes the copies
  (HDR iPhone clips converted to SDR, moov first). Measure the phone copy: a 34 s clip only shrank from 4.6 to 2.6 MB
  at 540p, so lower the bitrate, not only the size.
- **No `<track>` element on a video.** iPhone Safari refused the whole clip when it had
  a captions `<track>`: `play()` gave NotSupportedError, error 4, 0.2 s after `loadstart`, and the
  mp4 was never even requested. The same file without the track played.
  Draw captions from a cue list in script on `timeupdate`. Pagecheck row 47 fails a video with a `<track>`.
- **One clip fails on a phone: isolate it before you fix anything.** Build a test page, one row
  per variant of the failing clip, one change per row (muted, with sound, with captions, another
  file). Each row prints its media events and `error.code`. Tap each row on the phone and take one
  screenshot; the row that fails is the cause. Theories about encoding and a stale
  cache can cost hours and a useless deploy; a test page like this finds a bad `<track>` in one look. Never ship a
  guessed fix and call it done; a fix is done when the failing row plays on a real phone.
- **Two clips that belong together become a story on phones**: one full width, tap for the next,
  thumbnails along the bottom. Side by side is for wide screens only.
- **Stop media before the exit animation, not after it.** Sound went on for 0.9 s after leaving
  a channel because `pause()` ran when the slide-out finished. Opening a dialog pauses the videos
  behind it. Pagecheck row 51 fails a video playing with sound out of sight.
- `preload="metadata"` plus a poster image for lists of videos; `preload="none"` with native HLS in Chrome showed
  a blank player.
- Thumbnails from an image CDN (resized on the fly) load in 0.1 to 0.5 s; the same pictures through a slow relay took
  2 to 5 s a screen.
- **A public page cannot fetch a private-network (VPN, LAN) address from the browser:** Chrome blocks "access the
  local address space". Put a relay or public URL in between.
- **Hotlinked media rots.** Third-party GIF and video links went 404 within months. Embed from a stable host or host
  it yourself.
- Build video tiles with `createElement`, not `innerHTML`: safer, and security lints fail on `innerHTML`.

## Testing video in a headless browser

- **Playwright's bundled Chromium cannot play H.264 or AAC.** Test with real Google Chrome (`channel: "chrome"`), or
  the video never plays and the test lies.
- The test server must answer HTTP Range requests, or Chrome will not play or seek mp4 files.
- Measure the start time (click to first frame) in the real browser and write it down; feel is not a number.
- **Playwright WebKit is not iPhone Safari.** It has no iOS autoplay-with-sound policy, no real
  dynamic toolbar height, and it played the clips the iPhone refused. A page with video is done
  only after it played on a real iPhone, on the live url (SKILL.md § G).
