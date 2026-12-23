/* helpers.js: small tools the other scripts share. Load this one first. */
window.Site = {};

/* Site.h("p", { class: "dim" }, "Hello ", link) builds an element.
   Text from the data files is always added as text, never as HTML. */
Site.h = function (tag, props, ...kids) {
  const el = document.createElement(tag);
  for (const [key, value] of Object.entries(props || {})) {
    if (value == null || value === false) continue;
    if (key === "class") el.className = value;
    else if (key.startsWith("on")) el.addEventListener(key.slice(2), value);
    else el.setAttribute(key, value === true ? "" : value);
  }
  el.append(...kids.flat(Infinity).filter((kid) => kid != null && kid !== false));
  return el;
};

Site.reduced = matchMedia("(prefers-reduced-motion: reduce)").matches;
Site.sleep = (ms) => new Promise((done) => setTimeout(done, ms));

/* Types text into an element one letter at a time. isFast() returning true finishes it at once. */
Site.type = async function (el, text, speed = 38, isFast = () => false) {
  if (Site.reduced) { el.textContent = text; return; }
  for (let i = 1; i <= text.length; i++) {
    if (isFast()) break;
    el.textContent = text.slice(0, i);
    await Site.sleep(speed * (0.6 + Math.random() * 0.8));
  }
  el.textContent = text;
};

/* ---------- dates, written as "2025-10" in the data ---------- */
const MONTHS = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];
const toMonths = (date) => { const [y, m] = date.split("-").map(Number); return y * 12 + (m || 1) - 1; };
const thisMonth = () => { const now = new Date(); return now.getFullYear() * 12 + now.getMonth(); };

/* "2026-03-30" -> "30 Mar 2026", "2025-10" -> "Oct 2025", "2018" -> "2018" */
Site.date = function (date) {
  const [y, m, d] = String(date || "").split("-");
  return [d && Number(d), m && MONTHS[m - 1], y].filter(Boolean).join(" ");
};
Site.span = (from, to, now = "now") => (from ? Site.date(from) + " – " : "") + (to ? Site.date(to) : now);

/* 15 -> "1 yr 3 mos" */
Site.length = function (months) {
  const y = Math.floor(months / 12), m = months % 12;
  return [y && `${y} yr${y > 1 ? "s" : ""}`, m && `${m} mo${m > 1 ? "s" : ""}`].filter(Boolean).join(" ");
};
Site.jobMonths = (job) => (job.end ? toMonths(job.end) : thisMonth()) - toMonths(job.start) + 1;

/* Months worked in total. Months where two jobs overlap count once. */
Site.totalMonths = function (jobs) {
  const seen = new Set();
  for (const job of jobs) for (let m = toMonths(job.start), n = Site.jobMonths(job); n > 0; n--) seen.add(m++);
  return seen.size;
};

/* A short code made from the text itself, like a git commit id. Same text, same code. */
Site.hash = function (text) {
  let n = 0x811c9dc5;
  for (let i = 0; i < text.length; i++) n = Math.imul(n ^ text.charCodeAt(i), 0x01000193);
  return (n >>> 0).toString(16).padStart(8, "0").slice(0, 7);
};

/* Links to other sites open in a new tab. */
Site.link = (href, text, props) =>
  Site.h("a", { href, ...(/^https?:/.test(href) ? { target: "_blank", rel: "noopener" } : {}), ...props }, text);
/* The name a visitor's CV download gets. */
Site.cvName = (profile) => `${profile.name.replace(/\s+/g, " ")} CV.pdf`;
Site.shortUrl = (url) => url.replace(/^https?:\/\/(www\.|my\.)?/, "").replace(/\/$/, "");
