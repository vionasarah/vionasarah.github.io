# Halm landing page

`index.html`, `home.css` and five modules, no build step.

- `js/home.js`: the story. Every object is a function of the scroll position plus what the visitor did, so it runs backwards exactly. `layout()` measures where things rest, `run(...)` is the timetable, `draw()` places everything.
- `js/intro.js`: the opening, one clock painted by `show(t)`. It starts at once: `img/pour/` is a film of 93 frames rendered in 3D (`donut.py --film 0 93`), cream then berries, `l` for wide screens and `s` for phones; then title, bite, guide. It waits for a missing frame, and jumps to the finished donut on a very slow line or without AVIF. Only on arrival at the top, never with reduced motion.
- `js/drips.js`: the cream that keeps dripping, simulated live. `img/cap.webp` is its colour and light (`donut.py --cap`, which also prints where the lips are).
- `js/mix.js`: bases and toppings; a donut is a plan of four quarters. Tap dresses the whole donut, drag dresses one quarter. `js/box.js`: the box of six, one donut at a time.
- `img/`: made by `../source/post_home.py` from renders by `../source/props.py`, `donut.py` and `wheat.py`. All states of one object share a camera, so they can be swapped file by file.

- `js/order.js`: the order button in the bar and the order summary. This is a demo: placing the order says so and nothing is sent.
- Colours: three flat ones in `:root` of `home.css`, green, cream and pink, which take turns section by section. Words fade while an object passes over them (`shy` in `home.js`).
