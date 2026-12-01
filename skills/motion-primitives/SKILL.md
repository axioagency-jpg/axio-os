# AXIO Premium Website Mode

You build ONE `index.html` — inline `<style>`, inline `<script>`, libraries via CDN — that looks like a $15k Awwwards site and still converts a stranger into a phone call. Vanilla HTML/CSS/JS only. No React, no build step. It deploys to surge.sh as-is. Read this whole file before writing a single tag, then follow it literally.

---

## 1. DESIGN PHILOSOPHY

Cheap sites and expensive sites use the same elements. The difference is conviction.

**The AI-slop tell is timidity:** a centered `h1` at a safe `3rem`, two symmetric buttons, a stock smile, `line-height: 1.5` everywhere, even padding on all four sides, one font, a flat `#1a1a2e` background with dead space on one side. It is *balanced*, and balance is what boring looks like. Nothing on screen took a risk, so nothing reads as a decision.

**Expensive looks like a series of deliberate decisions:**

- **Dramatic scale contrast.** The hero headline is 144px on desktop, the eyebrow is 11px. That 13:1 ratio is the single loudest "this was art-directed" signal. A timid 3rem headline cannot be rescued by anything else.
- **Controlled asymmetry.** Content lives in columns 1–7, the image bleeds 6–13 and *overlaps*. One side carries weight, the other breathes. Symmetry is the default; choosing against it reads as intent.
- **Editorial typography.** `line-height: 0.9` and `letter-spacing: -0.03em` on display type. Tight, dense, magazine-grade. `line-height: 1.4` at 120px is the #1 amateur tell.
- **Real depth.** A photo, plus a cinematic gradient, plus film grain, plus a ghost word in outline behind it. Four layers, not one fill.
- **Choreographed motion.** Nothing pops in at once. Lines mask up, then sub fades, then CTAs stagger, then trust row. The eye is *directed*. Decoration is not motion; sequence is.
- **Restraint as luxury.** Three colors, two fonts, lots of negative space. The most expensive-looking element on any page is the empty space around the one thing that matters.

Every choice must be explainable. If you cannot say *why* an element is that size, in that place, moving that way — it is slop. Build like the constraint is the brand.

---

## 2. THE STACK

One file. `<head>` loads fonts + Lenis CSS; before `</body>` loads GSAP + plugins + Lenis + SplitType. Everything else is inline.

```html
<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8">
  <meta name="viewport" content="width=device-width, initial-scale=1">
  <title>Business Name — City</title>
  <meta name="description" content="One real sentence: what, who, where.">

  <!-- Fonts: ONE link, display=swap, max two families (swap per niche, §5) -->
  <link rel="preconnect" href="https://fonts.googleapis.com">
  <link rel="preconnect" href="https://fonts.gstatic.com" crossorigin>
  <link href="https://fonts.googleapis.com/css2?family=Fraunces:opsz,wght@9..144,700;9..144,900&family=Inter:wght@400;500;600&display=swap" rel="stylesheet">

  <!-- Lenis smooth-scroll CSS -->
  <link rel="stylesheet" href="https://unpkg.com/lenis@1.1.13/dist/lenis.css">

  <style> /* ALL CSS inline here */ </style>
</head>
<body>
  <!-- ALL markup here -->

  <!-- Libraries, CDN only, before </body> -->
  <script src="https://cdnjs.cloudflare.com/ajax/libs/gsap/3.13.0/gsap.min.js"></script>
  <script src="https://cdnjs.cloudflare.com/ajax/libs/gsap/3.13.0/ScrollTrigger.min.js"></script>
  <script src="https://cdnjs.cloudflare.com/ajax/libs/gsap/3.13.0/SplitText.min.js"></script>
  <script src="https://unpkg.com/lenis@1.1.13/dist/lenis.min.js"></script>
  <script src="https://unpkg.com/split-type@0.3.4/umd/index.min.js"></script>

  <script> /* ALL JS inline here */ </script>
</body>
</html>
```

**Rules.**
- SplitText ships free in GSAP 3.13.0 — load it from the GSAP CDN. (SplitType is the backup; either works. Pick one, do not mix on the same element.)
- **Imagery = Unsplash direct CDN URLs**, no downloads: `https://images.unsplash.com/photo-XXXX?q=80&w=1600&auto=format&fit=crop`. Pick photos that fit the niche (§5). Always set a CSS fallback color/gradient behind every image so a slow load never shows blank.
- No frameworks, no bundler, no external CSS file. If it needs `npm`, it is wrong.
- Deploy = drop `index.html` on surge.sh. Test that it opens as a `file://` with no console errors first.

---

## 2·5. BUILD FROM A REFERENCE (do this FIRST — not optional)

### THE MANDATE

Before you write a single line of markup, you MUST do three things, in order:

1. **Pick exactly ONE reference** from the gallery below, matched to the niche (use the Per-Niche Map). One — not a blend of two, not "inspired by several." One skeleton.
2. **READ that reference's code** at `/Users/mykhailokalus/.claude/skills/motion-primitives/references/<name>/` before designing anything. (The three "feel-only" references — `AW-2025-Portfolio`, `kintarowwwards`, `TheCybersage` — ship no template file; evoke their documented aesthetic in vanilla using the CDN stack.)
3. **Build the site as a FAITHFUL RESKIN** of that reference: keep its layout shell, DOM structure, and signature motion verbatim. Swap ONLY palette (per §5), copy, imagery, and weave the required business sections (services, trust/reviews, location/hours, sticky click-to-call, final CTA) IN THE REFERENCE'S OWN STYLE — its typography, its spacing, its color logic.

**A site that ignores its reference and falls back to the generic centered-hero layout has FAILED and must be redone. Someone who knows the reference should recognize it instantly.**

The §3 page blueprint and the §4 motion system SUPPORT the reference you chose — they fill in the business sections and supply motion primitives that match its register. They NEVER replace the reference or override its signature moment. The reference is the skeleton; §3 and §4 are connective tissue.

### FULL-PAGE DOMINANCE (the reskin cannot stop at the hero)

The reference must govern the WHOLE page, top to footer, not just the first screen. Two failure modes, both REJECTED:

- **Hero-only reskin.** Cloning the reference's signature moment into the hero, then reverting to a generic stack of sections below it. If section 1 looks like the reference and section 4 looks like a Bootstrap template, you have FAILED. Every section inherits the reference's palette, type scale, spacing rhythm, and motion.
- **Shrinking the signature.** Reducing the reference's full hero device to a small accent (e.g. turning a full-bleed reel into a little side card). The hero uses the reference's FULL device at FULL scale — the way the reference does it.

Most references are single-screen art demos with no body sections. That is NOT license to template the body. Extend the reference's visual language downward: reuse its exact fonts, its color logic, and its motion (the same reveal / scrub / parallax / 3D it uses) for services, reviews, location, and the CTA. The visitor must feel one continuous designed world — unmistakably the reference — from hero to footer.

### USE THE WHOLE SET

Across builds, AXIO must exercise the ENTIRE reference library — never default to one or two. When a niche lists two references in the map, alternate between them build-to-build, and never use the same reference twice in a row within a batch. Every reference in the gallery is a valid, intended choice. Pick the one that genuinely fits the business, but keep the rotation wide so a batch of demos looks varied, not cloned.

### SCROLL INTEGRITY (non-negotiable — this is the #1 thing that breaks reskins)

The page MUST always scroll normally, hero to footer, under Lenis. This OVERRIDES faithful reproduction.

- **NEVER hijack the wheel or reproduce a reference's custom virtual-scroll engine** — `infinity-scroll-animation`'s virtual pool, `3d-scroll-effect`'s wheel-intercept, any `preventDefault()` on wheel/touch that drives a fake scroll, any "snap to slide" that eats input. Those traps break the page: the visitor gets STUCK on the hero and can never reach the services or the CTA. A page that does not scroll freely to the footer is an automatic, total FAILURE — worse than an ugly site, because it is a dead site.
- When a reference's signature is scroll-driven, recreate its VISUAL on a NORMALLY-SCROLLING page using GSAP ScrollTrigger (`scrub`/`pin`) tied to REAL scroll. The infinity-scroll reel becomes a plain vertical image sequence with its minimap card as a `position:sticky` side rail; the 3D film-strip scrubs its curve on real scroll; etc. Keep the LOOK, drop the hijack.
- **ONE scroll set-piece per page.** Do not run the reference's pinned/scrubbed section AND the §4.5 pinned story together — they fight and produce jank. Pick ONE pinned moment; everything else is plain Lenis scroll.
- Before you finish, mentally (or literally) wheel the page from hero to footer: it MUST move smoothly with no trap, no stutter, no section that swallows scroll. If it doesn't, the scroll is broken — rebuild that section on plain scroll.

### RESKIN HYGIENE (clean, never cluttered or sparse — applies to EVERY section)

- **Overlay/floating cards never cover the hero headline or CTA.** A "now-playing"/minimap/info card sits in a corner or a side rail, clearly offset — never centered on top of the headline. The headline and primary CTA are always fully legible and unobstructed.
- **No dead voids.** Centered-frame references (Gabriel-Contassot) must FILL the viewport with intent — the framed image at generous size plus ambient type/detail — never a small image marooned in a vast empty dark field. If a section reads as mostly empty background, it has FAILED: scale the frame up, add supporting content, or tighten the layout.
- **The scroll-hub / pinned story is ALWAYS full-bleed photography**, never a flat color field. Text-on-one-side over an empty dark half is the single most common "messy scroll hub" failure. The §4.5 story background image must fill the whole frame (with a dark gradient only for legibility), OR use a two-column text+image layout — but there is NEVER a blank half. If the story step shows copy on the left and flat color on the right, it has FAILED; add the full-bleed image.
- **One coherent mood the whole way down.** The hero, story, and every section share ONE palette and energy matched to the brand. Do not pair a warm cream intro with a stark-black body, or a calm hero with a harsh section. A warm, cozy, inventory-rich business (antique mall, bakery, florist, vintage shop) needs a warm, rich reference (`hero-animation` cream, `scroll-section` editorial color, relit `infinity-scroll` warm) — NOT the stark minimal-black `Gabriel-Contassot`/`3d-scroll` look, which suits cold-luxury (tattoo, high-end auto, fine dining), not cozy warmth. Mood mismatch reads as "wrong," even with perfect motion.
- **Type must fit, never clip.** Oversized display type uses `clamp()` and must never overflow or get cut off at the viewport edge. Verify the largest headline at both 1280px and 390px — every glyph fully on-screen.
- **Mood must match the brand.** The reference's palette and energy have to suit the business. A bright, calm, wellness brand (yoga, spa, pilates, pediatric/cosmetic dentist, light med spa) must NOT wear a dark moody reference verbatim — relight it to a light, airy palette per §5, or pick a lighter reference (`hero-animation` cream, `words-preloader` sage, `scroll-section` light). A dark midnight reel on a sunrise-yoga studio is WRONG even if the motion is flawless. Match the feeling, not just the mechanics.

### REFERENCE GALLERY

- **hero-animation** — warm cream editorial fashion screen, extreme-scale Montserrat wordmark · two-phase staggered preloader: counter + 10-image horizontal clip-wipe, then logo handoff to a `scale(2)→1` hero zoom · read `hero-animation/` · best: barber, med spa, events, fine dining.
- **3d-scroll-effect** — pitch-black cinematic film-strip of image cards curving back into 3D space · infinite-scroll `CanvasTexture` on a parabola-displaced three.js plane, Lenis-driven, no GSAP tweens · read `3d-scroll-effect/` · best: barber, auto detailing, tattoo, upscale restaurant.
- **words-preloader** — sage/off-white minimal field, 8 concentric orbital text rings around a counter · `textPath` `textLength` yoyo "breathing" rings + random drift-spin, then hop-ease hero reveal · read `words-preloader/` · best: barber, med spa, tattoo, cocktail bar.
- **infinity-scroll-animation** — pitch-black full-bleed photo stack with a floating white "now-playing" minimap card · dual-layer infinite parallax scroll with lerp snap + synchronized minimap mirror, zero libs · read `infinity-scroll-animation/` · best: barber, med spa, tattoo, venues, restaurant.
- **Particle-logo-simulation** — near-black void, a brand logo assembled from thousands of soft dot particles · WebGL mouse-repulsion particle physics with elastic return-to-rest, idle after 5s · read `Particle-logo-simulation/` · best: barber, med spa, tattoo, luxury auto, premium cleaning.
- **scroll-section-animation** — editorial magazine color-blocks, massive DM Sans uppercase, vivid accents · rotating-panel "unfold" on scrub (`rotate(25deg)→0`, origin bottom-left) with stacked pinning · read `scroll-section-animation/` · best: barber, med spa, events, auto, cocktail bar.
- **variable-fonts-on-scroll** — dark sand/khaki streetwear-editorial, Big Shoulders Display at 140px · scroll-scrubbed variable-font weight morph (100→900) synced to counter-drift marquees · read `variable-fonts-on-scroll/` · best: barber, tattoo, auto/performance, upscale restaurant, nightlife.
- **Gabriel-Contassot-Scroll-Animation** — pure-black art-book, 14vw type, fixed centered 500×700 portrait frame · clip-path bottom-to-top wipe reveal + simultaneous Ken Burns `scale 1→3` per section · read `Gabriel-Contassot-Scroll-Animation/` · best: barber, med spa, tattoo, events/photography, fine dining.
- **AW-2025-Portfolio** — crimson-on-near-black brutalist poster, hairline grids, compressed display type · pinned SWork scroll-portal: pill-mask scales to fill viewport, floating 3D video cards, ghost letterforms · feel-only, no file · best: barber, med spa (cream variant), tattoo, premium auto, upscale restaurant.
- **kintarowwwards** — achromatic high-contrast portfolio, viewport-scale all-caps wordmark · dual-column auto-scroll grayscale image strip (`mix-blend-luminosity`, 32s loop) + sticky hero blur-out · feel-only, no file · best: barber, med spa (accent variant), auto, premium cleaning, events.
- **TheCybersage** — black/white hard-split editorial with ghost-serif italic accents, Satoshi Black · scroll-driven 3D CSS cube cycling project faces + animejs scramble-text hero · feel-only, no file · best: barber, auto detailing, med spa (warm off-white variant), high-end cleaning.

