# The journey, step 1: grey prototype

One continuous, scroll-controlled 3D scene from the opening donut to the Donut Atelier, in placeholder shapes. It exists to judge flow, camera, connections and interaction. No final materials or renders.

Open it: run `python3 -m http.server 8000` in the repository root, then http://localhost:8000/donut/journey/

- `js/timeline.js` is the journey itself: the followed material, both camera paths (landscape and portrait), light, and the state of every action. Everything is calculated from the position (0 to 100) and the visitor's choices, so going back is exactly the way there in reverse.
- `js/world.js` builds the placeholder objects and poses them for a position. Final models replace the shapes here.
- `js/main.js` handles scroll, touch, mouse, keyboard, the atelier and the words.

Uses the copy of Three.js already in `/lib`.
