/* background.js: the moving circuit behind the page, and the glow that follows the mouse */
(function () {
  const canvas = document.getElementById("circuit");
  const ctx = canvas.getContext("2d");
  const NODES = 55;      // how many dots (phones get fewer, so the text stays easy to read)
  const REACH = 160;     // how close two dots must be to connect
  const SPEED = 0.35;    // how fast they drift

  let width, height, nodes = [], colour = "0, 212, 255";
  const random = (min, max) => min + Math.random() * (max - min);

  function resize() {
    const grew = innerWidth !== width;
    const scale = Math.min(devicePixelRatio || 1, 2);
    width = innerWidth;
    height = innerHeight;
    canvas.width = width * scale;
    canvas.height = height * scale;
    ctx.setTransform(scale, 0, 0, scale, 0, 0);
    // Phones change the height while you scroll, so only a new width scatters the dots again.
    if (grew) nodes = Array.from({ length: width < 720 ? 30 : NODES }, () => ({
      x: random(0, width), y: random(0, height), dx: random(-SPEED, SPEED), dy: random(-SPEED, SPEED), r: random(1.5, 3.5),
    }));
    if (Site.reduced) draw();
  }

  function draw() {
    ctx.clearRect(0, 0, width, height);
    ctx.lineWidth = 0.8;
    for (let i = 0; i < nodes.length; i++) {
      for (let j = i + 1; j < nodes.length; j++) {
        const a = nodes[i], b = nodes[j];
        const distance = Math.hypot(a.x - b.x, a.y - b.y);
        if (distance > REACH) continue;
        ctx.strokeStyle = `rgba(${colour}, ${(1 - distance / REACH) * 0.18})`;
        ctx.beginPath();
        ctx.moveTo(a.x, a.y);
        ctx.lineTo(b.x, b.y);
        ctx.stroke();
      }
    }
    ctx.fillStyle = `rgba(${colour}, 0.45)`;
    for (const n of nodes) {
      ctx.beginPath();
      ctx.arc(n.x, n.y, n.r, 0, Math.PI * 2);
      ctx.fill();
    }
  }

  function step() {
    if (!document.hidden) {
      for (const n of nodes) {
        n.x += n.dx;
        n.y += n.dy;
        if (n.x < 0 || n.x > width) n.dx *= -1;
        if (n.y < 0 || n.y > height) n.dy *= -1;
      }
      draw();
    }
    requestAnimationFrame(step);
  }

  /* The terminal's "theme" command calls this after changing the colours. */
  Site.recolour = function () {
    colour = getComputedStyle(document.documentElement).getPropertyValue("--circuit").trim() || colour;
    draw();
  };

  resize();
  Site.recolour();
  addEventListener("resize", resize);
  if (!Site.reduced) requestAnimationFrame(step);

  const glow = document.getElementById("glow");
  if (matchMedia("(pointer: fine)").matches) {
    addEventListener("pointermove", (e) => { glow.style.transform = `translate(${e.clientX}px, ${e.clientY}px)`; }, { passive: true });
  }
})();