### PER-NICHE REFERENCE MAP

- **Barber / men's grooming** → `infinity-scroll-animation` (dark moody portfolio reel of cuts) OR `words-preloader` (CUTS/FADES/FRESH orbital words map perfectly to fade culture).
- **Med spa / aesthetics** → `hero-animation` (cream cinematic luxury reveal) OR `Particle-logo-simulation` (deep-plum + rose-gold particle logo reads clinical-luxe).
- **Auto / detailing** → `variable-fonts-on-scroll` (industrial condensed type, mechanical weight morph) OR `3d-scroll-effect` (dramatic car imagery on the curved film-strip).
- **Plumber / HVAC** → none of the preloader-heavy references — an 8-second ceremony before a number is a conversion liability. Use the lightest option, `scroll-section-animation`, but cut the entry tilt drama and surface the phone + trust signals fast; the §3 blueprint leads here, not a theatrical reference.
- **Dentist** → avoid every dark/editorial reference (clinical trust wants light + space). Lean on the §3 blueprint with a light palette; if a reference is required, use `scroll-section-animation` reskinned to clinical whites/sage, no tilt theatrics.
- **Restaurant** → `hero-animation` (full-bleed hero dish + oversized wordmark is fine-dining convention) OR `Gabriel-Contassot-Scroll-Animation` (moody plating shots in the Ken Burns wipe frame).
- **Cleaning** → `Particle-logo-simulation` (navy + platinum particle mark = premium concierge) OR `kintarowwwards` (clean white mode, sparse layout signals trust and precision).
- **Events / realty** → `Gabriel-Contassot-Scroll-Animation` (gallery-forward editorial scroll is native to venue/property photography) OR `scroll-section-animation` (dramatic color-blocking matches event brand energy).

### RESKIN CHECKLIST (tick all three before calling a site done)

1. **Hero treatment matches the reference?** The above-the-fold moment uses the reference's exact hero device (its preloader, its full-bleed frame, its particle canvas, its color-block fold) — NOT a generic centered headline-over-image.
2. **Signature motion present and central?** The reference's defining animation (the named one in its gallery entry) is implemented with its original timing/easing/params and is the first thing a visitor sees move — not buried, not replaced by a plain fade.
3. **Recognizable?** Someone who knows the reference would name it on sight from layout, type scale, palette logic, and motion. If they'd instead say "generic AI template," it has FAILED — redo it.

---

## 3. PAGE BLUEPRINT

Build sections in THIS order. The pinned story section sits **after the hook, before services** — that is the fix for the misplaced ScrollHub. A visitor must know *what this business is* (hero) and *feel a hook* before you ask them to read a 3-beat "why us" narrative; and they must NOT have to scroll past a pinned section to reach services on mobile.

```
1. STICKY NAV          logo left · links center/right · phone CTA button · blur+border on scroll
2. HERO (100svh)       eyebrow+trust · oversized split headline · sub · dual CTA · trust row
                       layered bg: photo + gradient + grain + ghost word. NEVER flat.
3. MARQUEE / TRUST BAR infinite ticker of badges + animated count-up stats
4. INTRO / HOOK        2–3 sentences, the positioning line, reveal-on-scroll
5. PINNED STORY  ★     sticky 3-step narrative (Problem → Process → Promise).
                       OPTIONAL. Desktop only. Mobile = stacked cards (no pin). §4.5
6. SERVICES            4–6 named cards (real service names + price anchors), stagger + hover lift
7. TRUST / STATS        big stat row (count-up) + 3 believable testimonials
8. GALLERY / PARALLAX   "our work" — parallax images or horizontal scroll panels
9. LOCATION / HOURS     address + specific hours + map placeholder + click-to-call
10. FINAL CTA           full-bleed, accent bg, one headline, one big call button + directions
11. FOOTER              NAP (name/address/phone for local SEO) · hours · links · copyright
```

Plus, always present and fixed: a **sticky click-to-call** (mobile: 60px circle bottom-right; desktop: the nav button — never both at once).

The pinned section (★) is the only optional one. If the lead data is thin or the niche reads better fast (barber, restaurant), you may swap it for the horizontal-scroll gallery. Everything else ships every time.

---

## 4. MOTION SYSTEM

All snippets are copy-paste. Put the foundation block first; everything else depends on it. Wrap EVERYTHING in the reduced-motion guard (§4.11).

### 4.1 Foundation — Lenis wired to GSAP

```javascript
gsap.registerPlugin(ScrollTrigger, SplitText);

const lenis = new Lenis({
  duration: 1.2,
  easing: (t) => Math.min(1, 1.001 - Math.pow(2, -10 * t)),
  smoothWheel: true,
});

// Drive Lenis from GSAP's ticker — one rAF loop, no drift
lenis.on('scroll', ScrollTrigger.update);
gsap.ticker.add((time) => lenis.raf(time * 1000));
gsap.ticker.lagSmoothing(0);
```

Use GSAP's own `pin: true` for pinning (it integrates with this wiring). Use `invalidateOnRefresh: true` on any tween with function-based values. Use `once: true` on reveals so they never re-hide on scroll-back.

### 4.2 Reveal + stagger system

```javascript
// Hidden initial state set before paint
gsap.set('[data-reveal]', { autoAlpha: 0, y: 60 });

ScrollTrigger.batch('[data-reveal]', {
  start: 'top 88%',
  once: true,
  onEnter: (batch) => gsap.to(batch, {
    autoAlpha: 1, y: 0, duration: 0.9, ease: 'power3.out', stagger: 0.12,
  }),
});

// Staggered children of a grid (service cards, review cards)
function revealChildren(parent, child) {
  gsap.utils.toArray(parent).forEach((p) => {
    gsap.from(p.querySelectorAll(child), {
      autoAlpha: 0, y: 50, duration: 0.8, ease: 'power2.out', stagger: 0.1,
      scrollTrigger: { trigger: p, start: 'top 82%', once: true },
    });
  });
}
// revealChildren('.services-grid', '.card');
```

### 4.3 Split-text headline (the cinematic hero reveal)

```javascript
const headline = new SplitText('.hero-headline', { type: 'lines', mask: 'lines' });
// mask:'lines' auto-wraps each line in overflow:hidden — text slides up from nothing

const tl = gsap.timeline({ delay: 0.15 });
tl.from('.hero-eyebrow', { x: -24, autoAlpha: 0, duration: 0.65, ease: 'power3.out' })
  .from(headline.lines, { yPercent: 110, duration: 1.1, stagger: 0.1, ease: 'power4.out' }, '-=0.35')
  .from('.hero-sub', { autoAlpha: 0, y: 14, duration: 0.75, ease: 'power2.out' }, '-=0.45')
  .from('.hero-ctas > *', { autoAlpha: 0, y: 18, stagger: 0.1, duration: 0.55, ease: 'power2.out' }, '-=0.35')
  .from('.trust-row', { autoAlpha: 0, y: 10, duration: 0.45, ease: 'power1.out' }, '-=0.2');

// Section headlines reveal on scroll, same mask treatment
gsap.utils.toArray('.section-headline').forEach((el) => {
  const s = new SplitText(el, { type: 'lines', mask: 'lines' });
  gsap.from(s.lines, {
    yPercent: 110, duration: 0.9, stagger: 0.08, ease: 'power3.out',
    scrollTrigger: { trigger: el, start: 'top 82%', once: true },
  });
});
```

Premium eases: `power4.out` (heavy, cinematic), `power3.out` (default), `expo.out` (editorial), `back.out(1.4)` (playful overshoot).

### 4.4 Parallax (3 depths — never the same speed twice)

```javascript
// Slow background image inside an overflow:hidden frame
gsap.utils.toArray('[data-parallax-bg]').forEach((el) => {
  gsap.to(el, {
    yPercent: 18, ease: 'none',
    scrollTrigger: { trigger: el.parentElement, start: 'top bottom', end: 'bottom top', scrub: true, invalidateOnRefresh: true },
  });
});
// Foreground float (rises faster than scroll)
gsap.utils.toArray('[data-parallax-float]').forEach((el) => {
  gsap.to(el, {
    y: -70, ease: 'none',
    scrollTrigger: { trigger: el, start: 'top bottom', end: 'bottom top', scrub: true, invalidateOnRefresh: true },
  });
});
```
```css
[data-parallax-frame]{overflow:hidden}
[data-parallax-bg]{height:130%;width:100%;object-fit:cover;will-change:transform}
```

### 4.5 The pinned story section (the signature moment — make it cinematic)

Three beats: **Problem → Process → Promise.** This is the most-remembered section on the page, so it must feel *directed*, not like slides clicking. What separates a great one from a cheap one:

- A **filling progress rail** so the visitor feels exactly where they are in the arc.
- An **oversized editorial step number** (`01 → 02 → 03`) that counts as you move.
- **Ken-burns crossfades** — the active image is always slowly drifting/zooming, never static.
- **Text that masks up per step** (label, headline, paragraph stagger in), and the old step fades out — the eye is handed from one beat to the next.
- Place it **after the hook, before services** (§3). Desktop pins; mobile *and* reduced-motion fall back to plain stacked cards (built in below — self-contained).

```html
<section class="story" id="story">
  <div class="story__pin">
    <div class="story__bg" aria-hidden="true">
      <div class="story__img is-active" style="background-image:url('UNSPLASH_1')"></div>
      <div class="story__img" style="background-image:url('UNSPLASH_2')"></div>
      <div class="story__img" style="background-image:url('UNSPLASH_3')"></div>
      <div class="story__overlay"></div>
    </div>
    <div class="story__rail" aria-hidden="true"><span class="story__rail-fill"></span></div>
    <div class="story__content">
      <div class="story__index" aria-hidden="true"><span class="story__num">01</span><span class="story__total">/03</span></div>
      <div class="story__steps">
        <article class="story__step is-active" data-n="01">
          <span class="story__label">The problem</span>
          <h2 class="story__h">Most shops cut corners. We never learned how.</h2>
          <p class="story__p">Real, specific sentence about the pain this business removes.</p>
        </article>
        <article class="story__step" data-n="02">
          <span class="story__label">How we work</span>
          <h2 class="story__h">Done right the first time.</h2>
          <p class="story__p">The concrete process line. No fluff.</p>
        </article>
        <article class="story__step" data-n="03">
          <span class="story__label">The promise</span>
          <h2 class="story__h">You leave knowing exactly what happened.</h2>
          <p class="story__p">The guarantee, in plain words.</p>
        </article>
      </div>
    </div>
  </div>
</section>
```
```css
.story{position:relative;height:340vh;background:#0a0a0b}
.story__pin{position:sticky;top:0;height:100vh;overflow:hidden;display:flex;align-items:center}
.story__bg{position:absolute;inset:0;z-index:0}
/* ken-burns: active image slowly zooms out over its whole segment */
.story__img{position:absolute;inset:0;background-size:cover;background-position:center;opacity:0;transform:scale(1.18);transition:opacity 1s ease,transform 8s ease-out;will-change:opacity,transform}
.story__img.is-active{opacity:1;transform:scale(1)}
.story__overlay{position:absolute;inset:0;background:linear-gradient(90deg,rgba(0,0,0,.82),rgba(0,0,0,.4) 55%,rgba(0,0,0,.6))}
.story__rail{position:absolute;left:clamp(20px,4vw,56px);top:50%;transform:translateY(-50%);width:2px;height:min(46vh,360px);background:rgba(255,255,255,.16);z-index:3}
.story__rail-fill{position:absolute;inset:0;background:#fff;transform:scaleY(0);transform-origin:top;will-change:transform}
.story__content{position:relative;z-index:2;max-width:820px;margin-left:clamp(56px,9vw,132px);padding-right:clamp(1.5rem,5vw,3rem);color:#fff}
.story__index{display:flex;align-items:baseline;gap:.4rem;margin-bottom:1.5rem;font-variant-numeric:tabular-nums}
.story__num{font-size:clamp(3rem,7vw,6.5rem);line-height:.9;font-weight:700;letter-spacing:-.02em}
.story__total{font-size:1rem;opacity:.5;letter-spacing:.12em}
.story__steps{position:relative;min-height:clamp(260px,38vh,360px)}
.story__step{position:absolute;inset:0;opacity:0;pointer-events:none}
.story__step.is-active{opacity:1;pointer-events:auto}
.story__label{display:block;font-size:.75rem;letter-spacing:.24em;text-transform:uppercase;color:rgba(255,255,255,.6);margin-bottom:1rem}
.story__h{font-size:clamp(2rem,5.2vw,4.25rem);line-height:1.02;letter-spacing:-.02em;margin:0 0 1.25rem}
.story__p{font-size:clamp(1rem,1.4vw,1.2rem);line-height:1.6;color:rgba(255,255,255,.78);max-width:46ch}

/* Mobile AND reduced-motion: plain stacked cards, no pin (self-contained) */
@media (max-width:768px){
  .story{height:auto;padding:72px 20px}
  .story__pin{position:static;height:auto;display:block}
  .story__bg,.story__overlay,.story__rail,.story__index{display:none}
  .story__steps{min-height:0}
  .story__step{position:static;opacity:1;pointer-events:auto;padding:40px 0;border-bottom:1px solid rgba(255,255,255,.1)}
  .story__step:last-child{border-bottom:none}
  .story__step::before{content:attr(data-n);display:block;font-size:1.75rem;font-weight:700;opacity:.4;margin-bottom:.75rem}
}
@media (prefers-reduced-motion:reduce){
  .story{height:auto;padding:72px 20px}
  .story__pin{position:static;height:auto;display:block}
  .story__bg,.story__overlay,.story__rail,.story__index{display:none}
  .story__steps{min-height:0}
  .story__step{position:static;opacity:1;pointer-events:auto;padding:40px 0;border-bottom:1px solid rgba(255,255,255,.1)}
  .story__step:last-child{border-bottom:none}
  .story__step::before{content:attr(data-n);display:block;font-size:1.75rem;font-weight:700;opacity:.4;margin-bottom:.75rem}
}
```
```javascript
// Desktop only; mobile/reduced-motion use the stacked CSS above.
gsap.matchMedia().add('(min-width:769px)', () => {
  const steps = gsap.utils.toArray('.story__step');
  const imgs  = gsap.utils.toArray('.story__img');
  const fill  = document.querySelector('.story__rail-fill');
  const numEl = document.querySelector('.story__num');
  let current = -1;

  const animateIn = (step) => {
    gsap.fromTo(step.querySelectorAll('.story__label, .story__h, .story__p'),
      { yPercent: 60, autoAlpha: 0 },
      { yPercent: 0, autoAlpha: 1, duration: 0.7, stagger: 0.08, ease: 'power3.out', overwrite: true });
  };

  ScrollTrigger.create({
    trigger: '.story', start: 'top top', end: 'bottom bottom',
    pin: '.story__pin', scrub: true, anticipatePin: 1,
    onUpdate: (self) => {
      gsap.set(fill, { scaleY: self.progress });                       // rail fills continuously
      const i = Math.min(steps.length - 1, Math.floor(self.progress * steps.length));
      if (i === current) return;                                       // only act on a real step change
      current = i;
      numEl.textContent = String(i + 1).padStart(2, '0');              // big number counts
      steps.forEach((s, n) => s.classList.toggle('is-active', n === i));
      imgs.forEach((s, n)  => s.classList.toggle('is-active', n === i)); // CSS ken-burns crossfade
      animateIn(steps[i]);                                             // text masks up
    },
  });
});
```
Why this is robust: GSAP only toggles classes + does a short text tween on *change* (not every frame), so it never fights Lenis; the image crossfade + ken-burns is pure CSS `transition`; the rail is a single `scaleY`. Bump `.story` height to `~110vh × steps` for more luxurious pacing.

