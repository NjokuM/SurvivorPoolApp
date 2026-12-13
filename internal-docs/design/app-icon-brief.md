# App icon brief

2026-12-13. Michael chose the "ball in a pool of crimson" concept (Survivor Pool, literally). Sketches: https://claude.ai/artifact/NBAJcnPbPmANL95Q8DuUcU (F1 and F2). He likes F2 as a concept but not its purple background, and also likes F1. Both are being generated with an image tool so he can choose.

Rules for the final icon (from the design audit, S4):
- One clear subject that reads at 29pt. No text, letters, logos, stars, lens flare or people.
- Full bleed square, 1024 x 1024, no border, frame or rounded corners (iOS and Android apply their own mask).
- Crimson is the in-app lives colour (`lives` #D7144E). Keep the liquid glossy and stylised, not gory, so the age rating isn't pushed up.

Suggested tools: ChatGPT image generation first (best prompt adherence and plain-English edits), Midjourney for F2's lighting, Recraft for an illustrated/vector take. Check commercial-use terms before shipping.

## F1: centre spot, from above

> A square app icon, 1024×1024, full bleed with no border, no frame and no rounded corners. Top-down view of a football pitch at the centre spot: freshly mown grass in alternating light and dark green stripes, with crisp white chalk lines for the halfway line and centre circle. In the exact centre, a classic white football with black pentagon panels sits in a small, glossy pool of deep crimson liquid, like blood but clean and stylised, not gory. Soft ripples ring the ball, and there are a few small droplets nearby. The ball casts a soft shadow into the pool. Bright, even stadium lighting with a subtle vignette at the edges. Polished, premium, slightly 3D, in the style of a modern iOS app icon. Simple bold composition that reads clearly at small sizes. No text, no letters, no logos, no stars, no lens flare, no people.

## F2: pitch level, floodlit (no purple)

> A square app icon, 1024×1024, full bleed with no border, no frame and no rounded corners. Low camera angle, right down at grass level on a football pitch at night. A classic white football with black pentagon panels sits in the centre of the frame in a shallow, glossy pool of deep crimson liquid, like blood but clean and stylised, not gory. The ball's reflection shows in the pool, with gentle ripples around it. Behind it, the pitch fades into a dark night sky lit by bright white stadium floodlights, with soft light beams and a gentle haze. The background is near-black with a hint of deep navy, not purple. Realistic textured green grass in the foreground, with a white chalk line crossing behind the ball. Dramatic, cinematic matchday lighting with the ball and the pool as the clear focal point. Polished, premium style of a modern iOS app icon. Simple composition that still reads at small sizes. No text, no letters, no logos, no stars, no lens flare, no players.

## Once one is chosen

Produce from the chosen image: `assets/icon.png` (1024, no transparency), the Android adaptive icon (foreground inside the 66dp safe zone, plus a background colour) and the splash image. Check at 29, 40 and 60pt on light and dark wallpapers, then put it in a phone build.

## Round 1 result (2026-12-13)

ChatGPT produced both. Michael: "really good but they seem TOO realistic to be an app icon". F2 is the favourite: "i think f2 would be a great icon". Next step is to restyle F2 as a stylised 3D icon rather than a photo, by uploading it back to ChatGPT with this prompt:

> Turn this image into a stylised 3D app icon in the style of a modern iOS app icon, like a polished Pixar-style or Apple-style render. Keep the same composition: a football sitting in a glossy pool of crimson liquid on a pitch at night, with two floodlights behind. Simplify everything:
> - The ball: a clean, smooth white football with crisp black panels. No dirt, scuffs or water droplets.
> - The grass: a smooth, softly shaded green surface with only a hint of blade texture at the front edge.
> - The pool: smooth and glossy, with simple soft ripples and a clean reflection, deep crimson, stylised rather than realistic.
> - The background: a smooth dark navy-to-black gradient with two simple glowing floodlights and soft light beams.
>
> Make the ball bigger, about 55–60% of the width, centred slightly above the middle, so it reads clearly at small sizes. Soft studio lighting, smooth gradients, slightly rounded and chunky forms, rich but limited colours: white, black, green and crimson on dark navy. Square, 1024×1024, full bleed, no border, no rounded corners, no text, no logos.

Follow-up nudges: "simpler, fewer details", "make the ball bigger", "less shiny", "more like a 3D render than a photo". Export the original file, not a screenshot (screenshots include the tool's Edit/share buttons).

## Decision (2026-12-13)

Michael approved the restyled F2 render. It ships as `assets/icon.png` (source kept at `assets/brand/app-icon-source.png`), with the Android adaptive icon (art inset to 700px on 1024, background `#010c22`) and a navy splash. He also chose to use the artwork as the login mark. A second render, `assets/brand/matchday-artwork.png`, is kept for later use and not assigned yet. Full spec: `design-system.md` 4.6.

Still to do: check commercial-use terms of the image tool, and the 29/40/60pt wallpaper check in a phone build.
