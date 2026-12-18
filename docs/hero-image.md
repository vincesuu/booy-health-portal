# Resident announcements hero asset

- Project file: `public/booy-health-center-hero.png`
- Route: `/resident/announcements`
- Dimensions: 1122 × 1402 pixels (PNG)
- Method: built-in `image_gen.imagegen` tool; no API key or external image host.
- Purpose: a representative architectural illustration for the cinematic hero.
  This is not a verified photograph or exact reproduction of the actual clinic.
- The image is loaded only on the announcements route. Gradients, sunlight flare,
  particles, text, and all motion are separate CSS/React elements.

Generation prompt:

```text
Use case: photorealistic-natural. Asset type: website background image, portrait composition about 4:5, no UI, no text overlay. Create a cinematic photorealistic architectural illustration inspired by a welcoming barangay community health center in Bohol, Philippines, in warm tropical daylight. A modest single-storey cream and pale-blue community clinic building with a shaded entrance veranda and simple blue metal roofing, surrounded by tall coconut palm trees, tropical green foliage, a tidy sunlit concrete path and garden. Building facade is around middle of image, palms frame top and sides. A very small building sign may read 'BARANGAY BOOY HEALTH CENTER'; no other lettering. Warm sunlight streams from upper right, light atmospheric haze, realistic tropical textures, inviting natural documentary photography aesthetic, tasteful blue and warm green color palette, no people in foreground, no medical procedures. Medium-wide architectural scene with generous area above and in front of building for text to be overlaid later in code. This is a representative illustration, not a claim to reproduce the actual building. No logos, no watermarks, no drawn interface elements. High quality landscape and building detail across image so CSS can gently pan and zoom it.
```