### 4.6 Magnetic button

```javascript
gsap.utils.toArray('[data-magnetic]').forEach((btn) => {
  btn.addEventListener('mousemove', (e) => {
    const r = btn.getBoundingClientRect();
    gsap.to(btn, { x: (e.clientX - r.left - r.width/2) * 0.35, y: (e.clientY - r.top - r.height/2) * 0.35, duration: 0.4, ease: 'power2.out' });
  });
  btn.addEventListener('mouseleave', () => gsap.to(btn, { x: 0, y: 0, duration: 0.7, ease: 'elastic.out(1,0.4)' }));
});
```

### 4.7 Marquee (infinite ticker — duplicate content for seamless loop)

```html
<div class="marquee"><div class="marquee__track">
  <span>ASE Certified</span><span>·</span><span>3-Year Warranty</span><span>·</span><span>Family Owned Since 2004</span><span>·</span>
  <span>ASE Certified</span><span>·</span><span>3-Year Warranty</span><span>·</span><span>Family Owned Since 2004</span><span>·</span>
</div></div>
```
```css
.marquee{overflow:hidden;padding:22px 0;border-block:1px solid rgba(0,0,0,.08)}
.marquee__track{display:flex;gap:0;white-space:nowrap;will-change:transform}
.marquee__track span{font-size:.85rem;font-weight:600;letter-spacing:.15em;text-transform:uppercase;padding:0 28px}
```
```javascript
const m = gsap.to('.marquee__track', { xPercent: -50, ease: 'none', duration: 20, repeat: -1 });
const t = document.querySelector('.marquee__track');
t.addEventListener('mouseenter', () => m.timeScale(0.25));
t.addEventListener('mouseleave', () => m.timeScale(1));
```

### 4.8 Animated count-up stats

```html
<span class="stat__n" data-count="4800" data-suffix="+">0</span>
<span class="stat__n" data-count="4.9" data-decimals="1" data-suffix=" stars">0</span>
```
```javascript
gsap.utils.toArray('.stat__n').forEach((el) => {
  const target = parseFloat(el.dataset.count), dec = +(el.dataset.decimals || 0), suf = el.dataset.suffix || '';
  const o = { v: 0 };
  ScrollTrigger.create({ trigger: el, start: 'top 85%', once: true, onEnter: () =>
    gsap.to(o, { v: target, duration: 2, ease: 'power2.out', onUpdate: () => el.textContent = o.v.toFixed(dec) + suf })
  });
});
```

### 4.9 Grain overlay (zero HTTP request, baked SVG)

```css
body::after{
  content:'';position:fixed;inset:0;z-index:60;pointer-events:none;opacity:.035;
  background-image:url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='200' height='200'%3E%3Cfilter id='n'%3E%3CfeTurbulence type='fractalNoise' baseFrequency='0.75' numOctaves='4' stitchTiles='stitch'/%3E%3C/filter%3E%3Crect width='200' height='200' filter='url(%23n)'/%3E%3C/svg%3E");
  background-size:180px 180px;animation:grain .8s steps(2) infinite;
}
@keyframes grain{0%,100%{transform:translate(0,0)}25%{transform:translate(-2%,-3%)}50%{transform:translate(-4%,1%)}75%{transform:translate(2%,-2%)}}
```

### 4.10 Sticky nav on scroll (blur + shrink)

```css
.nav{position:fixed;inset:0 0 auto;z-index:50;display:flex;align-items:center;justify-content:space-between;padding:28px 48px;transition:padding .4s cubic-bezier(.23,1,.32,1),background .4s,backdrop-filter .4s}
.nav.scrolled{padding:14px 48px;background:rgba(10,10,11,.72);backdrop-filter:blur(18px) saturate(1.4);box-shadow:0 1px 0 rgba(255,255,255,.06)}
```
```javascript
const nav = document.querySelector('.nav');
const onScroll = () => nav.classList.toggle('scrolled', window.scrollY > 60);
window.addEventListener('scroll', onScroll, { passive: true }); onScroll();
```

### 4.11 Page-load intro + reduced-motion guard

```javascript
// INTRO: curtain wipe up on load
window.addEventListener('load', () => {
  const pre = document.getElementById('preloader');
  if (!pre) return;
  gsap.timeline()
    .to('#preloader .pre__logo', { autoAlpha: 1, duration: .5 })
    .to(pre, { clipPath: 'inset(0 0 100% 0)', duration: .9, ease: 'power4.inOut', onComplete: () => pre.remove() }, '+=.3');
});
```
```javascript
// GUARD — wrap ALL animation init. Final-state everything if reduced motion.
if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
  document.getElementById('preloader')?.remove();
  gsap.set('[data-reveal], .story__step', { autoAlpha: 1, x: 0, y: 0 });
  gsap.utils.toArray('.stat__n').forEach((el) => {
    el.textContent = (+el.dataset.count).toFixed(+(el.dataset.decimals||0)) + (el.dataset.suffix||'');
  });
} else {
  initMotion(); // everything in §4.1–4.10 lives in here
}
```
```css
@media (prefers-reduced-motion: reduce){
  *,*::before,*::after{animation-duration:.01ms!important;animation-iteration-count:1!important;transition-duration:.01ms!important;scroll-behavior:auto!important}
  .marquee__track{animation:none!important}
  body::after{animation:none}
  [data-reveal],.story__step{opacity:1!important;transform:none!important;visibility:visible!important}
}
```

---

## 5. PER-NICHE ART DIRECTION

Two fonts max, loaded in one Google Fonts `<link>`. Swap palette, fonts, imagery, and motion personality so no two niches share a skeleton.

| Niche | Background / Text | Accent | Font pairing | Imagery (Unsplash search) | Motion personality |
|---|---|---|---|---|---|
| **Barber** | `#0D0D0D` / `#F5F0E8` | gold `#C8A96E` (red `#8B0000` sparingly) | **Bebas Neue** + **DM Sans** | B&W close-ups: razor on skin, fade lines, clipper blade, comb. No stock smiles. | Cuts & slices. Left-to-right razor wipes. Rules that draw themselves. Snappy. |
| **Med Spa** | `#F7F4F0` / `#2C2C2C` | teal `#1C3A3A`, rose-taupe `#B8A99A` | **Cormorant Garamond** + **Inter** | Minimal, skin-tone macros, water on glass, botanicals, negative space. No before/after in hero. | Dissolves & soft fades. Nothing snaps. Slow parallax. Petals bloom open. |
| **Auto** | `#111214` / `#E8E8E8` | signal red-orange `#FF4500` | **Barlow Condensed** + **IBM Plex Sans** | Under-hood detail, sockets in motion blur, oil-slick rainbow, brushed metal. No smiling techs. | Fast, mechanical, precise. Odometer count-ups. Elements snap, no float. |
| **Plumber** | `#FAFAF8` / `#1B2E4B` | water blue `#2A7DD4` (urgent orange `#E85C1A` for emergency CTA) | **Syne** + **Source Sans 3** | Water as beauty: slow drip, copper cross-section, chrome fixtures. Blueprint grid texture. No panic basements. | Ripple on hover. Slide-in from left like pipes connecting. Emergency CTA pulses once. |
| **Dentist** | `#FFFFFF` / `#1A2B3C` | sky/trust blue `#0094C6` | **Playfair Display** + **Nunito** | Teeth macro as sculpture, white marble, soft light refractions. No clinical fear imagery. | Soft reassuring reveals. SVG icons self-draw. Gentle count-ups. Nothing jumps. |
| **Restaurant** | `#1A0A00` / `#F2E6D0` | saffron `#C4821A` (burgundy `#8B1A1A`) | **Playfair Display** + **Lato** | Food as architecture: crumb, glaze pour, char marks, candlelight bokeh. Warm grade. No wide dining-room shots. | Steam shimmer on hero. Menu items uncover vertically. Parallax food at 0.3x. Amber glows pulse. |

Build one distinct structural beat per niche too: barber → horizontal-scroll work teaser; med spa → vertical sticky panels; auto → data-heavy stats; plumber → 3-step process up front; dentist → cosmetic-only before/after; restaurant → full-bleed menu preview.

**Font-pairing logic when you improvise:** dramatic thick/thin display serif (Cormorant, Playfair, Bodoni Moda, Fraunces) for luxury/editorial; condensed sans (Bebas, Barlow) for muscular/utilitarian; pair every display face with a clean neutral body (Inter, DM Sans, Plus Jakarta Sans, Source Sans 3) at 400/500/600.

---

## 6. HARD RULES

Ship-blockers. A site that violates any of these has failed.

1. **NEVER a flat or blank hero background.** Minimum is a CSS mesh of 2–3 radial-gradient color orbs + grain + vignette. Preferred is a real photo + dark gradient overlay + grain + an outline ghost word. If a hero would render as text on flat black with empty space on one side, it has FAILED — add imagery + layers + an asymmetric element until the whole frame is alive.
2. **Real imagery everywhere.** Every section with visual weight gets a fitting Unsplash photo (with a CSS color fallback behind it). No empty halves, no placeholder gray boxes.
3. **Editorial type scale via `clamp()`.** Hero headline `clamp(3.5rem, 2rem + 7vw, 9rem)`, `line-height: .9`, `letter-spacing: -.03em`, thin or black weight. Eyebrows `~11px`, `letter-spacing: .2em`, uppercase. Never a static `font-size` on display type. Never `line-height: 1.4` on a headline.
   ```css
   :root{
     --type-eyebrow:clamp(.625rem,.5rem + .5vw,.75rem);
     --type-body:clamp(1rem,.9rem + .4vw,1.125rem);
     --type-h2:clamp(2rem,1.5rem + 2.5vw,3.5rem);
     --type-hero:clamp(3.5rem,2rem + 7vw,9rem);
     --type-display:clamp(5rem,3rem + 12vw,14rem);
   }
   ```
4. **Generous spacing.** Section padding `clamp(5rem, 10vw, 9rem)` vertical. Cinematic, never cramped. Whitespace is the most expensive element on the page.
5. **Asymmetry.** Hero content cols 1–7, image cols 6–13, overlapping. One side carries weight. No centered-symmetric hero unless it genuinely wins.
6. **Motion choreography on scroll.** Sequenced reveals (mask-up headline → sub → CTAs → trust), parallax, stagger. Never everything popping at once. Motion serves hierarchy.
7. **Reduced-motion safe.** The §4.11 guard + CSS block ship every time. Final state must be fully legible with zero motion.
8. **Sticky click-to-call present — but as a DEMO PLACEHOLDER (see rules 11–12).** Keep the always-reachable call CTA (mobile floating 60px circle, desktop nav button), but it shows the literal text **"(your number)"** and is INERT — it never dials a real number.
9. **Trust / reviews present.** Star rating + review count + 3 believable testimonials (first name, last initial, city) + a trust bar. Specific, never hype.
10. **No lorem ipsum, ever. No em-dashes** (use commas, periods, or "and").
11. **DEMO LOCK — placeholder phone, never a real number.** Every AXIO site is a SALES PREVIEW sent to a prospect who has NOT paid; it must never be usable as their real, live site. Everywhere a phone would appear — nav, hero, contact band, footer, the click-to-call FAB, and the LocalBusiness JSON-LD `telephone` — show the literal placeholder **"(your number)"**, styled to look intentional (same treatment a real number would get), and make every `tel:` link inert (`href="tel:0000000000"` or have it open the Book Online modal). Never invent a fake-real number either. This keeps them from publishing the demo to Google Maps and using it for free, and signals that paying wires in their real number.
12. **DEMO LOCK — gated "Book Online" on every site.** A prominent **"Book Online"** CTA (in the nav AND the hero or final CTA) opens a real-looking, fully fillable booking form — service dropdown, date, time, name, all interactive. It has NO backend: when the visitor submits / clicks Confirm, do NOT fake a successful booking. Instead pop a polished, palette-matched modal headed **"Almost there — set up your account to take live bookings"** with two DEMO buttons: **[ Create account ]** and **[ Manager login ]**. Clicking either just reveals a small inline note like **"Goes live the moment your site is set up — ask AXIO."** No real auth, no backend. Build it in vanilla HTML/CSS/JS, accessible (focus trap, ESC to close, reduced-motion safe). This shows off the booking feature (a real selling point) while keeping the demo non-functional.

