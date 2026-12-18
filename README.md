# XannyPanda

> **Work in progress.** XannyPanda is still being playtested by our family. Things will change, and it isn't released anywhere yet.

An AI-driven 3D virtual pet for an 8-year-old. Meet **Ember**, a fluffy red panda who lives in a cozy Himalayan hut with a Living Room, Bedroom and Kitchen. Talk with Ember, feed it apples and bamboo, bang the drum, tuck it into bed and make up pretend-play adventures together. No ads, ever.

## Play it

1. Install Python 3.10+ and the Claude SDK (one time):
   ```
   pip install -r server/requirements.txt
   ```
2. Give Ember its brain (one time). Either sign in with `ant auth login`, or copy `server/.env.example` to `server/.env` and paste your Anthropic API key. `.env` is git-ignored, so the key never goes to GitHub.
3. Start it:
   ```
   python server/xannypanda.py
   ```
   Your browser opens at http://localhost:8765. Without a key Ember still plays, using a simple built-in "offline brain".

On first launch Ember asks who is playing (name, age, favorite color, favorite games) and remembers each player in that browser. Grown-ups can see and delete what Ember remembers, read the recent chat, and turn the voice off from the **Grown-ups** panel.

## How it's built

| Part | Tool | Why |
| --- | --- | --- |
| 3D world and Ember | Three.js (JavaScript, WebGL) | Runs in any browser with nothing to install; fur is shell-rendered in a custom shader |
| Ember's brain | Python server + Claude (`claude-opus-5-5`, low effort) | Keeps the API key on your computer, and the kid-safety rules live server-side where the browser can't change them |
| Voice | Browser speech (text-to-speech, and speech recognition where supported) | Free and built in |

Files:
- `web/` the game (`js/panda.js` character, `js/rooms.js` the hut, `js/brain.js` chat, `js/app.js` everything else)
- `server/xannypanda.py` the local server and Ember's system prompt
- `concepts/` the three original character designs. Ember (B) was chosen; Pip (A) and Mochi (C) are kept in `web/js/panda.js` for a later version.

## License

MIT. See [LICENSE](LICENSE).
