# Danny Wyne's portfolio

The code behind [portfolio.dannywyne.com](https://portfolio.dannywyne.com/). Plain HTML, CSS and JavaScript, hosted on GitHub Pages. There is nothing to install or build.

## Change the content

1. Open `editor.html` in Chrome or Edge and choose this folder.
2. Edit your profile, projects, jobs, skills, certificates, education or CV.
3. Press **Preview** to check it, then **Save**.
4. Commit and push. The live site updates a minute or two later.

New items start as drafts. A draft stays on your computer until you switch it to **On the site**.

`editor.html` and `data/drafts.json` are in `.gitignore`, so they stay on your computer. Copy them yourself if you move to a new one.

## Where everything is

```text
index.html               The page skeleton: sections, titles and the commands beside them
editor.html              The content editor (not uploaded)
data/                    All the content, one file per section. The editor writes these.
assets/
  css/theme.css          Colours, fonts and sizes
  css/terminal.css       The terminal
  css/page.css           Background, top bar, status bar and the sections
  js/main.js             Loads the data and starts everything
  js/sections.js         Draws each section
  js/terminal.js         The terminal and its commands
  js/background.js       The moving circuit
  js/views.js            The view counter (ad blockers stop files named counter.js)
  js/helpers.js          Small tools the other scripts share
  images/                profile, projects, badges, education, share.png
  files/                 cv, apk
```

| I want to change | Open |
| --- | --- |
| Text, pictures, CV, section order | `editor.html` |
| Colours or fonts | `assets/css/theme.css` |
| What the terminal understands | `COMMANDS` in `assets/js/terminal.js` |
| How a section is laid out | that section's function in `assets/js/sections.js`, and its part of `assets/css/page.css` |
| Speed or number of dots in the background | the top of `assets/js/background.js` |
| The picture shown when the link is shared | `assets/images/share.png` (1200 × 630) |

After changing a CSS or JS file, raise its `?v=` number in `index.html` (for example `page.css?v=1` to `page.css?v=2`). Otherwise visitors can keep seeing the old one for up to four hours.

## Preview the whole site on your computer

Use Live Server in VS Code: right-click `index.html` and choose **Open with Live Server**. Opening `index.html` by double-clicking doesn't work, because browsers don't let a page opened as a file read the data folder.

## The view counter

GitHub Pages can't count visits, so the counter uses [Abacus](https://abacus.jasoncameron.dev), a free counting service. Each visit to the live site adds one. It starts from the 62 views the old counter had recorded.