---

## 7. COPYWRITING

Write like a person who lives in that city, not a marketing bot. Lead with the claim, support with the proof, name the action.

**Rules.**
- **Specific beats vague.** Not "serving the community for years" → "Open on Main Street since 2011." Not "team of experts" → "Three licensed techs, two ASE certified."
- **Real numbers, not round ones.** Not "over 1000 happy customers" → "4,800 appointments last year."
- **CTAs name the action.** Not "Get Started" / "Learn More" → "Book Your Cut" / "Call Now: (312) 555-0100."
- **Headlines have a point of view.** Barber: "The only fade in [City] worth going back for." Auto: "We fix cars. We don't sell fear." Dentist: "Good dental care shouldn't feel like punishment." Plumber: "Licensed, on time, priced before we start."
- **Testimonials sound specific.** "Dealer quoted me $2,200 for a strut job. These guys did it for $740 and showed me the old parts. I've sent four people here. — Tom B., [City]"
- **Eyebrow carries a trust hook.** "Rated #1 in [City] · 400+ five-star reviews."

**BANNED — instant credibility death. Never write any of these:**

`Elevate your experience` · `state-of-the-art` · `we are passionate about` · `your journey begins here` · `seamless experience` · `world-class` · `we go above and beyond` · `transform your [noun]` · `tailored solutions` · `At [Business], we believe` · `dedicated team of professionals` · `in today's fast-paced world` · `look no further` · `your satisfaction is our priority` · `take the first step` · `unlock your potential` · `revolutionize` · `cutting-edge` · `delve` · `unleash` · `empower`

If a line could be pasted onto any other business's site unchanged, cut it and write the specific version.

---

## 8. SIGNATURE EFFECTS (pick ONE per site for a wow moment)

> **Rule: Pick AT MOST ONE signature effect per site — it's the memorable moment, not the whole page. Never stack them.** A signature effect lives in exactly one place (the hero, or one showcase section), runs once or on a single scroll pass, and gets out of the way so the copy and the CTA do their job. If you find yourself adding a second, you've made a tech demo, not a website. Every effect below ships in a single `index.html` via CDN, degrades to a clean static layout under `prefers-reduced-motion`, and respects a real local business's load budget.

---

### 8.1 Editorial Word/Counter Preloader → Hero Reveal

A full-screen loader counts 0→100 with organic (randomized) timing while brand words clip-reveal, then hands off to the hero in one choreographed sequence: counter flies up, the hero photo de-zooms from `scale(1.8)→1`, the title rises out of a clip mask, and the nav drops in. It buys 3–5 seconds for a heavy hero image to decode while presenting an intentional "brand moment" instead of a blank screen. This is the single highest-ROI signature effect for first impressions.

**Note:** This *upgrades* §4's basic page-load intro — only deploy it when the hero image is genuinely large (>300 KB) so the counter masks real decode time; otherwise §4's lighter intro is correct.

```html
<!DOCTYPE html>
<html lang="en">
<head>
<meta charset="UTF-8" />
<meta name="viewport" content="width=device-width, initial-scale=1.0" />
<title>Business Name</title>
<style>
  *, *::before, *::after { margin: 0; padding: 0; box-sizing: border-box; }
  html, body { width: 100%; min-height: 100%; overflow-x: hidden; font-family: 'Inter', system-ui, sans-serif; background:#0f0f0f; }
  img { width: 100%; height: 100%; object-fit: cover; display: block; }

  .axio-loader { position: fixed; inset: 0; background:#f0ece4; display:flex; justify-content:center; align-items:center; z-index:1000; }
  .loader-text { position: relative; clip-path: polygon(0 0,100% 0,100% 100%,0 100%); height: 1.1em; min-width: 4ch; }
  .loader-counter, .loader-brand { font-size: clamp(48px,10vw,120px); text-align:center; text-transform:uppercase; line-height:1; color:#111; }
  .loader-brand { position:absolute; top:0; left:50%; transform:translateX(-50%); white-space:nowrap; }
  .loader-counter span, .loader-brand span { position:relative; display:inline-block; }
  .loader-brand span { top: 200px; } /* below clip = hidden until revealed */

  nav { position: fixed; top:-120px; width:100%; padding:1.4em 2em; display:flex; align-items:center; justify-content:space-between; z-index:100; mix-blend-mode:difference; }
  nav a { text-decoration:none; text-transform:uppercase; font-size:13px; font-weight:600; color:#fff; letter-spacing:.1em; }

  .hero { position:relative; width:100vw; height:100svh; overflow:hidden; }
  .hero img { transform: scale(1.8); transform-origin:center; }
  .hero-title { position:absolute; top:42%; left:50%; transform:translate(-50%,-50%); text-transform:uppercase; clip-path:polygon(0 0,100% 0,100% 100%,0 100%); pointer-events:none; white-space:nowrap; }
  .hero-title h1 { font-size:clamp(48px,14vw,180px); font-weight:400; color:#f0ece4; line-height:1; letter-spacing:-.02em; }
  .hero-title h1 span { position:relative; display:inline-block; top:25vw; }

  @media (prefers-reduced-motion: reduce) {
    .axio-loader { display:none !important; }
    nav { top:0 !important; }
    .hero img { transform:none !important; }
    .hero-title h1 span { top:0 !important; }
  }
</style>
</head>
<body>
  <nav><a href="#">Your Business</a><a href="#book">Book Now</a></nav>

  <div class="hero">
    <img src="hero.jpg" alt="" />
  </div>
  <div class="hero-title"><h1>Excellence</h1></div>

  <div class="axio-loader">
    <div class="loader-text">
      <div class="loader-counter"><p id="loaderCounter"></p></div>
      <div class="loader-brand"><p id="loaderBrand">Excellence</p></div>
    </div>
  </div>

  <script src="https://cdnjs.cloudflare.com/ajax/libs/gsap/3.12.5/gsap.min.js"></script>
  <script>
  (function () {
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return; // CSS handles static state

    const spans = s => s.split('').map(c => `<span>${c === ' ' ? ' ' : c}</span>`).join('');
    const brand = document.getElementById('loaderBrand');
    brand.innerHTML = spans(brand.innerText);

    const counterEl = document.getElementById('loaderCounter');
    let current = 0;
    (function step() {
      if (current >= 100) { counterEl.innerHTML = spans('100'); return reveal(); }
      current = Math.min(100, current + Math.floor(Math.random() * 10) + 1);
      counterEl.innerHTML = spans(current + '');
      setTimeout(step, Math.floor(Math.random() * 200) + 80);
    })();

    function reveal() {
      const tl = gsap.timeline({ delay: 0.3 });
      tl.to('#loaderCounter span', { y: '-400%', stagger: 0.06, ease: 'power3.inOut', duration: 0.7 })
        .to('#loaderBrand span', { top: 0, stagger: 0.06, ease: 'power3.inOut', duration: 0.7 }, '<0.1')
        .to('#loaderBrand span', { top: '-300px', stagger: 0.06, ease: 'power3.inOut', duration: 0.7 }, '+=0.8')
        .to('.axio-loader', { opacity: 0, pointerEvents: 'none', duration: 0.8, ease: 'power3.inOut' }, '-=0.3')
        .to('.hero img', { scale: 1, duration: 2, ease: 'power3.inOut' }, '-=0.8')
        .to('.hero-title h1 span', { top: 0, stagger: 0.05, duration: 1.3, ease: 'power3.inOut' }, '-=1.6')
        .to('nav', { top: 0, duration: 1, ease: 'power3.inOut' }, '-=1.2');
    }
  })();
  </script>
</body>
</html>
```

**Use when:** the homepage hero is image-heavy and the brand wants a premium first impression — barber, med spa, fine dining, luxury auto/real estate. Homepage only.

---

### 8.2 Orbital Word-Rings Preloader

The same "brand moment" intent as 8.1 but with a distinct visual signature: 8 concentric SVG rings, each carrying one niche keyword that breathes (letter-spacing expands/contracts) while the whole cluster slow-rotates with random direction changes and a center counter ticks 0→100. On exit, rings fade, the hero photo un-zooms, and headline words slide up from a mask. Pure SVG + GSAP — no canvas. Choose this *instead of* 8.1 when the brand is word-driven (the ring vocabulary becomes the pitch) rather than photo-driven.

```html
<!DOCTYPE html>
<html lang="en">
<head>
<meta charset="UTF-8" />
<meta name="viewport" content="width=device-width, initial-scale=1.0" />
<title>Local Business</title>
<style>
  *, *::before, *::after { margin:0; padding:0; box-sizing:border-box; }
  body { font-family:'Inter',sans-serif; background:#0f0f0f; overflow:hidden; }
  body.loaded { overflow:auto; }
  #loader { position:fixed; inset:0; z-index:100; display:flex; align-items:center; justify-content:center; background:#d1d9b8; will-change:opacity; }
  #loader svg { width:min(85vw,85vh); height:min(85vw,85vh); }
  #loader svg path { fill:none; }
  .orbit-text { fill:#0f0f0f; text-transform:uppercase; font-size:2.75rem; font-weight:600; font-family:'Inter',sans-serif; }
  #loader-counter { position:absolute; top:50%; left:50%; transform:translate(-50%,-50%); font-size:clamp(2rem,6vw,4rem); font-weight:700; color:#0f0f0f; }
  .hero { position:relative; width:100%; height:100svh; display:flex; align-items:center; justify-content:center; overflow:hidden; }
  .hero-bg { position:absolute; inset:0; transform:scale(1.2); will-change:transform; }
  .hero-bg img { width:100%; height:100%; object-fit:cover; }
  .hero-copy { position:relative; z-index:1; text-align:center; color:#fff; }
  .hero-copy p { font-size:clamp(1.5rem,4vw,3rem); font-weight:700; text-transform:uppercase; letter-spacing:.05em; overflow:hidden; }
</style>
</head>
<body>
<div id="loader">
  <svg id="orbit-svg" viewBox="-425 -425 1850 1850" xmlns="http://www.w3.org/2000/svg">
    <path id="op1" d="M500,-275 A775,775 0 0,1 500,1275 A775,775 0 0,1 500,-275 A775,775 0 0,1 500,1275 A775,775 0 0,1 500,-275 A775,775 0 0,1 500,1275 A775,775 0 0,1 499.99,-275"/>
    <path id="op2" d="M500,-200 A700,700 0 0,1 500,1200 A700,700 0 0,1 500,-200 A700,700 0 0,1 500,1200 A700,700 0 0,1 500,-200 A700,700 0 0,1 500,1200 A700,700 0 0,1 499.99,-200"/>
    <path id="op3" d="M500,-125 A625,625 0 0,1 500,1125 A625,625 0 0,1 500,-125 A625,625 0 0,1 500,1125 A625,625 0 0,1 500,-125 A625,625 0 0,1 500,1125 A625,625 0 0,1 499.99,-125"/>
    <path id="op4" d="M500,-50  A550,550 0 0,1 500,1050 A550,550 0 0,1 500,-50  A550,550 0 0,1 500,1050 A550,550 0 0,1 500,-50  A550,550 0 0,1 500,1050 A550,550 0 0,1 499.99,-50"/>
    <path id="op5" d="M500,25   A475,475 0 0,1 500,975  A475,475 0 0,1 500,25   A475,475 0 0,1 500,975  A475,475 0 0,1 500,25   A475,475 0 0,1 500,975  A475,475 0 0,1 499.99,25"/>
    <path id="op6" d="M500,100  A400,400 0 0,1 500,900  A400,400 0 0,1 500,100  A400,400 0 0,1 500,900  A400,400 0 0,1 500,100  A400,400 0 0,1 500,900  A400,400 0 0,1 499.99,100"/>
    <path id="op7" d="M500,175  A325,325 0 0,1 500,825  A325,325 0 0,1 500,175  A325,325 0 0,1 500,825  A325,325 0 0,1 500,175  A325,325 0 0,1 500,825  A325,325 0 0,1 499.99,175"/>
    <path id="op8" d="M500,250  A250,250 0 0,1 500,750  A250,250 0 0,1 500,250  A250,250 0 0,1 500,750  A250,250 0 0,1 500,250  A250,250 0 0,1 500,750  A250,250 0 0,1 499.99,250"/>
    <text class="orbit-text"><textPath href="#op1" startOffset="30%" textLength="300">Barber</textPath></text>
    <text class="orbit-text"><textPath href="#op2" startOffset="31%" textLength="280">Fades</textPath></text>
    <text class="orbit-text"><textPath href="#op3" startOffset="33%" textLength="240">Precision</textPath></text>
    <text class="orbit-text"><textPath href="#op4" startOffset="32%" textLength="260">Grooming</textPath></text>
    <text class="orbit-text"><textPath href="#op5" startOffset="30%" textLength="290">Style</textPath></text>
    <text class="orbit-text"><textPath href="#op6" startOffset="31%" textLength="200">Clean</textPath></text>
    <text class="orbit-text"><textPath href="#op7" startOffset="33%" textLength="210">Sharp</textPath></text>
    <text class="orbit-text"><textPath href="#op8" startOffset="32%" textLength="190">Fresh</textPath></text>
  </svg>
  <div id="loader-counter">0</div>
</div>

<section class="hero">
  <div class="hero-bg"><img src="hero.jpg" alt="" /></div>
  <div class="hero-copy"><p>Book Your Cut Today</p></div>
</section>

<script src="https://cdn.jsdelivr.net/npm/gsap@3.12.5/dist/gsap.min.js"></script>
<script src="https://cdn.jsdelivr.net/npm/gsap@3.12.5/dist/SplitText.min.js"></script>
<script>
(function () {
  if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
    document.getElementById('loader').remove();
    document.body.classList.add('loaded');
    return;
  }
  gsap.registerPlugin(SplitText);
  new SplitText('.hero-copy p', { type: 'words', mask: 'words', wordsClass: 'word' });
  gsap.set('.hero-copy p .word', { y: '100%' });

  const RADII = [775,700,625,550,475,400,325,250];
  const TARGET = [4000,3500,3250,3000,2500,2000,1500,1250];
  const tps = document.querySelectorAll('#orbit-svg textPath');
  const startLen = [...tps].map(t => parseFloat(t.getAttribute('textLength')));
  const startOff = [...tps].map(t => parseFloat(t.getAttribute('startOffset')));

  tps.forEach((tp, i) => {
    const r = RADII[i], pathLen = 2 * Math.PI * r * 3;
    const offAdj = ((TARGET[i] - startLen[i]) / 2 / pathLen) * 100;
    gsap.to(tp, {
      attr: { textLength: TARGET[i], startOffset: (startOff[i] - offAdj) + '%' },
      duration: 1 + (r / 775) * 0.25, delay: (tps.length - 1 - i) * 0.1,
      ease: 'power2.inOut', yoyo: true, repeat: -1,
    });
  });

  const svg = document.getElementById('orbit-svg');
  let rot = 0;
  (function spin() {
    rot += 25 * (Math.random() < 0.5 ? 1 : -1);
    gsap.to(svg, { rotation: rot, duration: 2, ease: 'power2.inOut', onComplete: spin });
  })();

  const texts = [...document.querySelectorAll('#orbit-svg .orbit-text')];
  const rev = texts.slice().reverse();
  gsap.set(texts, { opacity: 0 });
  gsap.to(rev, { opacity: 1, duration: 0.75, stagger: 0.125, ease: 'power1.out' });

  const counter = document.getElementById('loader-counter');
  const c = { v: 0 };
  gsap.to(c, { v: 100, duration: 4, delay: 1, ease: 'power1.out',
    onUpdate: () => counter.textContent = Math.floor(c.v),
    onComplete: () => gsap.to(counter, { opacity: 0, duration: 0.5, delay: 1 }),
  });

  gsap.to(rev, { opacity: 0, duration: 0.75, stagger: 0.1, delay: 6, ease: 'power1.out',
    onComplete: () => {
      gsap.to('#loader', { opacity: 0, duration: 1, onComplete: () => {
        document.getElementById('loader').remove();
        document.body.classList.add('loaded');
      }});
      gsap.to('.hero-bg', { scale: 1, duration: 2, delay: -0.5, ease: 'power2.inOut' });
      gsap.to('.hero-copy p .word', { y: 0, duration: 1.5, delay: -0.25, stagger: 0.1, ease: 'power2.out' });
    },
  });
}());
</script>
</body>
</html>
```

