# Halm

Premium donut brand site. Static HTML, CSS and ES modules, no build step, served by GitHub Pages at `/donut/`.
"Halm" (an old word for a stalk of grain) is a working brand name: it appears in `index.html` and `img/mark.svg`.

## How the realism works

The food is modelled in Blender (`source/donut.py`, `source/wheat.py`) and path-traced ahead of time.
The browser shows those renders, so a phone gets the same light, glaze and shadow as a desktop.
The hero donut is a 48-frame turntable that answers to drag, arrow keys and scroll (`js/turntable.js`).
Frames load coarse to fine after the page, stay compressed in memory, and only 8 (phone) or 12 (desktop) are decoded at a time.

## Replacing assets

| Slot | Files | Notes |
| --- | --- | --- |
| Hero still | `img/hero.webp`, `hero-s.webp` | 1800x1395 and 900 wide, transparent, shadow included |
| Hero turntable | `img/turn/00..47.webp`, `img/turn-s/` | 1000 and 760 wide, same camera as the still; frame 00 is the front |
| Flavors | `img/<flavour>.webp`, `<flavour>-s.webp` | 1100 and 640 wide, same camera |
| Origin | `img/wheat.webp`, `wheat-s.webp`; phones use their own shot, `wheat-tall.webp`, `wheat-tall-s.webp` | 2000x1250 and 1080x1920; sky must fade to the page ivory at the top |

To render again: `pip install bpy numpy pillow`, run the two scripts in `source/` (usage is at the top of each), then `source/post.py`.
`donut.py --glb` exports the same model for real-time use.

## Phases

1. Visual direction, homepage, navigation, hero, typography, responsive layout.
2. Cinematic scroll: `#origin` and `#steps` are the slots the seven scenes grow from.
3. Milling, ingredients, mixing, shaping, frying and glazing scenes.
4. The Donut Atelier: the interactive donut. `#flavours` is its slot; `donut.py` already holds all six finishes.
5. Performance, lighting and animation polish.
