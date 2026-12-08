# Restored original quiet photography

2026-10-29. The user reselected the original warm book/linen/olive/window photograph. The active library returns to warm ivory paper, tactile linen, muted olive, soft window shadows and generous negative space, while keeping low saturation. This restores photographic direction only; the current warm theme, logo, typography, layout and reading/listening/reminder features remain intact.

## Three restored originals

These existing built-in imagegen JPEGs are reused unchanged, with their original embedded prompts. They were not regenerated or color-graded for this restoration.

| Role | Active original | Origin and material |
| --- | --- | --- |
| morning | [quiet-morning.jpg](<C:/Users/user/Desktop/vibe coding/bibledaily/assets/editorial/quiet-morning.jpg>) | Original open book, ivory linen, slender olive branch and soft window shadows; the user's selected style reference. |
| water | [still-water.jpg](<C:/Users/user/Desktop/vibe coding/bibledaily/assets/editorial/still-water.jpg>) | Original sparse, mist-softened lake with warm off-white and stone gray tones. |
| olive | [olive-study.jpg](<C:/Users/user/Desktop/vibe coding/bibledaily/assets/editorial/olive-study.jpg>) | Original muted olive twig on textured ivory paper and linen. |

## Two reference-matched variants

Generated with the built-in imagegen tool using `quiet-morning.jpg` as a style reference. These are new photographs rather than edits to the original, extending its quiet materials, light and spacious composition.

| Role | Active variant | Origin and material |
| --- | --- | --- |
| night | [quiet-night.jpg](<C:/Users/user/Desktop/vibe coding/bibledaily/assets/editorial/quiet-night.jpg>) | New evening book-and-linen scene, gentle off-camera reading light, muted gray-blue window and soft midtones. |
| shared | [quiet-shared.jpg](<C:/Users/user/Desktop/vibe coding/bibledaily/assets/editorial/quiet-shared.jpg>) | New pair of open books on ivory linen with a restrained olive twig and softly sunlit negative space. |

[QUIET_PROMPTS.json — exact prompts, origins and generated master paths](<C:/Users/user/Desktop/vibe coding/bibledaily/assets/editorial/QUIET_PROMPTS.json>) records all five assets. Each JPEG embeds its exact prompt. The original three prompts are also preserved in [SOURCES.md](<C:/Users/user/Desktop/vibe coding/bibledaily/assets/editorial/SOURCES.md>).

## Runtime use

`src/constants/editorial.ts` owns the five-role map. Warm-white home uses morning, black-white home uses water, and dark home uses night. Onboarding, shared reading and scripture cards use the same library. Every theme preserves each image's native low saturation color; `EditorialImage` adds only a theme fallback background, without grayscale, brightness or saturation filters. Photographs remain decorative, with scripture and interface text outside them.

The superseded domestic-apartment/lake/olive-in-glass pass is documented in [COLOR_SOURCES.md](<C:/Users/user/Desktop/vibe coding/bibledaily/assets/editorial/COLOR_SOURCES.md>); its exact prompts and generated PNG master paths remain in [COLOR_PROMPTS.json](<C:/Users/user/Desktop/vibe coding/bibledaily/assets/editorial/COLOR_PROMPTS.json>).