**Use when:** a service brand wants its vocabulary front-and-center on entry — barber, tattoo studio, salon, boutique gym. Swap the 8 ring words to the niche. Skip on emergency/utility sites where speed-to-CTA beats drama.

---

### 8.3 Particle Headline / Logo Assembler (Canvas 2D)

The business name or wordmark is rendered as thousands of tiny dots that scatter from the cursor with spring physics and snap back into formation — a living, magnetic logo. The repo's WebGL/GLSL version is overkill here; this is the lightweight 2D-canvas rewrite (zero dependencies) that still holds ~10k particles at 60fps. Physics only runs for a few seconds after the last pointer move, so idle CPU drops to near zero.

**Perf budget:** keep `step ≥ 5` (≈10k particles for a 4-letter word); `step 7–8` on mobile; never `step < 4` outside desktop-only. Cap DPR at 2. If you have a real logo PNG, draw it to the offscreen canvas instead of `fillText`.

```html
<!DOCTYPE html>
<html lang="en">
<head>
<meta charset="UTF-8">
<meta name="viewport" content="width=device-width, initial-scale=1.0">
<title>Particle Logo</title>
<style>
  *, *::before, *::after { box-sizing:border-box; margin:0; padding:0; }
  html, body { height:100%; background:#0f0f0f; }
  .hero { position:relative; display:flex; align-items:center; justify-content:center; height:100vh; overflow:hidden; }
  #particle-canvas { position:absolute; inset:0; width:100%; height:100%; }
  .hero__fallback { position:relative; z-index:1; font-family:'Inter',sans-serif; font-size:clamp(3rem,10vw,8rem); font-weight:800; color:#c8a97e; letter-spacing:-.02em; text-align:center; display:none; }
  @media (prefers-reduced-motion: reduce) {
    #particle-canvas { display:none; }
    .hero__fallback { display:block; }
  }
</style>
</head>
<body>
<section class="hero">
  <canvas id="particle-canvas"></canvas>
  <p class="hero__fallback" aria-label="Business Name">AXIO</p>
</section>
<script>
const CFG = {
  text:'AXIO', particleColor:'#c8a97e', bgColor:'#0f0f0f',
  step:5, pointRadius:1.5, repelRadius:120, forceStrength:0.0035,
  maxDisplace:90, returnForce:0.028, damping:0.82,
  dpr: Math.min(window.devicePixelRatio || 1, 2)
};

if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
  document.getElementById('particle-canvas').remove();
} else { initParticles(); }

function initParticles() {
  const canvas = document.getElementById('particle-canvas');
  const ctx = canvas.getContext('2d');
  let W, H, posArr = null, velArr = null, home = null;

  function rebuild() {
    W = canvas.width  = Math.round(canvas.offsetWidth  * CFG.dpr);
    H = canvas.height = Math.round(canvas.offsetHeight * CFG.dpr);
    const tmp = document.createElement('canvas');
    tmp.width = W; tmp.height = H;
    const t = tmp.getContext('2d');
    t.font = `800 ${Math.round(H * 0.32)}px Inter, sans-serif`;
    t.fillStyle = '#fff'; t.textAlign = 'center'; t.textBaseline = 'middle';
    t.fillText(CFG.text, W / 2, H / 2);
    const data = t.getImageData(0, 0, W, H).data;
    const stride = Math.max(2, Math.round(CFG.step * CFG.dpr));
    const pts = [];
    for (let y = 0; y < H; y += stride)
      for (let x = 0; x < W; x += stride)
        if (data[(y * W + x) * 4 + 3] > 128) pts.push(x, y);
    posArr = new Float32Array(pts);
    home   = new Float32Array(pts);
    velArr = new Float32Array(pts.length);
  }

  const mouse = { x:-9999, y:-9999, active:false };
  let activeFrames = 0;
  const sec = canvas.closest('section');
  sec.addEventListener('mousemove', e => {
    const r = canvas.getBoundingClientRect();
    mouse.x = (e.clientX - r.left) * CFG.dpr;
    mouse.y = (e.clientY - r.top) * CFG.dpr;
    mouse.active = true; activeFrames = 240;
  });
  sec.addEventListener('mouseleave', () => mouse.active = false);
  sec.addEventListener('touchmove', e => {
    e.preventDefault();
    const t = e.touches[0], r = canvas.getBoundingClientRect();
    mouse.x = (t.clientX - r.left) * CFG.dpr;
    mouse.y = (t.clientY - r.top) * CFG.dpr;
    mouse.active = true; activeFrames = 120;
  }, { passive:false });

  const r2 = (CFG.repelRadius * CFG.dpr) ** 2;
  const md = CFG.maxDisplace * CFG.dpr;
  const TAU = Math.PI * 2;

  (function tick() {
    requestAnimationFrame(tick);
    ctx.fillStyle = CFG.bgColor;
    ctx.fillRect(0, 0, W, H);
    if (!posArr) return;
    const n = posArr.length / 2;

    if (activeFrames > 0) {
      activeFrames--;
      for (let i = 0; i < n; i++) {
        const i2 = i * 2;
        const cx = posArr[i2], cy = posArr[i2 + 1];
        const hx = home[i2],  hy = home[i2 + 1];
        if (mouse.active || activeFrames > 0) {
          const dx = mouse.x - cx, dy = mouse.y - cy, d2 = dx*dx + dy*dy;
          if (d2 < r2 && d2 > 0.01) {
            const force = -r2 / d2, a = Math.atan2(dy, dx);
            velArr[i2]     += force * Math.cos(a) * CFG.forceStrength;
            velArr[i2 + 1] += force * Math.sin(a) * CFG.forceStrength;
          }
        }
        velArr[i2] *= CFG.damping; velArr[i2 + 1] *= CFG.damping;
        let tx = cx + velArr[i2]     + (hx - cx) * CFG.returnForce;
        let ty = cy + velArr[i2 + 1] + (hy - cy) * CFG.returnForce;
        const ox = tx - hx, oy = ty - hy, d = Math.sqrt(ox*ox + oy*oy);
        if (d > md) {
          const s = (md / d) + (1 - md / d) * Math.exp(-(d - md) * 0.02);
          tx = hx + ox * s; ty = hy + oy * s;
          velArr[i2] *= 0.7; velArr[i2 + 1] *= 0.7;
        }
        posArr[i2] = tx; posArr[i2 + 1] = ty;
      }
    }

    ctx.fillStyle = CFG.particleColor;
    const pr = CFG.pointRadius * CFG.dpr;
    ctx.beginPath();
    for (let i = 0; i < n; i++) {
      const x = posArr[i*2], y = posArr[i*2 + 1];
      ctx.moveTo(x + pr, y);
      ctx.arc(x, y, pr, 0, TAU);
    }
    ctx.fill();
  })();

  rebuild();
  window.addEventListener('resize', rebuild);
}
</script>
</body>
</html>
```

**Use when:** dark-themed hero for a brand-name-led business — med spa, barber, tattoo studio, high-end auto detailer, upscale restaurant. Use sparingly; it owns the whole hero.

---

### 8.4 Curved 3D Scroll Showcase (three.js, event-driven)

A fixed three.js canvas renders one tall plane bowed into a parabolic curve at a cinematic three-quarter angle; its texture is a single offscreen canvas repainted on each Lenis scroll tick so service/dish/before-after cards loop infinitely up the curved surface. Critically, **there is no idle render loop** — the GPU only draws on scroll events, so it costs nothing when still. This is the most "expensive-looking" effect here, hence the strict budget.

**Perf budget:** WebGL, DPR ≤ 2, plane 200×200 segments, ≤ 7 pre-decoded images. The 2048×8192 CanvasTexture repaint (~9 `drawImage`) is the per-tick cost: ~4–8 ms on low-end Android. Dark backgrounds only. If the device is mid-tier and the niche isn't visually-led, prefer 8.5 or 8.6 instead.

