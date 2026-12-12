---
name: beach-please-brand
description: Design and write anything in the Beach, Please! festival identity (black, #00FF00 neon green, the upside-down green triangle, brush-script logo with navy shadow, heavy condensed uppercase type). Use when making LED-wall graphics, phone screens, social posts, announcements, safety or weather messages, timetables or any UI "in the Beach, Please! style", for Beach, Please!, BP, or the hip-hop festival at Nibiru Costinești.
---

# Beach, Please! identity

Beach, Please! calls itself "the world's largest hip-hop festival": 7–11 July 2027 at Nibiru, Costinești, Romania, with 150,000+ people. The look is a night-time rave: a black field, acid-green light, one huge white brush logo, and loud condensed capitals. Everything below comes from beach-please.ro (its CSS and imagery) and the official 2027 poster, read on 12 Dec 2026.

## Colour

| Token | Hex | Use |
|---|---|---|
| `bp-black` | `#050505` (site bg), `#000000` | The field. LED screens: true black (pixels off). |
| `bp-surface` | `#0C0D0C` / `#161816` / `#232523` | Cards and panels, stepping up in that order |
| `bp-green` | `#00FF00` | THE accent: the triangle, primary buttons, times, highlights. Glow: `0 10px 24px -12px #00ff008c` |
| `bp-green-logo` | `#73F84D` | The softer green inside the logo's triangle. Use only when matching the logo. |
| `bp-navy` | `#0B1530` (logo shadow `#202839`, `#00020B`) | The shadow behind the white brush letters; drop shadows on big type |
| `bp-white` | `#FFFFFF`; labels `#FFFFFFA8`, quiet `#FFFFFF7A` | Type |
| `bp-gold` | `#FFC94D` | Second accent: weather, advisories, "best option" |
| `bp-magenta` | `#E24CF8` (`#DF0BF6` in charts) | Rare third accent. Never next to green on a safety message. |
| `bp-red` | `#FF453A` (alarm digits `#FF6A60`) | Danger, countdowns, stop |

Rules: black is 70%+ of any frame. Green is light, not paint: use it for one shape or one word, plus a glow coming up from the bottom edge (`radial-gradient(ellipse at 50% 125%, #00ff0033, transparent 60%)`). Never put white text on green; text on green is black.

## Type

| Role | Brand face | Free stand-in (OFL, in `assets/fonts/`) | Setting |
|---|---|---|---|
| Display | **gravity** (custom, licensed: never embed or redistribute) | **Anton** (fallback `Impact, "Arial Narrow"`) | UPPERCASE, weight 400, line-height 0.84–0.92, letter-spacing 0, `text-wrap: balance` |
| Text / UI | **Montserrat** 400–800 (the real one, Google Fonts) | same | Labels and buttons 700–800 at 12–14 px; body 500–600 |
| Logo | Hand-painted brush lettering | Never retype it. Use `public/brand/bp-logo.svg`. | |

Site scale for reference: page titles 64 px / 0.84, h2 48 / 0.88, h3 32 / 0.9, card titles 28 / 0.92, prices 56 / 0.86. Headlines are tight and big. Two or three lines at most.

Numbers and times sit in the display face, in green (`#00FF00`), or in gold for weather. Countdowns use tabular figures.

## Logo

- File: `public/brand/bp-logo.svg`, the white brush "BEACH. PLEASE!" with navy shadow over a green upside-down triangle (384 × 289).
- Always on black or a dark photo. Minimum clear space is the height of the "!" dot on every side.
- Don't recolour it, outline it, stretch it, or rebuild it in a font. On thin LED bands where it would be under 40 px tall, use the green ▼ alone.

## Graphic devices

1. **The upside-down triangle ▼**: the festival's mark. Use it big and cropped behind a headline, small as a bullet before kickers (`▼ NEW TIME`), or as a corner wedge. Pointing down, always.
2. **Green underglow**: light rising from the bottom edge, like the stage.
3. **Navy drop shadow on big type**: offset down and right by about 6% of the cap height, colour `#0B1530`, echoing the logo.
4. **Pills**: buttons are fully rounded (999 px), 34 / 40 / 52 px tall, Montserrat 700–800. Primary is green with black text. Glass: `#14161499` with a 20 px blur and a 1 px `#FFFFFF24` edge.
5. Corners: 10 px radius (`--radius: .625rem`) on cards.
6. Photography: night, aerial, crowds, green-tinted. No daylight beach clichés.

## Voice

- English first: the audience is international (UK, IE, FR, IT, US). Romanian second. Houston also sends BG, HU and DE.
- Hype in marketing ("The world's largest", "Best view", "Fast Lane"), short and capitalised.
- **Safety and service messages drop the hype completely.** Say what is happening, what to do, and where to go, in that order. Use plain verbs, no slang, no exclamation marks, no emoji, and nothing that sounds like a joke ("Beach, please" puns are banned during an incident).
- Times are 24-hour (`23:05`). Distances are in minutes walking. Name the real place: the gate number or stage name.

## Announcement system (LED walls, phones, app)

Every announcement has: **kicker** (category, 1–3 words) · **headline** (≤ 5 words, the fact) · **body** (one sentence, the instruction) · **action** (pill: where to go or what to do) · optional **time/number** in the accent colour.

| Level | Accent | Background | Logo | Use |
|---|---|---|---|---|
| info | `#00FF00` | black + green underglow, big ▼ | full logo | now/next, set started, all clear, exit plan |
| advisory | `#FFC94D` | black + gold underglow | full logo | delays, set moves, traffic, parking, heat |
| warning | `#FFC94D` on `#1A1405` band | black, gold top bar | small logo | rain/storm coming, front full, wind, medics lane |
| critical | white on `#FF453A` | **solid red field**, no glow, no triangle | none, or tiny "BEACH, PLEASE!" text in a corner | evacuate, lightning stop, show stopped for safety |

Critical messages break the brand on purpose: legibility first. White on red, the biggest headline the screen allows, one instruction, an arrow or gate number. No logo competing with it.

## Formats

| Screen | Size | Layout |
|---|---|---|
| Main LED wall | 1920×1080 (16:9), also 3840×2160 | wide: text left two-thirds, logo/▼ right |
| Side towers / totems | 1080×1920 | portrait: logo top, icon, headline, body, action at the bottom |
| Ribbon / ticker | 3840×540, 1920×200 | band: one line, ▼ + headline + time, no body |
| Circle / ring screen | 1:1 | square: centred stack, keep 15% inset safe area |
| Phone push / app card | 1080×1920 story, 1080×1350 post | portrait |

Make the text at least 1/12 of the screen height on walls that people read from 50 m or more. Keep everything inside a 5% safe margin, and 15% on round screens.

## In Houston

`/graphics` holds the pre-drafted announcement library. `GET /api/graphic?t=<template>&brand=bp&lang=en&w=1920&h=1080&...` renders any of them as a PNG at any size, in this identity. The renderer is in `lib/graphics/`. Add new templates in `lib/graphics/templates.ts` and follow the level table above.

## Checklist

- [ ] Black field, one green (or gold or red) accent, nothing else competing
- [ ] Headline in condensed caps, 2–3 lines max, balanced
- [ ] ▼ used once, pointing down
- [ ] Logo untouched, or left out for critical messages
- [ ] One instruction, a real place, 24-hour time
- [ ] Readable at the smallest target screen (check the ribbon size)
- [ ] No real third-party artist names in demo material (hackathon rule 9.1)
