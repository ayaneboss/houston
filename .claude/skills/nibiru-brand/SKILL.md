---
name: nibiru-brand
description: Design and write anything in the NIBIRU identity (the Costinești entertainment destination: pink #FF93D9, gold #FFD268, round "planet" mark with the NIBIRU wordmark, Space Grotesk and big rounded 24 px cards, glowing night photography). Use when making LED-wall graphics, phone screens, social posts, venue signs, announcements, safety or weather messages, maps or any UI "in the NIBIRU style", for NIBIRU, Nibiru Arena, the Promenade, The Beer Garden or other NIBIRU venues.
---

# NIBIRU identity

NIBIRU is "the biggest entertainment destination in Europe" (*Cea mai mare destinație de distracție din Europa*) in Costinești, Romania. It runs 6 locations over a whole summer: Nibiru Arena ("the largest open-air club in the world"), The Beer Garden, The Fool (stand-up comedy), Nibiru Promenade (30+ restaurants and the Center Stage), and more. It hosts Beach, Please! and a calendar of festivals. The look is friendly, glowing and a bit playful: neon pink and warm gold, clean geometric type, generous round corners. Everything below comes from nibiru.net (its CSS, the locations page and imagery), read on 12 Dec 2026.

## Colour

| Token | Hex | Use |
|---|---|---|
| `nb-pink` | `#FF93D9` (the most-used colour), `#FFA0D1` / `#FE9FD0` | THE accent: borders, highlights, pills, key words |
| `nb-pink-glow` | `#FFA0D180`–`#FFA0D1A6` | Soft glow around cards and type on dark |
| `nb-pink-deep` | `#ED4B9B` → `#DB2475` → `#BD145C` | Gradients and depth (chart ramp `#F8A7D3 #F872B7 #ED4B9B #DB2475 #BD145C`) |
| `nb-blush` | `#FFF2FB` | Light backgrounds (app and web, light mode) |
| `nb-gold` | `#FFD268` (UI `#DDBB63`, `#D9B24D`) | Second accent: prices, "from €", advisories, the warm glow of the sphere |
| `nb-orange` | `#ED9400` | Hot highlights, sparingly |
| `nb-purple` | `#C1A5FC` / `#BA99FF` | Third accent, for night and comedy |
| `nb-blue` | `#BCE7FF` | Cool info, weather |
| `nb-ink` | `#303030` (text on light), `#111` / `#0A0A0A` (dark cards), `#000` | Type and dark mode |
| `nb-success` / `nb-danger` | `#74CA3B` / `#FF6A6A` | Status only |

The web is mostly light mode: white or `#FFF2FB`, `#303030` text, pink accents. **LED walls and night screens use dark mode**: black, with a pink glow from the top and a purple or gold one from a lower corner, and white type with pink accents.

## Type

| Role | Brand face | Free stand-in (OFL, in `assets/fonts/`) | Setting |
|---|---|---|---|
| Headlines | **Helvetica Now Display** (licensed: never embed or redistribute) | **Space Grotesk 700** | Tight tracking (-0.03em), sentence case or caps for short words, line-height 0.95–1.0 |
| Text / UI | **Space Grotesk** 300–700 (the real one, Google Fonts) | same | Body 500, labels 700 |
| Fun accents | Lobster (script), Comic Relief | Use sparingly: one word on kids, comedy or party promos. **Never on safety messages.** | |
| Logo | Custom geometric wordmark + planet swirl | Never retype it. Use `public/brand/nibiru-logo.svg`. | |

## Logo

- File: `public/brand/nibiru-logo.svg`, a white planet mark (a sphere cut by swirling bands) plus a rounded geometric "NIBIRU" wordmark (126 × 24). It's white: put it on dark or photo backgrounds. On light backgrounds, set its fill to `#303030`.
- The planet mark can stand alone as an icon on small or round screens.
- Clear space is the height of the "N". Don't recolour it pink, outline it, or stretch it.
- The physical icon is the lit **sphere sculpture** at the entrance, a woven pink and gold globe with "NIBIRU" in warm neon. Circles and spheres are the brand's shape.

## Graphic devices

1. **Big rounded cards**: radius 24 px (`--radius: 24px`), 1 px pink border `#FF93D9` or a soft pink glow.
2. **Circles and orbits**: round badges, ring outlines and arcs, after the planet, the sphere and the ring stage.
3. **Glow, not hard shadows**: pink and gold blurred light, as on the sphere and stage photos.
4. **Pills**: fully rounded, Space Grotesk 700. Primary is pink with black text; gold for prices.
5. Photography: warm night shots (the sphere, the ring stage, crowds in red and gold light, sunsets over the Promenade).

## Voice

- Romanian and English side by side. Warm, welcoming, a bit playful: "6 unique locations, a whole summer of experiences. Choose yours." "No pretensions."
- Marketing can be fun. **Safety and service messages are calm and plain**: what is happening, what to do, where to go. No exclamation marks, no emoji, no script fonts.
- 24-hour times, prices as "From 18.5 €", names of places in full (Nibiru Arena, Berăria Nibiru, Center Stage, Promenade).

## Announcement system (LED walls, phones, app)

Every announcement has: **kicker** (category) · **headline** (≤ 5 words) · **body** (one sentence) · **action** pill (where or what) · optional time/number in the accent colour.

| Level | Accent | Background | Logo | Use |
|---|---|---|---|---|
| info | `#FF93D9` | black, pink glow from the top, purple from the bottom left | full logo | now/next, all clear, exit plan |
| advisory | `#FFD268` | black, gold glow | full logo | delays, moves, traffic, parking, heat |
| warning | `#FFD268` card with a `#FFD268` 2 px border | black | small logo | storm coming, front full, wind, medics lane |
| critical | white on `#E5322D` / `#FF6A6A` | **solid red field**, no glow | planet mark only, small | evacuate, lightning stop, show stopped |

Critical messages break the brand on purpose: legibility first, one instruction, the gate or direction huge.

## Formats

Same targets as every Houston screen: 1920×1080 / 3840×2160 walls (wide), 1080×1920 totems and phone stories (portrait), 3840×540 and 1920×200 ribbons (band: one line), round and square screens (centred, with a 15% safe inset), and 1080×1350 posts. Text should be at least 1/12 of the screen height on far walls, with a 5% safe margin.

## In Houston

`/graphics` holds the pre-drafted announcement library. `GET /api/graphic?t=<template>&brand=nibiru&lang=ro&w=1080&h=1920&...` renders any of them as a PNG at any size in this identity. The renderer is in `lib/graphics/`.

## Checklist

- [ ] Dark field on screens, light on web and app; pink is the one accent (gold for advisories)
- [ ] Round shapes: 24 px cards, pills, circles
- [ ] Headline in Space Grotesk 700, tight, 2–3 lines max
- [ ] Logo untouched (white on dark, `#303030` on light), or the planet mark alone when small
- [ ] Safety copy calm and plain, one instruction, a real place, 24-hour time
- [ ] Checked at the smallest target screen
- [ ] No real third-party artist names in demo material (hackathon rule 9.1)