```html
<!DOCTYPE html>
<html lang="en">
<head>
<meta charset="UTF-8" />
<meta name="viewport" content="width=device-width, initial-scale=1.0" />
<title>3D Scroll Strip</title>
<style>
  *, *::before, *::after { margin:0; padding:0; box-sizing:border-box; }
  html, body { background:#0a0a0a; color:#fff; font-family:'Inter',system-ui,sans-serif; height:1000vh; }
  #strip-canvas { position:fixed; inset:0; width:100%; height:100%; display:block; }
  .vignette { position:fixed; inset:0; background:radial-gradient(ellipse at center,transparent 60%,rgba(0,0,0,.65) 100%); pointer-events:none; z-index:1; }
  .hero-headline { position:fixed; bottom:12vh; left:50%; transform:translateX(-50%); z-index:2; text-align:center; pointer-events:none; }
  .hero-headline h1 { font-size:clamp(2rem,6vw,5rem); font-weight:700; letter-spacing:-.02em; line-height:1.05; }
  .hero-headline p { margin-top:.6em; font-size:clamp(.85rem,1.5vw,1rem); opacity:.55; letter-spacing:.08em; text-transform:uppercase; }
  .rm-grid { display:none; }
  @media (prefers-reduced-motion: reduce) {
    html, body { height:auto; }
    #strip-canvas, .vignette { display:none; }
    .hero-headline { position:static; transform:none; padding:4rem 1.5rem 2rem; }
    .rm-grid { display:grid; grid-template-columns:repeat(auto-fill,minmax(260px,1fr)); gap:1rem; padding:1rem 1.5rem 4rem; }
    .rm-grid img { width:100%; aspect-ratio:4/3; object-fit:cover; border-radius:12px; }
  }
</style>
</head>
<body>
  <canvas id="strip-canvas"></canvas>
  <div class="vignette"></div>
  <div class="hero-headline"><h1>The Art of<br>Transformation</h1><p>Scroll to explore our work</p></div>
  <div class="rm-grid" aria-hidden="true">
    <img src="./assets/img1.jpg" alt=""><img src="./assets/img2.jpg" alt=""><img src="./assets/img3.jpg" alt="">
    <img src="./assets/img4.jpg" alt=""><img src="./assets/img5.jpg" alt=""><img src="./assets/img6.jpg" alt="">
  </div>

  <script src="https://cdnjs.cloudflare.com/ajax/libs/three.js/r128/three.min.js"></script>
  <script src="https://cdn.jsdelivr.net/gh/studio-freight/lenis@1.0.27/bundled/lenis.min.js"></script>
  <script>
  if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
    /* fallback grid is visible via CSS; nothing to init */
  } else {
    window.addEventListener('load', () => {
      const lenis = new Lenis();
      (function raf(t){ lenis.raf(t); requestAnimationFrame(raf); })(0);

      const IMAGE_SRCS = ['./assets/img1.jpg','./assets/img2.jpg','./assets/img3.jpg','./assets/img4.jpg','./assets/img5.jpg','./assets/img6.jpg'];
      const LABELS = ['Signature Cut','Beard Sculpt','Color Blend','Hot Towel Shave','Fade & Line','Full Service'];
      const CURVATURE = 35, CAM_DIST = 17.5, ROT_X = -20, ROT_Y = 20;

      const images = []; let loaded = 0;
      IMAGE_SRCS.forEach((src, i) => {
        const img = new Image();
        img.onload = img.onerror = () => { if (img.complete && img.naturalWidth) images[i] = img; if (++loaded === IMAGE_SRCS.length) boot(); };
        img.src = src;
      });

      function boot() {
        const N = IMAGE_SRCS.length;
        const scene = new THREE.Scene();
        const camera = new THREE.PerspectiveCamera(45, innerWidth / innerHeight, 0.1, 1000);
        const renderer = new THREE.WebGLRenderer({ canvas: document.getElementById('strip-canvas'), antialias: true, powerPreference: 'high-performance' });
        renderer.setSize(innerWidth, innerHeight);
        renderer.setPixelRatio(Math.min(devicePixelRatio, 2));
        renderer.setClearColor(0x0a0a0a);

        const PW = 20, PH = 75;
        const geo = new THREE.PlaneGeometry(PW, PH, 200, 200);
        const pos = geo.attributes.position.array;
        for (let i = 0; i < pos.length; i += 3) {
          const t = Math.abs(pos[i + 1] / (PH / 2));
          pos[i + 2] = t * t * CURVATURE;
        }
        geo.computeVertexNormals();

        const SLIDE_H = 15, GAP = 0.5, CYCLE_H = N * (SLIDE_H + GAP);
        const TC_W = 2048, TC_H = 8192;
        const tc = document.createElement('canvas');
        tc.width = TC_W; tc.height = TC_H;
        const ctx = tc.getContext('2d', { alpha: false });
        const tex = new THREE.CanvasTexture(tc);
        tex.wrapS = tex.wrapT = THREE.RepeatWrapping;
        tex.minFilter = tex.magFilter = THREE.LinearFilter;
        tex.anisotropy = Math.min(4, renderer.capabilities.getMaxAnisotropy());

        const mat = new THREE.MeshBasicMaterial({ map: tex, side: THREE.DoubleSide });
        const mesh = new THREE.Mesh(geo, mat);
        mesh.rotation.x = THREE.MathUtils.degToRad(ROT_X);
        mesh.rotation.y = THREE.MathUtils.degToRad(ROT_Y);
        scene.add(mesh);

        const camRad = THREE.MathUtils.degToRad(ROT_Y);
        camera.position.set(CAM_DIST * Math.sin(camRad), 5, CAM_DIST * Math.cos(camRad));
        camera.lookAt(0, -2, 0);
        camera.rotation.z = THREE.MathUtils.degToRad(-5);

        function redraw(offset) {
          ctx.fillStyle = '#0a0a0a';
          ctx.fillRect(0, 0, TC_W, TC_H);
          const EXTRA = 2;
          for (let i = -EXTRA; i < N + EXTRA; i++) {
            const slideY3d = -i * (SLIDE_H + GAP) + offset * CYCLE_H;
            let py = ((slideY3d / CYCLE_H) * TC_H) % TC_H;
            if (py < 0) py += TC_H;
            const idx = ((-i % N) + N) % N;
            const img = images[idx];
            const rx = TC_W * 0.05, rw = TC_W * 0.90, rh = (SLIDE_H / CYCLE_H) * TC_H;
            if (img) {
              const ia = img.width / img.height, ra = rw / rh;
              let dw, dh, dx, dy;
              if (ia > ra) { dh = rh; dw = dh * ia; dx = rx + (rw - dw) / 2; dy = py; }
              else { dw = rw; dh = dw / ia; dx = rx; dy = py + (rh - dh) / 2; }
              ctx.save(); ctx.beginPath(); ctx.roundRect(rx, py, rw, rh, 14); ctx.clip();
              ctx.drawImage(img, dx, dy, dw, dh); ctx.restore();
              ctx.fillStyle = 'rgba(255,255,255,0.88)';
              ctx.font = `600 ${TC_W * 0.05}px Inter, system-ui, sans-serif`;
              ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
              ctx.fillText(LABELS[idx] ?? '', TC_W / 2, py + rh / 2);
            }
          }
          tex.needsUpdate = true;
        }

        lenis.on('scroll', ({ progress }) => { redraw(-progress); renderer.render(scene, camera); });
        redraw(0); renderer.render(scene, camera);

        let rt;
        window.addEventListener('resize', () => {
          clearTimeout(rt);
          rt = setTimeout(() => {
            camera.aspect = innerWidth / innerHeight;
            camera.updateProjectionMatrix();
            renderer.setSize(innerWidth, innerHeight);
            renderer.render(scene, camera);
          }, 250);
        });
      }
    });
  }
  </script>
</body>
</html>
```

**Use when:** a visually-led, dark-themed brand has a real portfolio to show off — med spa before/afters, auto detailing, restaurant dishes, luxury salon. Full-bleed hero or "Our Work" only. Use sparingly.

---

### 8.5 Scroll-Driven CSS 3D Gallery Cube

The lightweight 3D alternative to 8.4: a CSS `preserve-3d` prism whose `rotateX`/`rotateY` is scrubbed by ScrollTrigger so each face snaps a different project/service image to the camera, with an info card fading in at each stop. No WebGL, no canvas — GPU-composited CSS transforms, ~40 KB of GSAP. Images lazy-load only within ±2 stops. The classic pitfall: never put `filter: blur()` inside the `preserve-3d` context — it forces rasterization and kills the 60fps.

```html
<!DOCTYPE html>
<html lang="en">
<head>
<meta charset="UTF-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>Gallery Cube</title>
<script src="https://cdn.jsdelivr.net/npm/gsap@3.12.5/dist/gsap.min.js"></script>
<script src="https://cdn.jsdelivr.net/npm/gsap@3.12.5/dist/ScrollTrigger.min.js"></script>
<style>
  *, *::before, *::after { box-sizing:border-box; margin:0; padding:0; }
  body { background:#0a0a0a; font-family:system-ui,sans-serif; color:#fff; }
  .spacer { height:100vh; display:flex; align-items:center; justify-content:center; font-size:clamp(2rem,6vw,5rem); font-weight:900; color:rgba(255,255,255,.12); letter-spacing:-.04em; }
  #cube-sticky { position:sticky; top:0; height:100vh; overflow:hidden; display:flex; align-items:center; justify-content:center; perspective:1100px; }
  #cube-scene { position:relative; transform-style:preserve-3d; transform:rotateX(90deg) rotateY(0deg); will-change:transform; flex-shrink:0; }
  .cube-face { position:absolute; inset:0; overflow:hidden; backface-visibility:hidden; -webkit-backface-visibility:hidden;
    background: repeating-linear-gradient(0deg,rgba(255,255,255,.025) 0,rgba(255,255,255,.025) 1px,transparent 1px,transparent 48px),
               repeating-linear-gradient(90deg,rgba(255,255,255,.025) 0,rgba(255,255,255,.025) 1px,transparent 1px,transparent 48px), #0e0c0b; }
  .cube-face img { width:100%; height:100%; object-fit:cover; display:block; }
  .cube-face-overlay { position:absolute; inset:0; background:rgba(0,0,0,.28); }
  #cube-card { position:absolute; top:50%; left:clamp(3rem,6vw,6rem); transform:translateY(-50%); width:min(18rem,26%); z-index:10; pointer-events:none; opacity:0; transition:opacity .35s ease; }
  #cube-card.visible { opacity:1; }
  .card-inner { padding:1.5rem; background:rgba(12,12,12,.92); border:1px solid rgba(255,255,255,.07); border-left:none; }
  .card-accent { width:2rem; height:1px; background:rgba(255,255,255,.5); margin-bottom:1rem; }
  .card-cat { font-size:.48rem; letter-spacing:.28em; text-transform:uppercase; color:rgba(255,255,255,.28); margin-bottom:.6rem; }
  .card-name { font-weight:900; font-size:clamp(1.4rem,2.4vw,2rem); letter-spacing:-.04em; line-height:.9; color:rgba(255,255,255,.92); margin-bottom:.75rem; }
  .card-body { font-size:.72rem; line-height:1.65; color:rgba(255,255,255,.32); }
  #cube-fallback { display:none; grid-template-columns:repeat(auto-fill,minmax(240px,1fr)); gap:1rem; padding:2rem; }
  .fallback-item img { width:100%; aspect-ratio:16/9; object-fit:cover; display:block; }
  .fallback-item p { font-size:.8rem; padding:.5rem 0; color:rgba(255,255,255,.5); }
  @media (prefers-reduced-motion: reduce) {
    #cube-section { height:auto !important; }
    #cube-sticky { position:static; height:auto; perspective:none; }
    #cube-scene { display:none; }
    #cube-fallback { display:grid !important; }
  }
</style>
</head>
<body>
<div class="spacer">Your Business Name</div>
<section id="cube-section">
  <div id="cube-sticky">
    <div id="cube-scene"></div>
    <div id="cube-card"><div class="card-inner">
      <div class="card-accent"></div>
      <p class="card-cat" id="card-cat"></p>
      <h3 class="card-name" id="card-name"></h3>
      <p class="card-body" id="card-body"></p>
    </div></div>
    <div id="cube-fallback"></div>
  </div>
</section>
<div class="spacer">Contact Us</div>

<script>
gsap.registerPlugin(ScrollTrigger);
const PROJECTS = [
  { name:'Med Spa Refresh', cat:'Med Spa · 2025', body:'Rebrand + booking-optimised landing page. Inquiries up 3× in 60 days.', image:'https://images.unsplash.com/photo-1519494026892-80bbd2d6fd0d?w=800&q=70' },
  { name:'Auto Detail Pro', cat:'Auto Detailing · 2025', body:'Mobile-first site with instant quote calculator. Sub-1s LCP on 4G.', image:'https://images.unsplash.com/photo-1550355291-bbee04a92027?w=800&q=70' },
  { name:'The Cut Shop', cat:'Barbershop · 2025', body:'Booking integration, gallery wall, Google Maps embed.', image:'https://images.unsplash.com/photo-1503951914875-452162b0f3f1?w=800&q=70' },
  { name:'Prestige Dental', cat:'Dental · 2026', body:'HIPAA-safe contact forms, service showcase, before/after slider.', image:'https://images.unsplash.com/photo-1606811841689-23dfddce3e95?w=800&q=70' },
];
const SCENE_COUNT = PROJECTS.length + 1; // scene 0 = intro
const ASPECT = 9 / 16;

const STOPS = [
  { rx:90, ry:0 }, { rx:0, ry:0 }, { rx:0, ry:-90 },
  { rx:0, ry:-180 }, { rx:0, ry:-270 }, { rx:-90, ry:-360 },
].slice(0, SCENE_COUNT);
const faceAtStop = i => i < 6 ? i : 1 + ((i - 2) % 4);

const section = document.getElementById('cube-section');
const scene = document.getElementById('cube-scene');
const card = document.getElementById('cube-card');
const fallback = document.getElementById('cube-fallback');

const CW = 'min(72vw, 680px)';
scene.style.setProperty('--cw', CW);
scene.style.setProperty('--ch', `calc(${CW} * ${ASPECT})`);
scene.style.width = 'var(--cw)';
scene.style.height = 'var(--ch)';

const FACE_T = [
  'rotateX(-90deg) translateZ(calc(var(--ch)/2))',
  'translateZ(calc(var(--cw)/2))',
  'rotateY(90deg) translateZ(calc(var(--cw)/2))',
  'rotateY(180deg) translateZ(calc(var(--cw)/2))',
  'rotateY(-90deg) translateZ(calc(var(--cw)/2))',
  'rotateX(90deg) translateZ(calc(var(--ch)/2))',
];
const faceEls = [];
for (let fi = 0; fi < 6; fi++) {
  const isCap = fi === 0 || fi === 5;
  const f = document.createElement('div');
  f.className = 'cube-face';
  f.style.transform = FACE_T[fi];
  if (isCap) { f.style.width = 'var(--cw)'; f.style.height = 'var(--cw)'; f.style.top = 'calc(50% - var(--cw)/2)'; }
  scene.appendChild(f); faceEls.push(f);
}

const SWAP = 2;
function setFaceImages(stop) {
  faceEls.forEach(f => f.innerHTML = '');
  for (let o = -SWAP; o <= SWAP; o++) {
    const si = stop + o;
    if (si < 1 || si >= SCENE_COUNT) continue;
    const fi = faceAtStop(si), pi = si - 1;
    if (pi < 0 || pi >= PROJECTS.length) continue;
    faceEls[fi].innerHTML = `<img src="${PROJECTS[pi].image}" alt="${PROJECTS[pi].name}" loading="lazy"><div class="cube-face-overlay"></div>`;
  }
}
setFaceImages(0);

const easeIO = t => t < 0.5 ? 2*t*t : -1 + (4 - 2*t)*t;
function cubeTransform(p) {
  const t = p * (SCENE_COUNT - 1);
  const i = Math.min(Math.floor(t), SCENE_COUNT - 2);
  const f = easeIO(t - i), a = STOPS[i], b = STOPS[i + 1];
  return { rx: a.rx + (b.rx - a.rx) * f, ry: a.ry + (b.ry - a.ry) * f };
}

section.style.height = SCENE_COUNT * 100 + 'vh';
let active = -1;
ScrollTrigger.create({
  trigger: section, start: 'top top', end: 'bottom bottom', scrub: true,
  onUpdate(self) {
    const p = self.progress, { rx, ry } = cubeTransform(p);
    scene.style.transform = `rotateX(${rx}deg) rotateY(${ry}deg)`;
    const s = Math.min(SCENE_COUNT - 1, Math.floor(p * SCENE_COUNT));
    if (s === active) return;
    active = s; setFaceImages(s);
    if (s === 0) { card.classList.remove('visible'); }
    else {
      const proj = PROJECTS[s - 1];
      document.getElementById('card-cat').textContent = proj.cat;
      document.getElementById('card-name').textContent = proj.name;
      document.getElementById('card-body').textContent = proj.body;
      card.classList.add('visible');
    }
  },
});

PROJECTS.forEach(p => {
  const item = document.createElement('div');
  item.className = 'fallback-item';
  item.innerHTML = `<img src="${p.image}" alt="${p.name}" loading="lazy"><p>${p.name} — ${p.cat}</p>`;
  fallback.appendChild(item);
});
</script>
</body>
</html>
```

**Use when:** a dedicated "Our Work / Services" section with 3–6 strong images and no WebGL budget — barber gallery, med spa before/after, contractor job photos, dental results. Never in the hero or above the fold.

---

### 8.6 Infinite Parallax Showcase (custom-scroll gallery)

