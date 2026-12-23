/* sections.js: draws each section from the data files.
   One function per section. Each gets the empty box to fill and all the data. */
(function () {
  const { h, link } = Site;
  const plural = (n, word) => `${n} ${word}${n === 1 ? "" : "s"}`;

  Site.sections = {

    /* ---------- About ---------- */
    about(out, { profile, projects, experience, certificates }) {
      const job = Site.currentJob(experience);
      const facts = [
        ["Role", job && job.role],
        ["At", job && job.company],
        ["Based in", profile.location],
        ["Uptime", experience.length && h("span", { class: "num" }, Site.length(Site.totalMonths(experience)) + " in IT")],
        ["Projects", h("span", { class: "num" }, String(projects.length))],
        ["Certificates", h("span", { class: "num" }, String(Site.earned(certificates).length))],
        ["Status", profile.available && h("span", { class: "on" }, profile.availableText)],
      ].filter(([, value]) => value);

      const text = h("div", { class: "about-text" },
        h("dl", { class: "facts" }, facts.map(([name, value]) => [h("dt", {}, name), h("dd", {}, value)])),
        profile.about.map((paragraph) => h("p", {}, paragraph)));

      out.append(h("div", { class: "about" },
        profile.photo && h("figure", {}, pixelPhoto(profile.photo, Site.plainName(profile), 150),
          h("figcaption", { class: "portrait-note" }, matchMedia("(hover: hover)").matches ? "Hover for the real photo" : "Tap for the real photo")),
        text));
    },

    /* ---------- Projects ---------- */
    projects(out, { projects }) {
      const folders = [...new Set(projects.map((p) => p.type || "Other"))];
      const tree = h("nav", { class: "tree", "aria-label": "Projects" });
      const files = h("div", { class: "files" });

      /* The list on the left, one folder per type. It scrolls when it's longer than the box. */
      for (const folder of folders) {
        tree.append(h("p", {}, folder.toLowerCase().replace(/\s+/g, "-") + "/"));
        for (const p of projects.filter((q) => (q.type || "Other") === folder)) {
          tree.append(h("button", { type: "button", "data-id": p.id, onclick: () => open(p.id) }, p.id, h("span", {}, extension(p))));
        }
      }
      const count = h("p", { class: "tree-count" }, `${plural(folders.length, "folder")}, ${plural(projects.length, "project")}`);
      tree.append(count);

      /* The projects themselves. Phones have no list on the left, so they show the first few and a button for the rest. */
      const FIRST = 6;
      projects.forEach((p, n) => files.append(h("article", { class: "file" + (n < FIRST ? "" : " later"), "data-id": p.id },
        h("div", { class: "shot" }, p.image && h("img", { src: p.image, alt: `${p.title} screenshot`, loading: "lazy" })),
        h("div", { class: "file-text" },
          h("h3", {}, p.title),
          h("p", {}, p.description),
          p.stack.length > 0 && h("p", { class: "stack" }, p.stack.join(", ")),
          h("p", { class: "links" },
            p.live && link(p.live, "Open the site"),
            p.code && link(p.code, "View the code"),
            p.download && link(p.download, /\.apk$|drive\.google/i.test(p.download) ? "Download the Android app" : "Download"))))));
      const more = h("button", { type: "button", class: "btn more", onclick() { showAll(); files.children[FIRST].querySelector("a")?.focus({ preventScroll: true }); } }, `Show all ${projects.length} projects`);
      function showAll() { files.classList.remove("short"); more.remove(); }

      function open(id) {
        for (const el of files.children) el.classList.toggle("open", el.dataset.id === id);
        for (const el of tree.querySelectorAll("button")) {
          if (el.dataset.id !== id) { el.removeAttribute("aria-current"); continue; }
          el.setAttribute("aria-current", "true");
          // In a long list, scroll just enough to show the chosen one between the folder name and the count.
          const highest = el.offsetTop - 34, lowest = el.offsetTop + el.offsetHeight + count.offsetHeight - tree.clientHeight;
          tree.scrollTop = Math.max(lowest, Math.min(highest, tree.scrollTop));
        }
      }
      /* Used by the terminal's "open" command. */
      Site.openProject = function (id) {
        open(id);
        const card = files.querySelector(`[data-id="${CSS.escape(id)}"]`);
        if (card.matches(".short .later")) showAll();
        (tree.offsetParent ? document.getElementById("projects") : card).scrollIntoView();
      };

      out.append(h("div", { class: "ide" }, tree, files));
      if (projects.length > FIRST) { files.classList.add("short"); out.append(more); }
      if (projects.length) open(projects[0].id);
    },

    /* ---------- Experience ---------- */
    experience(out, { experience }) {
      out.append(h("ol", { class: "log", style: "list-style:none;margin:0;padding:0" }, Site.newestFirst(experience).map((job) =>
        h("li", { class: "commit" + (job.end ? "" : " now") },
          h("p", { class: "commit-line" },
            h("span", {}, "commit ", h("span", { class: "hash" }, Site.hash(job.role + job.company + job.start)), !job.end && h("span", { class: "ref" }, " (HEAD, now)")),
            h("span", {}, `${Site.span(job.start, job.end)}, ${Site.length(Site.jobMonths(job))}`)),
          h("h3", {}, job.role),
          h("p", { class: "where" }, job.company),
          h("ul", { class: "diff" }, job.points.map((point) => h("li", {}, point))),
          job.tags.length > 0 && h("p", { class: "tags" }, "# " + job.tags.join(", "))))));
    },

    /* ---------- Skills ---------- */
    skills(out, { skills, site }) {
      const levels = { 1: "still learning", 2: "comfortable", 3: "strong" };
      const bars = (level) => h("span", { class: "sig", "data-level": level, role: "img", "aria-label": levels[level] }, h("i"), h("i"), h("i"));
      const rated = site.showSkillLevels !== false && skills.some((g) => g.items.some((s) => s.level));

      out.append(h("div", { class: "yaml" },
        rated && h("div", { class: "line legend" }, h("p", {}, "# signal", [3, 2, 1].map((n) => h("span", {}, bars(n), levels[n])))),
        h("dl", {}, skills.map((g) => h("div", { class: "line" },
          h("dt", {}, g.group.toLowerCase().replace(/\s+/g, "_")),
          h("dd", {}, g.items.map((s) => h("span", { class: "skill" }, rated && s.level > 0 && bars(s.level), s.name))))))));
    },

    /* ---------- Certificates ---------- */
    certs(out, { certificates }) {
      const all = Site.newestCerts(certificates);
      const groups = [...new Set(all.map((c) => c.category).filter(Boolean))];
      const list = h("ul", { class: "rows", "aria-live": "polite" });
      const command = document.querySelector("#certs .cmd");

      function show(group, button) {
        for (const b of filters.children) b.setAttribute("aria-pressed", String(b === button));
        list.replaceChildren(...all.filter((c) => !group || c.category === group).map((c) => h("li", {},
          h("span", { class: "date" }, c.date ? Site.date(c.date) : "In progress"),
          c.badge ? h("img", { class: "badge", src: c.badge, alt: "", loading: "lazy" }) : h("span", { class: "nobadge" }),
          h("span", { class: "name" }, c.name),
          h("span", { class: "from" }, c.issuer),
          h("span", { class: "go" }, c.url && link(c.url, "Verify", { "aria-label": `Verify ${c.name}` })))));
      }
      const button = (label, group, count) => h("button", { type: "button", onclick(e) {
        show(group, e.currentTarget);
        Site.typeCommand(command, "ls -lt certs/" + (group ? ` | grep "${group.toLowerCase()}"` : ""));
      } }, label, " ", h("span", {}, String(count)));

      const filters = h("div", { class: "filters", role: "group", "aria-label": "Show certificates in" },
        button("All", "", all.length), groups.map((g) => button(g, g, all.filter((c) => c.category === g).length)));
      show("", filters.firstChild);
      out.append(filters, list);
    },

    /* ---------- Education ---------- */
    education(out, { education }) {
      out.append(h("ul", { class: "schools" }, [...education].sort((a, b) => (b.end || "9999").localeCompare(a.end || "9999")).map((e) => h("li", {},
        h("span", { class: "date" }, Site.span(e.start, e.end)),
        h("div", {}, h("p", {}, e.title), h("p", { class: "dim" }, e.school)),
        e.image && h("img", { src: e.image, alt: e.school, loading: "lazy" })))));
    },

    /* ---------- Contact ---------- */
    contact(out, { profile }) {
      const copy = h("button", { type: "button", async onclick() {
        try { await navigator.clipboard.writeText(profile.email); copy.textContent = "Copied"; }
        catch { copy.textContent = "Press Ctrl+C"; getSelection().selectAllChildren(mail); }
        setTimeout(() => { copy.textContent = "Copy"; }, 2000);
      } }, "Copy");
      const mail = link("mailto:" + profile.email, profile.email);
      const ping = h("div", { class: "ping" });

      if (profile.contactText) out.append(h("p", { class: "invite" }, profile.contactText));
      out.append(h("div", { class: "contact" }, ping,
        h("dl", { class: "reach" },
          profile.email && h("div", {}, h("dt", {}, "Email"), h("dd", {}, mail, copy)),
          profile.links.map((l) => h("div", {}, h("dt", {}, l.label), h("dd", {}, link(l.url, Site.shortUrl(l.url))))),
          profile.cv && h("div", {}, h("dt", {}, "CV"), h("dd", {}, link(profile.cv, "Download as PDF", { download: Site.cvName(profile) }))))));

      Site.whenSeen(ping, () => Site.ping(ping, profile));
    },
  };

  /* ---------- things more than one section needs ---------- */
  Site.plainName = (profile) => profile.name.replace(/\s*\n\s*/g, " ");
  Site.newestFirst = (jobs) => [...jobs].sort((a, b) => (b.end || "9999").localeCompare(a.end || "9999") || b.start.localeCompare(a.start));
  Site.currentJob = (jobs) => Site.newestFirst(jobs)[0];
  Site.earned = (certs) => certs.filter((c) => c.date);
  Site.newestCerts = (certs) => [...certs].sort((a, b) => (b.date || "").localeCompare(a.date || ""));

  /* Runs something once, the first time an element scrolls into view. */
  Site.whenSeen = function (el, run) {
    new IntersectionObserver((entries, watcher) => {
      if (!entries.some((e) => e.isIntersecting)) return;
      watcher.disconnect();
      run();
    }, { rootMargin: "0px 0px -12% 0px" }).observe(el);
  };

  /* The ping lines, used in Contact and by the terminal's "ping" command. */
  Site.ping = async function (box, profile) {
    const line = (...kids) => { box.append(h("p", {}, ...kids)); box.dispatchEvent(new Event("grow", { bubbles: true })); };
    const wait = (ms) => (Site.reduced ? null : Site.sleep(ms));
    line("PING danny: 56 data bytes");
    let total = 0;
    for (let n = 1; n <= 3; n++) {
      await wait(520);
      const ms = 8 + Math.round(Math.random() * 60) / 10;
      total += ms;
      line(`64 bytes from danny: seq=${n} time=`, h("span", { class: "num" }, ms.toFixed(1) + " ms"));
    }
    await wait(420);
    line("3 sent, 3 received, 0% lost, average ", h("span", { class: "num" }, (total / 3).toFixed(1) + " ms"));
    if (profile.available) line("Status: ", h("span", { class: "on" }, "ready to collaborate"));
  };

  const extension = (p) => {
    const known = { html: ".html", flutter: ".dart", "android java": ".java", java: ".java", kotlin: ".kt", python: ".py", php: ".php", laravel: ".php", react: ".jsx", vue: ".vue", svelte: ".svelte", "c#": ".cs", "c++": ".cpp", godot: ".gd", wix: ".wix" };
    for (const tool of p.stack) if (known[tool.toLowerCase()]) return known[tool.toLowerCase()];
    return ".md";
  };

  /* Draws a photo as pixels in five colours. Hover, tap or press it to see the real photo. */
  function pixelPhoto(src, alt, columns) {
    const canvas = h("canvas", { "aria-hidden": "true", width: 61, height: 70 });   // roughly the photo's shape until it loads
    const img = h("img", { src, alt });
    const box = h("button", { type: "button", class: "portrait", "aria-pressed": "false", "aria-label": `Photo: ${alt}`,
      onclick() { box.setAttribute("aria-pressed", String(box.getAttribute("aria-pressed") !== "true")); } }, canvas, img);
    const paint = () => {
      try { pixelate(canvas, img, columns); }
      catch { canvas.remove(); box.classList.add("plain"); }   // some browsers refuse this when a page is opened as a file
    };
    img.addEventListener("load", paint, { once: true });
    document.addEventListener("themechange", () => { if (img.complete) paint(); });
    return box;
  }

  function pixelate(canvas, img, columns) {
    const w = columns, hgt = Math.round(columns * img.naturalHeight / img.naturalWidth);
    canvas.width = w; canvas.height = hgt;
    const ctx = canvas.getContext("2d", { willReadFrequently: true });
    ctx.imageSmoothingQuality = "high";
    ctx.drawImage(img, 0, 0, w, hgt);
    const image = ctx.getImageData(0, 0, w, hgt), px = image.data;

    const light = new Float32Array(w * hgt);
    for (let i = 0; i < light.length; i++) light[i] = (px[i * 4] * 0.3 + px[i * 4 + 1] * 0.59 + px[i * 4 + 2] * 0.11) / 255;
    const sorted = Float32Array.from(light).sort(), low = sorted[Math.floor(sorted.length * 0.01)], high = sorted[Math.floor(sorted.length * 0.99)] || 1;
    for (let i = 0; i < light.length; i++) light[i] = Math.min(0.8, Math.max(0, (light[i] - low) / (high - low || 1)));

    // Five colours between the window colour and the theme colour, the last one nearly white.
    const css = getComputedStyle(document.documentElement);
    const bright = css.getPropertyValue("--circuit").split(",").map(Number), dark = css.getPropertyValue("--window").trim().split(/\s+/).map(Number);
    const mix = (amount, white) => bright.map((c, n) => Math.round((c * (1 - white) + 235 * white) * amount + dark[n] * (1 - amount)));
    const palette = [mix(0, 0), mix(0.18, 0), mix(0.45, 0.06), mix(0.78, 0.18), mix(0.95, 0.7)], top = palette.length - 1;

    // Atkinson dithering: pass part of each pixel's rounding error on to its neighbours.
    for (let y = 0; y < hgt; y++) for (let x = 0; x < w; x++) {
      const i = y * w + x, level = Math.min(top, Math.max(0, Math.round(light[i] * top))), error = (light[i] - level / top) / 8;
      for (const [dx, dy] of [[1, 0], [2, 0], [-1, 1], [0, 1], [1, 1], [0, 2]]) {
        const nx = x + dx, ny = y + dy;
        if (nx >= 0 && nx < w && ny < hgt) light[ny * w + nx] += error;
      }
      px.set([...palette[level], 255], i * 4);
    }
    ctx.putImageData(image, 0, 0);
  }
})();
