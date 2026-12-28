# Halm landing page

`index.html`, `home.css` and three modules, no build step.

- `js/home.js`: the story. Every object is a function of the scroll position plus what the visitor did, so it runs backwards exactly. `layout()` measures where things rest, `run(...)` is the timetable, `draw()` places everything.
- `js/intro.js`: the opening, one clock painted by `show(t)`: plain donut, cream (thick: fast, then ever slower), berries, title, bite, guide. The sky's clouds come from `source/cloud.py`. It plays only on arrival at the top, never with reduced motion.
- `js/mix.js`: bases and toppings; a donut is a plan of four quarters. Tap dresses the whole donut, drag dresses one quarter. `js/box.js`: the box of six, one donut at a time.
- `img/`: made by `../source/post_home.py` from renders by `../source/props.py`, `donut.py` and `wheat.py`. All states of one object share a camera, so they can be swapped file by file.

The opening is final quality. Everything else is a draft render (few samples), to be re-rendered once the layout is approved.
- `js/order.js`: the order button that follows the visitor, the order summary and its WhatsApp message. Put the shop's number in `SHOP`.