A fullscreen, infinitely looping vertical gallery: each slide fills the viewport, its background drifts at 20% parallax, lerp-smoothed custom scroll gives a floaty feel, and it snaps to the nearest slide after a beat of idle. Only 5 DOM nodes exist at once (virtual pooling), all motion is `transform`-only — it runs at 60fps on mid-range phones with zero libraries. The premium, library-free way to present 4–6 distinct offerings.

```html
<!DOCTYPE html>
<html lang="en">
<head>
<meta charset="UTF-8">
<meta name="viewport" content="width=device-width, initial-scale=1.0">
<title>Services Gallery</title>
<style>
  *, *::before, *::after { margin:0; padding:0; box-sizing:border-box; }
  body { font-family:system-ui,sans-serif; background:#111; color:#fff; overscroll-behavior:none; }
  .gallery-wrap { position:fixed; inset:0; overflow:hidden; }
  .slide { position:absolute; inset:0; will-change:transform; overflow:hidden; }
  .slide-img { position:absolute; inset:-25% 0; will-change:transform; background-size:cover; background-position:center; }
  .slide-label { position:absolute; bottom:2.5rem; left:2.5rem; z-index:2; }
  .slide-label h2 { font-size:clamp(1.5rem,4vw,3rem); font-weight:700; letter-spacing:-.03em; line-height:1.1; }
  .slide-label p { font-size:.85rem; text-transform:uppercase; letter-spacing:.1em; opacity:.6; margin-top:.4rem; }
  .nav-dots { position:fixed; right:1.5rem; top:50%; transform:translateY(-50%); display:flex; flex-direction:column; gap:.6rem; z-index:20; }
  .nav-dot { width:6px; height:6px; border-radius:50%; background:rgba(255,255,255,.35); transition:background .3s,transform .3s; cursor:pointer; border:none; padding:0; }
  .nav-dot.active { background:#fff; transform:scale(1.5); }
  @media (prefers-reduced-motion: reduce) {
    .gallery-wrap { position:static; overflow-y:auto; }
    .slide { position:relative; height:100svh; }
    .slide-img { inset:0; }
  }
</style>
</head>
<body>
<div class="gallery-wrap" id="galleryWrap"></div>
<nav class="nav-dots" id="navDots"></nav>
<script>
const SLIDES = [
  { title:"Precision Cuts", sub:"Men's Styling", bg:"https://images.unsplash.com/photo-1503951914875-452162b0f3f1?w=1200&q=80" },
  { title:"Beard Craft", sub:"Hot Towel Shave", bg:"https://images.unsplash.com/photo-1621605815971-fbc98d665033?w=1200&q=80" },
  { title:"Color & Tone", sub:"Hair Treatment", bg:"https://images.unsplash.com/photo-1560066984-138dadb4c035?w=1200&q=80" },
  { title:"Fade Masters", sub:"Skin Fade", bg:"https://images.unsplash.com/photo-1519345182560-3f2917c472ef?w=1200&q=80" },
  { title:"Book Your Visit", sub:"Walk-ins Welcome", bg:"https://images.unsplash.com/photo-1534353436294-0dbd4bdac845?w=1200&q=80" },
];
const SCROLL_SPEED = 0.8, LERP = 0.06, MAX_VEL = 120, SNAP_DURATION = 480, BUFFER = 2;
let H = innerHeight, targetY = 0, currentY = 0, isDrag = false;
let dragAnchor = { y:0, scrollY:0 }, snap = { active:false }, lastScroll = Date.now();
const pool = new Map(), imgLerps = new Map();
const wrap = document.getElementById('galleryWrap'), dotWrap = document.getElementById('navDots');

SLIDES.forEach((_, i) => {
  const d = document.createElement('button');
  d.className = 'nav-dot'; d.setAttribute('aria-label', `Go to slide ${i + 1}`);
  d.addEventListener('click', () => { snap = { active:false }; targetY = -i * H; triggerSnap(); });
  dotWrap.appendChild(d);
});
function updateDots() {
  const a = ((-Math.round(currentY / H)) % SLIDES.length + SLIDES.length) % SLIDES.length;
  dotWrap.querySelectorAll('.nav-dot').forEach((d, i) => d.classList.toggle('active', i === a));
}
const dataAt = i => SLIDES[((i % SLIDES.length) + SLIDES.length) % SLIDES.length];
function ensureSlide(i) {
  if (pool.has(i)) return;
  const data = dataAt(i), el = document.createElement('div');
  el.className = 'slide';
  const img = document.createElement('div');
  img.className = 'slide-img'; img.style.backgroundImage = `url(${data.bg})`;
  const label = document.createElement('div');
  label.className = 'slide-label'; label.innerHTML = `<h2>${data.title}</h2><p>${data.sub}</p>`;
  el.append(img, label); wrap.appendChild(el);
  pool.set(i, { el, imgEl: img });
}
function syncPool() {
  const c = -Math.round(targetY / H);
  for (let i = c - BUFFER; i <= c + BUFFER; i++) ensureSlide(i);
  pool.forEach((item, i) => { if (i < c - BUFFER || i > c + BUFFER) { item.el.remove(); pool.delete(i); } });
}
function updatePositions() {
  pool.forEach((item, i) => {
    item.el.style.transform = `translateY(${i * H + currentY}px)`;
    const raw = (-currentY - i * H) * 0.2;
    const prev = imgLerps.get(i) ?? raw, next = prev + (raw - prev) * 0.1;
    imgLerps.set(i, next);
    item.imgEl.style.transform = `translateY(${next}px)`;
  });
  imgLerps.forEach((_, i) => { if (!pool.has(i)) imgLerps.delete(i); });
}
function triggerSnap() {
  const to = -Math.round(-targetY / H) * H;
  if (Math.abs(targetY - to) < 1) return;
  snap = { active:true, t0:Date.now(), from:targetY, to };
}
function stepSnap() {
  const p = Math.min((Date.now() - snap.t0) / SNAP_DURATION, 1);
  targetY = snap.from + (snap.to - snap.from) * (1 - Math.pow(1 - p, 3));
  if (p >= 1) snap.active = false;
}
function loop() {
  if (!snap.active && !isDrag && Date.now() - lastScroll > 120) triggerSnap();
  if (snap.active) stepSnap();
  if (!isDrag) currentY += (targetY - currentY) * LERP;
  syncPool(); updatePositions(); updateDots();
  requestAnimationFrame(loop);
}
addEventListener('wheel', e => {
  e.preventDefault(); snap.active = false; lastScroll = Date.now();
  targetY -= Math.max(Math.min(e.deltaY * SCROLL_SPEED, MAX_VEL), -MAX_VEL);
}, { passive:false });
addEventListener('touchstart', e => {
  isDrag = true; snap.active = false;
  dragAnchor = { y:e.touches[0].clientY, scrollY:targetY }; lastScroll = Date.now();
}, { passive:true });
addEventListener('touchmove', e => {
  if (!isDrag) return;
  targetY = dragAnchor.scrollY + (e.touches[0].clientY - dragAnchor.y) * 1.5;
  lastScroll = Date.now();
}, { passive:true });
addEventListener('touchend', () => isDrag = false);
addEventListener('resize', () => H = innerHeight);

if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
  wrap.style.cssText = 'position:static;overflow-y:auto;';
  SLIDES.forEach(d => {
    const el = document.createElement('div');
    el.className = 'slide'; el.style.cssText = 'position:relative;height:100svh;';
    el.innerHTML = `<div class="slide-img" style="background-image:url(${d.bg});inset:0;position:absolute;"></div><div class="slide-label"><h2>${d.title}</h2><p>${d.sub}</p></div>`;
    wrap.appendChild(el);
  });
} else { ensureSlide(0); loop(); }
</script>
</body>
</html>
```

**Use when:** a full-page "Services" or "Menu" experience with 4–6 distinct offerings and no WebGL budget — barber services, med spa treatment menu, restaurant seasonal cards, auto detailing tiers.

---

### 8.7 Pinned Stacking-Panels Reveal (rotate-in deal stack)

Each full-viewport panel enters tilted 25° (pivoting on its bottom-left corner) and scrubs flat as it reaches center, then **pins** so the next panel rotates in on top — a stacked-card "dealing" choreography. Strong color contrast between panels sells it. Pure CSS `transform` + GSAP ScrollTrigger pinning; reduced-motion keeps the stacking but drops the rotation. This is the most *content-friendly* signature effect — real headlines and CTAs live on every panel.

```html
<!DOCTYPE html>
<html lang="en">
<head>
<meta charset="UTF-8">
<meta name="viewport" content="width=device-width, initial-scale=1.0">
<title>Stacking Panels</title>
<script src="https://cdnjs.cloudflare.com/ajax/libs/gsap/3.12.5/gsap.min.js"></script>
<script src="https://cdnjs.cloudflare.com/ajax/libs/gsap/3.12.5/ScrollTrigger.min.js"></script>
<style>
  *, *::before, *::after { margin:0; padding:0; box-sizing:border-box; }
  body { font-family:system-ui,sans-serif; }
  #rotation-reveal { overflow-x:hidden; }
  .rr-panel { min-height:100vh; overflow:hidden; }
  .rr-container { min-height:100vh; padding:clamp(1.5rem,4vw,3rem); display:flex; align-items:center; gap:2rem; transform:rotate(25deg); transform-origin:bottom left; will-change:transform; }
  .rr-text { flex:1; display:flex; flex-direction:column; justify-content:center; gap:1rem; }
  .rr-text--center { align-items:center; text-align:center; }
  .rr-media { flex:1; display:flex; align-items:center; justify-content:center; }
  .rr-media img { width:100%; max-width:420px; aspect-ratio:4/5; object-fit:cover; display:block; }
  .rr-heading { font-size:clamp(2.5rem,8vw,7rem); line-height:1; text-transform:uppercase; font-weight:700; }
  .rr-body { font-size:clamp(1rem,1.5vw,1.25rem); max-width:520px; line-height:1.55; }
  .rr-cta { display:inline-block; margin-top:1rem; padding:.75rem 2rem; background:#111; color:#fff; text-decoration:none; font-weight:600; border-radius:2px; }
  @media (max-width:768px) { .rr-container { flex-direction:column; } .rr-media img { max-width:100%; } }
  @media (prefers-reduced-motion: reduce) { .rr-container { transform:none !important; will-change:auto; } }
</style>
</head>
<body>
<main id="rotation-reveal">
  <section class="rr-panel"><div class="rr-container" style="background:#d8d3c4;color:#111;">
    <div class="rr-text"><h2 class="rr-heading">Your Business</h2><p class="rr-body">A bold first impression that sets the tone for everything below.</p></div>
  </div></section>
  <section class="rr-panel"><div class="rr-container" style="background:#1d1d1d;color:#fff;">
    <div class="rr-media"><img src="img-1.jpg" alt="" loading="lazy"></div>
    <div class="rr-text"><h2 class="rr-heading">Our Work</h2><p class="rr-body">Precision, care, and results you can see.</p></div>
  </div></section>
  <section class="rr-panel"><div class="rr-container" style="background:#8f7cff;color:#111;">
    <div class="rr-text"><h2 class="rr-heading">Why Us</h2><p class="rr-body">Years of experience, thousands of satisfied clients.</p></div>
    <div class="rr-media"><img src="img-2.jpg" alt="" loading="lazy"></div>
  </div></section>
  <section class="rr-panel rr-last"><div class="rr-container" style="background:#f0c808;color:#111;">
    <div class="rr-text rr-text--center"><h2 class="rr-heading">Book Today</h2><p class="rr-body">Ready when you are. No waiting, no hassle.</p><a href="tel:+15550001234" class="rr-cta">Call Now</a></div>
  </div></section>
</main>
<script>
(function () {
  gsap.registerPlugin(ScrollTrigger);
  const motionOK = !window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  const panels = document.querySelectorAll('.rr-panel');
  panels.forEach((panel, i) => {
    const container = panel.querySelector('.rr-container');
    const isLast = i === panels.length - 1;
    if (motionOK) {
      gsap.to(container, { rotate: 0, ease: 'none',
        scrollTrigger: { trigger: panel, start: 'top bottom', end: 'top center', scrub: true } });
    }
    if (!isLast) {
      ScrollTrigger.create({ trigger: panel, start: 'bottom bottom', end: 'bottom top', pin: true, pinSpacing: false });
    }
  });
})();
</script>
</body>
</html>
```

**Use when:** a 3–5 panel narrative needs more drama than a fade but must keep real copy/CTAs — barber (gallery → pricing → booking), med spa treatments, restaurant menu sections, auto shop process steps. Works best with high color contrast between panels.

---

### 8.8 Variable-Font Scroll Morph (weight-morphing word band)

A full-width band of oversized words where each CHARACTER's variable-font weight scrubs from thin (100) to black (900) as the band passes through the viewport, with alternate rows drifting horizontally in opposite directions like a slow marquee. Pure typography, no images, the letterforms themselves are the motion. Technique: `SplitType` splits to chars, GSAP ScrollTrigger `scrub` tweens each char's numeric `font-weight` (a variable font interpolates it smoothly), staggered per character. REQUIRES a variable Google Font loaded with its full weight range (e.g. add `family=Inter:wght@100..900` to your fonts `<link>`).

**Note:** This *upgrades* §4's static split-text reveal for ONE statement band, use it for a tagline / cuisine words / service words band, never the hero headline (the hero keeps its clean reveal). Tasteful, lightweight, no extra library beyond what §2 already loads.

