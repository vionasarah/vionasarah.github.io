# Halm landing page

`index.html`, `home.css` and three modules, no build step.

- `js/home.js`: the story. Every object is a function of the scroll position plus what the visitor did, so it runs backwards exactly. `layout()` measures where things rest, `run(...)` is the timetable, `draw()` places everything.
- `js/mix.js`: the four-quarter mixer. `js/box.js`: the box of six.
- `img/`: made by `../source/post_home.py` from renders by `../source/props.py`, `donut.py` and `wheat.py`. All states of one object share a camera, so they can be swapped file by file.

The hero is final quality. Everything else is a draft render (few samples), to be re-rendered once the layout is approved.
