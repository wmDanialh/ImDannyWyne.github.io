/* main.js: loads the data files, then starts everything */
(async function () {
  const FILES = ["site", "profile", "projects", "experience", "skills", "certificates", "education"];
  const NAMES = { about: "About", projects: "Projects", experience: "Experience", skills: "Skills", certs: "Certificates", education: "Education", contact: "Contact" };
  const PATHS = { home: "~", about: "~/about.md", projects: "~/projects", experience: "~/experience.log", skills: "~/skills.yml", certs: "~/certs", education: "~/education.log", contact: "~/contact" };
  const main = document.getElementById("main");
  const { h } = Site;

  /* ---------- colours chosen with the terminal's "theme" command ---------- */
  Site.setTheme = function (name) {
    document.documentElement.dataset.theme = name;
    try { localStorage.setItem("theme", name); } catch {}
    Site.recolour();
    document.dispatchEvent(new Event("themechange"));
  };
  try { const saved = localStorage.getItem("theme"); if (saved && saved !== "cyan") Site.setTheme(saved); } catch {}

  /* ---------- data ---------- */
  let data = window.SITE_DATA;      // the editor's Preview passes the data in directly
  if (!data) {
    try {
      const parts = await Promise.all(FILES.map(async (name) => {
        const reply = await fetch(`data/${name}.json`, { cache: "no-cache" });
        if (!reply.ok) throw new Error(`data/${name}.json: ${reply.status}`);
        return [name, await reply.json()];
      }));
      data = Object.fromEntries(parts);
    } catch (error) {
      console.error(error);
      document.querySelectorAll(".section, .status, .term-form, .term-try, .term-tip, .ls").forEach((el) => el.remove());
      const lines = document.querySelectorAll("#term-log > *");
      lines.forEach((el) => el.classList.add("on"));
      lines[lines.length - 1].replaceWith(h("p", { class: "bad on" }, location.protocol === "file:"
        ? "Opened as a file, so the browser won't let this page read its data. Open editor.html and press Preview, or use Live Server in VS Code."
        : "The page couldn't load its content. Refresh to try again."));
      return;
    }
  }

  /* ---------- sections, in the order set in data/site.json ---------- */
  const isEmpty = { projects: "projects", experience: "experience", skills: "skills", certs: "certificates", education: "education" };
  data.site.sections = data.site.sections.filter((s) => NAMES[s.id]).map((s) => ({ ...s, show: s.show && !(isEmpty[s.id] && !data[isEmpty[s.id]].length) }));
  const tabs = document.getElementById("tabs");
  for (const { id, show } of data.site.sections) {
    const section = document.getElementById(id);
    main.append(section);
    section.hidden = !show;
    if (!show) continue;
    Site.sections[id](section.querySelector(".out"), data);
    tabs.append(h("a", { href: "#" + id }, NAMES[id]));
  }
  Site.startTerminal(data);

  if (data.profile.cv) document.getElementById("topbar-cv").append(Site.link(data.profile.cv, "Download CV", { download: Site.cvName(data.profile) }));
  document.getElementById("colophon").textContent = `© ${new Date().getFullYear()} ${data.profile.nickname}. Built with HTML, CSS and JavaScript.`;

  /* ---------- the command beside each title types itself when you reach it ---------- */
  Site.typeCommand = async function (line, command) {
    const text = h("span", {});
    line.dataset.typed = "yes";
    line.replaceChildren(h("b", {}, "danny@dev"), ":", h("i", {}, "~"), "$ ", text);
    line.classList.add("typing");
    await Site.type(text, command, 34);
    if (text.isConnected) line.classList.remove("typing");
  };
  for (const line of document.querySelectorAll(".head .cmd")) Site.whenSeen(line, () => { if (!line.dataset.typed) Site.typeCommand(line, line.dataset.cmd); });

  /* ---------- active tab and status bar ---------- */
  const path = document.getElementById("status-path"), pos = document.getElementById("status-pos"), time = document.getElementById("status-time");
  const watcher = new IntersectionObserver((entries) => {
    for (const { isIntersecting, target } of entries) {
      if (!isIntersecting) continue;
      path.textContent = PATHS[target.id];
      for (const tab of tabs.children) {
        const active = tab.hash === "#" + target.id;
        active ? tab.setAttribute("aria-current", "true") : tab.removeAttribute("aria-current");
        if (active) tabs.scrollTo({ left: tab.offsetLeft - tabs.offsetLeft - 40, behavior: Site.reduced ? "auto" : "smooth" });
      }
    }
  }, { rootMargin: "-40% 0px -55% 0px" });
  document.querySelectorAll("main > section").forEach((s) => watcher.observe(s));

  const onScroll = () => {
    const room = document.documentElement.scrollHeight - innerHeight;
    pos.textContent = Math.round((room > 0 ? scrollY / room : 0) * 100) + "%";
  };
  addEventListener("scroll", onScroll, { passive: true });
  onScroll();

  const clock = () => { time.textContent = new Date().toLocaleTimeString("en-GB", { timeZone: "Asia/Kuala_Lumpur", hour: "2-digit", minute: "2-digit" }) + " in Malaysia"; };
  clock();
  setInterval(clock, 10000);

  if (Site.startCounter) Site.startCounter();   // missing when an ad blocker stops views.js
  if (location.hash.length > 1) document.getElementById(location.hash.slice(1))?.scrollIntoView();
})();