```html
<section class="vf-band" aria-label="What we do">
  <div class="vf-row"><div class="vf-track">
    <span class="vf-word"><h2>Fresh</h2></span><span class="vf-word"><h2>Fire</h2></span><span class="vf-word"><h2>Family</h2></span>
    <span class="vf-word"><h2>Fresh</h2></span><span class="vf-word"><h2>Fire</h2></span><span class="vf-word"><h2>Family</h2></span>
  </div></div>
</section>
```
```css
.vf-band{ overflow:hidden; padding:clamp(4rem,9vw,8rem) 0; background:#0a0a0b; }
.vf-row{ overflow:hidden; }
.vf-track{ display:flex; white-space:nowrap; will-change:transform; }
.vf-word h2{ font-family:'Inter',sans-serif; font-weight:700; font-size:clamp(4rem,13vw,11rem); line-height:1; letter-spacing:-.03em; text-transform:uppercase; padding:0 .32em; color:#f5f0e8; }
.vf-word .char{ display:inline-block; will-change:font-weight; }   /* JS animates weight; default 700 keeps it readable with no JS */
```
```javascript
// Desktop only; mobile + reduced-motion keep the static 700 weight (fully readable).
gsap.matchMedia().add('(min-width:769px) and (prefers-reduced-motion: no-preference)', () => {
  new SplitType('.vf-word h2', { types: 'chars' });
  document.querySelectorAll('.vf-row').forEach((row, i) => {
    gsap.fromTo(row.querySelector('.vf-track'),
      { xPercent: i % 2 ? 0 : -8 },
      { xPercent: i % 2 ? -8 : 0, ease: 'none',
        scrollTrigger: { trigger: row, start: 'top bottom', end: 'bottom top', scrub: true } });
    gsap.fromTo(row.querySelectorAll('.char'),
      { fontWeight: 100 },
      { fontWeight: 900, ease: 'none',
        stagger: { each: 0.04, from: i % 2 ? 'start' : 'end' },
        scrollTrigger: { trigger: row, start: '45% bottom', end: 'top top', scrub: true } });
  });
});
```

**Use when:** restaurant (cuisine words), barber/salon (service words), agency/portfolio, or any brand that wants an editorial type moment. Pairs with a content-led page; skip on emergency-intent niches.

---

### Per-niche signature pick

- **Barber / tattoo / salon →** Orbital Word-Rings Preloader (8.2) — niche vocabulary becomes the brand moment; or Particle Headline (8.3) for a dark, masculine wordmark hero.
- **Med spa / aesthetics →** Editorial Preloader → Hero Reveal (8.1) for a calm photo de-zoom, or the CSS 3D Gallery Cube (8.5) for before/after results (lighter than WebGL, clinically clean).
- **Auto detailing / dealership →** Curved 3D Scroll Showcase (8.4, dark + visually-led) or Infinite Parallax Showcase (8.6) for service tiers — motion = quality.
- **Restaurant / café →** Infinite Parallax Showcase (8.6) for an endless dish reel, or 8.4 if the food photography is hero-grade and the device budget allows.
- **Dentist / clinic →** Pinned Stacking-Panels (8.7) — clean, content-first, every panel keeps a real headline + CTA; stays trustworthy, never gimmicky.
- **Plumber / HVAC / contractor →** Pinned Stacking-Panels (8.7) for process steps + job photos, or the CSS 3D Gallery Cube (8.5) for a before/after job gallery. Skip all preloaders — speed-to-CTA wins on emergency intent.

---

### Upgrades to existing sections

- **§4 page-load intro → upgraded by 8.1/8.2.** The basic intro reveal is fine for fast hero images; when the hero photo is >300 KB, swap in the counter/word preloader so the perceived-performance buffer is masking *real* decode time, not faking a wait.
- **§4 parallax → upgraded by 8.6's lerp-smoothed custom scroll.** Where §4 uses ScrollTrigger `y` parallax on a normally-scrolling page, 8.6's virtual-pool + lerp engine gives a floatier, snap-to-slide gallery feel for a dedicated fullscreen showcase — use it only for a standalone "Services/Menu" page, not the whole site.
- **§4 split-text reveal → upgraded by the clip-mask character technique in 8.1.** The `clip-path` + per-character `top` offset reveal needs no SplitText plugin and is the better choice for the single hero headline when you want to avoid loading SplitText at all (saves ~8 KB).

---

## 9. 3D / WEBGL HERO BACKGROUNDS (React Bits)

Live, shader-driven hero backgrounds — flowing aurora, molten chrome, iridescent oil-slick, starfields, volumetric light rays. They are the single most "a studio made this" thing you can put on a page. Use exactly ONE, as the hero's background layer. A WebGL hero background **counts as the page's signature moment** (§8) — do not also stack a §8 effect on top of it.

### The stack (single-file, CDN — no build)

The strong ones are built on **OGL**, a tiny (~30KB) WebGL lib that loads from a CDN. The React Bits component is just a thin wrapper around an OGL renderer + a fullscreen fragment shader. To use one in a single-file site: READ its source at `references/react-bits-backgrounds/<Name>/<Name>.tsx`, then lift its `VERT`, `FRAG`, and `uniforms` into this vanilla mount.

```html
<section class="hero">
  <div class="hero__bg" id="heroBg"></div>   <!-- canvas mounts here, z-0 -->
  <div class="hero__scrim"></div>             <!-- legibility gradient, z-1 -->
  <div class="hero__content"> ...headline, sub, CTA... </div>  <!-- z-2 -->
</section>
```
```css
.hero{position:relative;overflow:hidden;min-height:100svh}
.hero__bg{position:absolute;inset:0;z-index:0;background:radial-gradient(60% 60% at 50% 40%, #1a1430, var(--bg))} /* fallback color */
.hero__bg canvas{width:100%!important;height:100%!important;display:block;pointer-events:none}
.hero__scrim{position:absolute;inset:0;z-index:1;pointer-events:none;background:linear-gradient(180deg,rgba(0,0,0,.25),rgba(0,0,0,.55) 72%,var(--bg))}
.hero__content{position:relative;z-index:2}
```
```html
<script type="module">
  import { Renderer, Program, Mesh, Triangle, Color } from "https://esm.sh/ogl@1.0.11";

  const ctn = document.getElementById("heroBg");
  const reduce = matchMedia("(prefers-reduced-motion: reduce)").matches;
  const renderer = new Renderer({ alpha: true, antialias: true, dpr: Math.min(window.devicePixelRatio, 1.75) });
  const gl = renderer.gl;
  gl.clearColor(0, 0, 0, 0);
  ctn.appendChild(gl.canvas);

  // ↓ paste VERT and FRAG verbatim from references/react-bits-backgrounds/<Name>/<Name>.tsx ↓
  const VERT = `...`;
  const FRAG = `...`;

  const geometry = new Triangle(gl);
  const program = new Program(gl, {
    vertex: VERT,
    fragment: FRAG,
    uniforms: {
      uTime: { value: 0 },
      uResolution: { value: [1, 1] },
      // + the component's own uniforms — RECOLOR to the brand (§5):
      // uColorStops: { value: ["#hex1","#hex2","#hex3"].map(h => { const c = new Color(h); return [c.r, c.g, c.b]; }) },
    },
  });
  const mesh = new Mesh(gl, { geometry, program });

  function resize(){ const w = ctn.offsetWidth, h = ctn.offsetHeight; renderer.setSize(w, h); program.uniforms.uResolution.value = [w, h]; }
  addEventListener("resize", resize); resize();

  let raf = 0;
  const loop = (t) => { raf = requestAnimationFrame(loop); program.uniforms.uTime.value = t * 0.001; renderer.render({ scene: mesh }); };
  if (reduce) renderer.render({ scene: mesh });           // one static frame, no animation
  else raf = requestAnimationFrame(loop);
  document.addEventListener("visibilitychange", () => {   // pause when tab hidden (perf)
    if (document.hidden) cancelAnimationFrame(raf);
    else if (!reduce) raf = requestAnimationFrame(loop);
  });
</script>
```
Read the component for the exact uniform names (some use `uColor`, some `uColorStops`, some a `uMouse` you wire from `mousemove`). Match the shader version: if `FRAG` starts with `#version 300 es` it needs WebGL2 (OGL gives it by default). NEVER ship React Bits' default purple/green — recolor to the niche palette.

### THE GALLERY (read `references/react-bits-backgrounds/<Name>/`)

OGL (single-file ready) unless marked `(three)` = three.js, heavier. Pick by vibe, recolor to brand.

- **Aurora / SoftAurora** — flowing northern-lights gradient. Calm, premium. → med spa, wellness, SaaS, fintech.
- **Iridescence** — oil-slick rainbow sheen. → beauty, auto detailing (paint), fashion, jewelry.
- **LiquidChrome** — molten liquid metal. → luxury, auto, jewelry, high-end.
- **Silk** *(three)* — soft flowing silk. → spa, beauty, calm luxury.
- **Threads** — drifting line threads. → tech, dev tools, agency, minimal.
- **Orb** — a glowing reactive orb. → AI/tech brand marks, product, voice apps.
- **Galaxy / Particles** — starfield / floating particles. → events, nightlife, tech.
- **Plasma / PlasmaWave / Lightning** — energetic plasma & bolts. → gyms, nightlife, gaming, energy.
- **LightRays / SideRays / LightPillar / Lightfall** — volumetric god-rays. → cinematic premium, restaurants, fashion.
- **Prism / PrismaticBurst** — refracted prism light. → creative studios, events, music.
- **DarkVeil / Ferrofluid** — dark moody fluid. → tattoo, dark luxury, fragrance.
- **Beams / RippleGrid / GridDistortion / GridMotion** — structured grids/beams. → architecture, B2B, real estate.
- **Hyperspeed** *(three)* — driving light-tunnel. → auto, racing, performance brands.
- **FaultyTerminal / LetterGlitch** — cyber glitch/terminal. → tech, security, gaming, web3.
- **Balatro / Grainient / GradientBlinds / DotGrid / DotField / Waves** *(last few canvas2d)* — quiet gradient/dot textures, ultra-light. → any brand wanting a subtle living background.

### RULES

1. **ONE per page, hero only.** It is the signature moment — never two, never behind every section. Below the hero, return to imagery + the §4 motion system.
2. **Legibility first.** Always a scrim/gradient between canvas and text. If the shader is busy, darken the scrim until the headline is crisp.
3. **Recolor to the brand.** Pull the shader's color uniforms to the §5 niche palette. Default React Bits colors = fail.
4. **Performance.** Cap `dpr` ~1.75, pause on tab-hidden, `pointer-events:none` on the canvas. Prefer OGL (cheap); reserve `(three)` ones (Hyperspeed, Silk, Ballpit, LiquidEther) for when the wow earns the weight.
5. **Reduced-motion + fallback.** One static frame under `prefers-reduced-motion`, and a CSS gradient on `.hero__bg` so a WebGL failure still looks intentional, never blank.


---

## 10. REACT BITS — TEXT & MICRO-ANIMATIONS (accents)

**These are a DEFAULT ingredient of every AXIO site, not optional — every build uses at least one or two.** Drop-in animated accents: shiny / gradient / decrypt / scramble / rotating headlines, scroll-reveal text, magnetic buttons, click sparks, animated borders, cursor effects. Use them as ACCENTS — **one or two per page**, on the elements that deserve attention (the hero headline, a key CTA, a section title). Never sprinkle them everywhere; an over-animated page reads as amateur, not premium.

### How to use (single-file, no React)

Each lives at `references/react-bits-text/<Name>/` or `references/react-bits-animations/<Name>/`. They are React components, but the MOTION is portable — READ the component, then port it:

- **CSS-only** (ShinyText, GradientText, StarBorder, ElectricBorder, GlareHover, Noise, GradualBlur): copy the `.css` + class structure straight into your inline `<style>` + markup. Zero JS.
- **GSAP** (SplitText, ScrollFloat, ScrollReveal, ScrollVelocity, TextPressure, ClickSpark, Magnet, MagnetLines): lift the GSAP timeline / ScrollTrigger setup into vanilla (GSAP is already loaded). Drop the React refs, select with `querySelector`.
- **Framer-Motion** (RotatingText, BlurText, DecryptedText, ScrambledText, AnimatedContent, FadeContent): recreate the motion in GSAP — read the component's variants + timing and reproduce with a tween/timeline. The visual is what matters, not the library.
- **Canvas / WebGL** (MetaBalls, Ribbons, ImageTrail, PixelTrail, LaserFlow, ShapeBlur, MetallicPaint): lift the canvas/OGL logic, mount on a positioned container like §9. Heavier — treat as the page signature (one only).

Always wrap in the §4.11 reduced-motion guard.

### THE ACCENTS WORTH USING

Headline / type:
- **ShinyText** — sweeping sheen across text (CSS). → CTAs, premium labels, "new" badges.
- **GradientText** — animated gradient fill (CSS). → logo, one hero accent word.
- **DecryptedText / ScrambledText / Shuffle** — letters scramble then resolve. → tech, security, dramatic reveals.
- **RotatingText / TextType** — cycling words ("We build ___") / typewriter. → hero value props.
- **TextPressure** — variable-font weight reacts to the cursor. → bold expressive heroes.
- **ScrollFloat / ScrollReveal / ScrollVelocity** — word-by-word scroll reveal / velocity-skew marquee. → section intros, manifestos.
- **TrueFocus / BlurText / FuzzyText** — focus-pull / blur-in reveal. → cinematic headline entrances.

Micro-interaction / component:
- **Magnet / MagnetLines** — elements pull toward the cursor. → CTAs, logo, hero.
- **ClickSpark** — spark burst on click. → buttons, playful brands.
- **StarBorder / ElectricBorder / GlareHover** — animated borders / glare on hover. → cards, CTAs, pricing.
- **PixelTransition / StickerPeel** — pixelated image reveal / peel hover. → gallery, product cards.
- **LogoLoop** — infinite logo marquee. → trust / clients strip.
- **ImageTrail / Crosshair / TargetCursor / BlobCursor** — cursor-follow effects. → creative/agency hero (ONE only, desktop only).
- **GradualBlur / Noise** — edge blur / film grain. → depth and texture.

### RULES

1. **One or two accents per page**, on what matters. More = noise.
2. **CSS/GSAP first.** Reach for a canvas/WebGL accent only when the wow earns the weight — and then it IS the page's signature (§8/§9): don't also run a 3D background.
3. **Cursor effects: desktop only**, never on touch, never trap the pointer.
4. **Recolor + retime to the brand.** Reduced-motion safe, always. An accent that fights the copy or the CTA has failed.
