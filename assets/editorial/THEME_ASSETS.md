# Neutral theme photography

Historical record: the grayscale prompts and usage notes below describe an earlier night/shared photo set. Current theme photography restores the original warm ivory, linen, muted olive, soft window shadows and generous negative space, with two new night/shared variants matched to `quiet-morning.jpg`. Photos retain their original low saturation natural color in every theme, with no runtime grayscale or brightness filter. See [QUIET_SOURCES.md](QUIET_SOURCES.md) and [QUIET_PROMPTS.json](QUIET_PROMPTS.json) for the active assets and exact prompts; `src/constants/editorial.ts` owns their runtime mapping.

Generated 2026-10-29 using the built-in imagegen tool. Original outputs remain in Codex generated_images; project copies are progressively encoded JPEGs at 1536 × 1024. Only format compression was applied, without semantic image edits. Photographs are decorative; all scripture and interface copy remains real text outside them.

## night-reading

Saved asset: `assets/editorial/night-reading.jpg`.

Prompt:

Use case: photorealistic-natural. Asset type: landscape editorial photograph for a minimalist daily Bible reading PWA in dark mode; also used as a small scripture-card cover. Create a refined black-and-white photographic still life, an open book on a charcoal wooden desk beside a quiet window at night, a small unlit matte ceramic cup off to the side, a soft pool of practical reading light just outside the frame falling over the page edges. No person, no visible lettering or legible text on pages. Landscape 3:2 composition, book sits in the lower middle, window and soft shadow above, meaningful quiet negative space, image must remain readable in a short wide mobile crop. Monochrome silver gelatin photo aesthetic, subtle natural texture, charcoal blacks, soft gray highlights, delicate detail, calm and welcoming rather than bleak. No sepia, no blue, no gold, no cross decoration, no graphic design, no border, no text or logos. Real editorial photography, no illustration.

## shared-reading

Saved asset: `assets/editorial/shared-reading.jpg`.

Prompt:

Use case: photorealistic-natural. Asset type: landscape editorial photograph for a BibleDaily small reading group invitation screen. A quiet shared table with two open books and two simple matte ceramic cups, a pair of adult hands lightly resting near one page at the edge of frame, a second person's forearm near the far book, cropped without faces, suggesting companionship and unhurried reading. Contemporary ordinary home, tactile linen and light wood, soft diffused window light. Premium restrained black-and-white editorial photograph, true neutral grayscale, delicate paper detail, gentle midtones and shadow. Landscape 3:2 composition, main objects centered and clearly legible when cropped into a 2:1 mobile header. No readable lettering, no ornamental religious symbols, no illustration, no neon, no colors, no text, no logos, no decorative borders.

Usage: night-reading appears on the dark home / onboarding and in the rotating scripture cover library; shared-reading appears on group invitation / setup, the third onboarding slide, and scripture covers. PWA styling desaturates the shared editorial library consistently. The five compressed JPEGs are included in service-worker pre-cache for offline theme changes.

