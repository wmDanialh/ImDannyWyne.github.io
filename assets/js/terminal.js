/* terminal.js: the terminal at the top of the page.

   To add a command, add a line to COMMANDS below:
     name: { help: "what it does", run(words) { return "text to print"; } }
   run() can return text, an element, or a list of them. Leave out help to keep a command secret. */
Site.startTerminal = function (data) {
  const { h, link } = Site;
  const { profile, projects, experience, skills, certificates, education } = data;
  const log = document.getElementById("term-log");
  const body = document.getElementById("term-body");
  const form = document.getElementById("term-form");
  const input = document.getElementById("term-in");
  const roleLine = document.getElementById("role");
  const history = [];
  let place = 0;

  const files = { about: "about.md", projects: "projects/", experience: "experience.log", skills: "skills.yml", certs: "certs/", education: "education.log", contact: "contact" };
  const shown = data.site.sections.filter((s) => s.show).map((s) => s.id);
  const jump = (id, text) => link("#" + id, text || files[id]);
  const table = (rows) => h("div", { class: "term-table" }, rows.flat());
  const button = (command) => h("button", { type: "button", onclick: () => run(command) }, command);

  const COMMANDS = {
    about: { help: "who I am", run: () => [profile.about[0], jump("about", "Read more")] },
    projects: { help: "what I've built", run: () => [
      table(projects.map((p, n) => [h("span", {}, String(n + 1)), h("button", { type: "button", onclick: () => run(`open ${n + 1}`) }, p.title)])),
      h("p", { class: "dim" }, "Type open and a number to see one, like: open 2")] },
    open: { run(words) {
      const wanted = words.join(" ").toLowerCase();
      const p = projects[Number(wanted) - 1] || projects.find((q) => q.id === wanted || q.title.toLowerCase().includes(wanted));
      if (!wanted || !p) return [bad(wanted ? `There's no project called ${wanted}.` : "Open which project?"), h("p", {}, "Type projects to see the list.")];
      input.blur();
      setTimeout(() => Site.openProject(p.id), Site.reduced ? 0 : 350);
      return `Opening ${p.title}…`;
    } },
    experience: { help: "where I've worked", run: () => [
      table(Site.newestFirst(experience).map((j) => [h("span", { class: "num" }, Site.span(j.start, j.end)), h("span", {}, `${j.role}, ${j.company}`)])),
      jump("experience", "See the full log")] },
    skills: { help: "what I work with", run: () => [
      table(skills.map((g) => [h("span", {}, g.group), h("span", {}, g.items.map((s) => s.name).join(", "))])), jump("skills", "See the levels")] },
    certs: { help: "my certificates", run: () => [
      `${Site.earned(certificates).length} certificates. The newest:`,
      table(Site.newestCerts(certificates).slice(0, 4).map((c) => [h("span", { class: "num" }, Site.date(c.date)), h("span", {}, c.url ? link(c.url, c.name) : c.name)])),
      jump("certs", "See and verify them all")] },
    education: { run: () => [table(education.map((e) => [h("span", { class: "num" }, Site.span(e.start, e.end)), h("span", {}, `${e.title}, ${e.school}`)]))] },
    contact: { help: "how to reach me", run: () => table([
      [h("span", {}, "Email"), link("mailto:" + profile.email, profile.email)],
      ...profile.links.map((l) => [h("span", {}, l.label), link(l.url, Site.shortUrl(l.url))])]) },
    cv: { help: "get my CV", run() {
      if (!profile.cv) return ["My CV is being updated. Email me and I'll send it to you:", link("mailto:" + profile.email, profile.email)];
      const a = link(profile.cv, "Download it here", { download: Site.cvName(profile) });
      a.click();
      return ["Downloading. Nothing happened?", a];
    } },
    ping: { help: "check that I'm awake", run() { const box = h("div", {}); Site.ping(box, profile); return box; } },
    theme: { help: "change the colours: cyan, green or amber", run([name]) {
      if (!["cyan", "green", "amber"].includes(name)) return "Pick one: theme cyan, theme green or theme amber";
      Site.setTheme(name);
      return `Theme set to ${name}.`;
    } },
    clear: { help: "clear the screen", run() { log.replaceChildren(); return null; } },
    help: { run: () => [
      table(Object.entries(COMMANDS).filter(([, c]) => c.help).map(([name, c]) => [button(name), h("span", {}, c.help)])),
      h("p", { class: "dim" }, "Tab completes a command. The up arrow brings back the last one.")] },

    whoami: { run: () => Site.plainName(profile) },
    ls: { run: () => h("p", { class: "ls" }, shown.map((id) => jump(id))) },
    cat: { run: ([file]) => toSection(file, "Read which file? Type ls to see them.") },
    cd: { run: ([dir]) => (!dir || dir === "~" || dir === ".." ? null : toSection(dir)) },
    neofetch: { run: () => COMMANDS.about.run() },
    pwd: { run: () => "/home/danny" },
    date: { run: () => new Date().toLocaleString("en-GB", { timeZone: "Asia/Kuala_Lumpur", dateStyle: "full", timeStyle: "short" }) + " in Malaysia" },
    echo: { run: (words) => words.join(" ") || " " },
    history: { run: () => table(history.map((line, n) => [h("span", {}, String(n + 1)), h("span", {}, line)])) },
    sudo: { run: (words) => (words.join(" ").toLowerCase() === "hire danny"
      ? ["Permission granted. Make it official:", link("mailto:" + profile.email + "?subject=" + encodeURIComponent("Let's work together"), profile.email)]
      : "You're not on the sudoers list. Try: sudo hire danny") },
    rm: { run: () => bad("Permission denied. Nice try.") },
  };
  const ALIASES = { "?": "help", tolong: "help", man: "help", resume: "cv", email: "contact", certificates: "certs", work: "experience", dir: "ls", cls: "clear", exit: "clear" };

  const bad = (text) => h("p", { class: "bad" }, text);
  function toSection(name = "", empty) {
    if (!name) return empty;
    const clean = name.replace(/^~?\/|^\.\//, "").replace(/\/$/, "").toLowerCase();
    const id = Object.keys(files).find((k) => k === clean || files[k].replace(/\/$/, "") === clean || files[k].split(".")[0] === clean);
    if (!id || !shown.includes(id)) return [bad(`${name}: no such file or folder`), h("p", {}, "Type ls to see what's here.")];
    return COMMANDS[id].run([]);
  }

  /* ---------- printing ---------- */
  const down = () => { body.scrollTop = body.scrollHeight; };
  body.addEventListener("grow", down);
  function prompt(text) {
    return h("p", { class: "cmd on" }, h("b", {}, "danny@dev"), ":", h("i", {}, "~"), "$ ", h("span", {}, text));
  }
  function run(line) {
    finish();
    line = line.trim();
    log.append(prompt(line));
    if (line) {
      history.push(line);
      place = history.length;
      const [first, ...words] = line.split(/\s+/);
      const name = first.toLowerCase(), command = COMMANDS[ALIASES[name] || name];
      const result = name === "git" ? COMMANDS.experience.run() : name === "tree" ? COMMANDS.projects.run()
        : command && Object.hasOwn(COMMANDS, ALIASES[name] || name) ? command.run(words)
        : [bad(`${first}: command not found`), h("p", {}, "Type ", button("help"), " to see what works.")];
      const parts = [result].flat().filter(Boolean).map((r) => (typeof r === "string" ? h("p", {}, r) : r));
      if (parts.length) log.append(h("div", { class: "res on", role: "status" }, parts));
    }
    down();
  }
  Site.run = run;

  /* ---------- typing ---------- */
  form.addEventListener("submit", (e) => { e.preventDefault(); const line = input.value; input.value = ""; run(line); });
  input.addEventListener("keydown", (e) => {
    if (e.key === "ArrowUp" || e.key === "ArrowDown") {
      if (!history.length) return;
      e.preventDefault();
      place = Math.max(0, Math.min(history.length, place + (e.key === "ArrowUp" ? -1 : 1)));
      input.value = history[place] || "";
    } else if (e.key === "Tab" && input.value.trim() && !e.shiftKey) {
      const words = input.value.trimStart().split(/\s+/), last = words.pop().toLowerCase();
      const pool = !words.length ? Object.keys(COMMANDS) : words[0] === "open" ? projects.map((p) => p.id) : words[0] === "theme" ? ["cyan", "green", "amber"] : shown.map((id) => files[id]);
      const hits = pool.filter((w) => w.startsWith(last));
      if (!hits.length) return;
      e.preventDefault();
      if (hits.length === 1) input.value = [...words, hits[0]].join(" ") + " ";
      else { log.append(prompt(input.value), h("div", { class: "res on" }, h("p", { class: "dim" }, hits.join("   ")))); down(); }
    } else if (e.key.toLowerCase() === "l" && e.ctrlKey) {
      e.preventDefault();
      log.replaceChildren();
    }
  });
  const mode = document.getElementById("status-mode");
  input.addEventListener("focus", () => { finish(); mode.textContent = "INSERT"; mode.classList.add("insert"); });
  input.addEventListener("blur", () => { mode.textContent = "NORMAL"; mode.classList.remove("insert"); });
  body.addEventListener("click", (e) => {
    if (!e.target.closest("a, button, input") && !String(getSelection())) input.focus({ preventScroll: true });
  });

  /* The shortcuts under the terminal type themselves in, then run. */
  let busy = false;
  async function demo(command) {
    if (busy) return;
    busy = true;
    finish();
    const line = prompt("");
    line.classList.add("typing");
    log.append(line);
    down();
    await Site.type(line.lastChild, command, 34);
    line.remove();
    run(command);
    busy = false;
  }
  const themeButton = h("button", { type: "button", onclick: () => demo(themeButton.textContent) });
  const nameTheme = () => { themeButton.textContent = document.documentElement.dataset.theme === "amber" ? "theme cyan" : "theme amber"; };
  document.addEventListener("themechange", nameTheme);
  nameTheme();
  document.getElementById("term-try").append(...["help", "projects", "experience", "skills", "contact"].map((c) =>
    h("button", { type: "button", onclick: () => demo(c) }, c)), themeButton);

  /* ---------- the opening ---------- */
  document.getElementById("home-ls").append(...shown.map((id) => jump(id)));
  document.getElementById("name").replaceChildren(...profile.name.split("\n").flatMap((part, n) => (n ? [h("br"), part.trim()] : [part.trim()])));
  roleLine.textContent = profile.roles[0] || "";

  let fast = false;
  const finish = () => { fast = true; };
  addEventListener("wheel", finish, { once: true, passive: true });
  addEventListener("touchmove", finish, { once: true, passive: true });

  (async function opening() {
    await Promise.race([document.fonts.ready, Site.sleep(900)]);
    for (const line of [...log.children]) {
      line.classList.add("on");
      if (!line.matches(".cmd") || fast || Site.reduced) continue;
      const text = line.querySelector("span"), command = text.textContent;
      text.textContent = "";
      line.classList.add("typing");
      await Site.sleep(fast ? 0 : 180);
      await Site.type(text, command, 46, () => fast);
      line.classList.remove("typing");
      await Site.sleep(fast ? 0 : 130);
    }
    rotateRoles();
  })();

  /* The role line retypes itself with the next role while it's on screen. */
  async function rotateRoles() {
    if (Site.reduced || profile.roles.length < 2) return;
    const line = roleLine.parentElement;
    let seen = true;
    new IntersectionObserver(([e]) => { seen = e.isIntersecting; }).observe(line);
    for (let n = 1; ; n++) {
      await Site.sleep(n % profile.roles.length === 1 ? 4200 : 2600);
      if (!line.isConnected) return;
      if (document.hidden || !seen) { n--; continue; }
      line.classList.add("typing");
      for (let text = roleLine.textContent; text; text = text.slice(0, -1)) { roleLine.textContent = text; await Site.sleep(16); }
      await Site.type(roleLine, profile.roles[n % profile.roles.length], 42);
      line.classList.remove("typing");
    }
  }

  /* ---------- buttons under the terminal ---------- */
  document.getElementById("home-actions").append(...[
    h("a", { class: "btn btn-main", href: "#projects" }, "See my projects"),
    profile.cv && link(profile.cv, "Download my CV", { class: "btn", download: Site.cvName(profile) }),
    h("a", { class: "btn", href: "#contact" }, "Contact me"),
    profile.available && h("p", { class: "home-status" }, profile.availableText),
  ].filter(Boolean));
};
