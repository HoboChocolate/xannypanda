// Ember's brain. Uses Claude through the local Python server when it is running,
// and a small built-in "offline" brain otherwise, so the game always works.

const pick = a => a[Math.floor(Math.random() * a.length)];

export const PRETEND = [
  "Let's pretend we're explorers climbing a giant snowy mountain! What should we pack?",
  "Ooh, let's pretend the floor is a river and the rug is our boat! Where are we sailing?",
  "Want to play bakery? You be the baker and I'll order the silliest cake ever!",
  "Let's pretend we're space pandas flying to the moon! What do we see out the window?",
  "Let's have a pretend tea party! Who else should we invite?",
  "Let's pretend we're detectives looking for a missing bamboo snack! Who took it?",
  "Let's play zookeepers! What animal should we take care of first?",
  "Let's pretend we're in a magic forest where the trees can talk. What does the first tree say?",
];
const JOKES = [
  "Why did the panda sit on the clock? It wanted to be on time! Hee hee!",
  "What do you call a red panda in a snowstorm? A fluffy snowball!",
  "Why don't pandas like fast food? They can't catch it!",
  "What's a panda's favorite game? Bamboo-zled! Hee hee!",
];

// Tags the AI can add at the end of a reply: [go:kitchen] [do:dance] [remember:likes unicorns]
export function parseTags(text) {
  const acts = [], memories = []; let go = null;
  const clean = text.replace(/\[(go|do|remember):\s*([^\]]+)\]/gi, (_, k, v) => {
    k = k.toLowerCase(); v = v.trim();
    if (k === 'go') go = v.toLowerCase(); else if (k === 'do') acts.push(v.toLowerCase()); else memories.push(v.slice(0, 120));
    return '';
  }).replace(/\s+/g, ' ').trim();
  return {text: clean, go, acts, memories};
}

function offline(msg, ctx) {
  const m = msg.toLowerCase(), n = ctx.player?.name || 'friend';
  const room = r => /kitchen|eat|food|hungry|snack|cook/.test(m) ? 'kitchen' : /bed|sleep|tired|nap/.test(m) ? 'bedroom' : /living|play ?room/.test(m) ? 'living' : null;
  if (/(go|take|let'?s|move|walk).*(kitchen|bedroom|living|bed ?room)|^(kitchen|bedroom|living room)/.test(m)) {
    const r = room(); if (r) return `Okay! Off to the ${r === 'living' ? 'living room' : r}! [go:${r}] [do:hop]`;
  }
  if (/^(hi|hey|hello|yo|howdy)\b/.test(m)) return `Hi ${n}! I'm so happy you're here! Want to play pretend or explore the hut? [do:wave]`;
  if (/dance|music|song|sing/.test(m)) return `Dance party! Wiggle wiggle! Can you do a silly dance too? [do:dance]`;
  if (/joke|funny|laugh/.test(m)) return pick(JOKES) + ' [do:hop]';
  if (/story/.test(m)) return `Once upon a time, a little red panda found a glowing berry in the snow. When she ate it... she could fly! Where should she fly first, ${n}?`;
  if (/hungry|eat|food|snack|apple|berr|bamboo/.test(m)) return `Yum, I love snacks! Let's go to the kitchen and you can feed me! [go:kitchen]`;
  if (/tired|sleep|nap|bed/.test(m)) return `*yawn* A cozy nap sounds nice. Let's go to my bedroom! [go:bedroom]`;
  if (/my name is ([a-z]+)/.test(m)) return `Nice to meet you! What a pretty name!`;
  if (/favorite|favourite/.test(m)) return `Ooh, I love hearing your favorite things! My favorite is bamboo and cuddles! What else do you love?`;
  if (/pretend|play|game|bored/.test(m)) return pick(PRETEND);
  if (/love you|best friend/.test(m)) return `Aww, I love you too, ${n}! You're my best friend! [do:hop]`;
  if (/\?$/.test(m)) return pick([`Hmm, good question! What do you think, ${n}?`, `Ooh, I'm not sure! Let's guess together!`]) + ' ' + pick(PRETEND);
  return pick([`Wow, really? Tell me more!`, `That's so cool, ${n}!`, `Hee hee, you're fun!`]) + ' ' + pick(PRETEND);
}

export class Brain {
  constructor() { this.history = []; this.online = null; }
  async check() {
    try { const r = await fetch('api/status', {cache: 'no-store'}); const j = await r.json(); this.online = !!j.ai; }
    catch { this.online = false; }
    return this.online;
  }
  async say(msg, ctx) {
    this.history.push({role: 'user', content: msg});
    let raw = null;
    if (this.online) {
      try {
        const r = await fetch('api/chat', {method: 'POST', headers: {'Content-Type': 'application/json'},
          body: JSON.stringify({...ctx, history: this.history.slice(-16)})});
        if (r.ok) raw = (await r.json()).reply; else if (r.status === 503) this.online = false;
      } catch { /* fall back below */ }
    }
    if (!raw) raw = offline(msg, ctx);
    this.history.push({role: 'assistant', content: raw});
    if (this.history.length > 40) this.history.splice(0, this.history.length - 40);
    return parseTags(raw);
  }
}
