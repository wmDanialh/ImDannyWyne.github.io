/* views.js: the view counter in the status bar.

   GitHub Pages can't count visits by itself, so this uses Abacus, a free counting service
   (https://abacus.jasoncameron.dev). Every visit to the live site adds one.
   Opening the site on your own computer shows the number but doesn't add to it.

   Don't call this file counter.js. Many ad blockers stop any file with that name, and the views disappear. */
Site.startCounter = async function () {
  const LIVE = "portfolio.dannywyne.com";   // only visits here are counted
  const KEY = "portfolio.dannywyne.com/views";
  const START = 62;                         // views the old hits.sh counter had recorded by 23 Dec 2026

  const box = document.getElementById("views");
  const out = document.getElementById("views-count");
  const show = (n) => {
    const digits = String(n).padStart(6, "0"), zeros = digits.match(/^0*/)[0];
    out.replaceChildren(Site.h("i", { "aria-hidden": "true" }, zeros), digits.slice(zeros.length));
  };

  try {
    const action = location.hostname === LIVE ? "hit" : "get";
    const reply = await fetch(`https://abacus.jasoncameron.dev/${action}/${KEY}`, { cache: "no-store" });
    if (!reply.ok && reply.status !== 404) return;     // 404 means nobody has visited yet
    const total = START + (reply.ok ? (await reply.json()).value : 0);

    box.hidden = false;
    if (Site.reduced) return show(total);
    const began = performance.now();
    (function tick(now) {
      const t = Math.min(1, Math.max(0, (now - began) / 900));
      show(Math.round(total * (1 - (1 - t) ** 3)));
      if (t < 1) requestAnimationFrame(tick);
    })(began);
  } catch {
    // No connection to the counter: leave it hidden instead of showing a wrong number.
  }
};
