# XannyPanda

An AI-driven 3D virtual pet red panda, made for an 8-year-old. Talking-pet play, pretend games, a cozy Himalayan hut with a Living Room, Bedroom and Kitchen. No ads.

## Status

**Step 1: character concepts.** Open `concepts/index.html` in a browser to see three red panda designs (A Pip, B Ember, C Mochi). Drag to spin, scroll to zoom, tap a panda to wave.

## Tech choices

- **3D: Three.js (JavaScript, WebGL).** Runs in any modern browser with nothing to install, so it works on a laptop, tablet or phone and can later be hosted on GitHub Pages. The pandas are sculpted in code and use shell-rendered fur.
- **AI brain (next): a small Python server** that talks to Claude. It keeps the API key out of the browser and out of this repo (read from a local `.env` file, which is git-ignored), and enforces the kid-safe rules: always talking to a child, happy, short replies, lots of pretend play.
