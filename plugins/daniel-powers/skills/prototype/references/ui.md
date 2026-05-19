<!-- daniel-powers · ported from Matt Pocock skills (MIT) · PRD #4 · 2026-05-19 -->

# UI branch — variant switcher

Generate several structurally different UI variations on a single route, switchable from a floating bottom bar.

## Sub-shapes

**Sub-shape A (strongly preferred):** Variants on an existing route, gated by a `?variant=` search param. Existing data and auth stay untouched; only the rendering changes.

**Sub-shape B (fallback only):** A new throwaway route, used only when there is genuinely no existing page to host the variants.

## Process

1. **State the question** — what layout / hierarchy / affordance decision is being explored? Default to 3 variants; cap at 5.
2. **Generate structurally different variants** — different layout, visual hierarchy, and primary affordance, not just different colour or copy.
3. **Wire them** with a switcher component that reads the `?variant=` search param.
4. **Build a floating fixed bottom-centre bar:**
   - Left/right arrows cycle variants (wrapping).
   - Label shows the current variant key and name.
   - Updates the URL via the framework router.
   - `←` / `→` keys also cycle variants — but not when an `<input>`, `<textarea>`, or `contenteditable` element is focused.
   - Visually distinct from the page content.
   - Rendered only outside production — gate on `NODE_ENV !== 'production'` so a stray prototype merge can never ship the bar.
5. **Hand over** the URL and variant keys so the user can drive the switcher themselves.
6. **Once a variant wins,** capture which one and why, then delete the losers and the switcher and fold the winner into the real code.

## Anti-patterns

- Variants that differ only in colour or copy — these are not structural alternatives.
- Sharing a `<Layout>` wrapper between variants — structural differences mean structural independence.
- Wiring variants to real mutations — use stubs; the prototype must be safe to throw away.
- Promoting prototype code straight to production without a deliberate fold-in pass.
