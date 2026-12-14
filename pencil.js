//CREDIT: AI (Claude) was used to help build this pencil drawing effect from my own design direction (inspired by eranamjoshi.com/about). The workings of the code were reviewed and understood, and every part is commented. Please reach out to lgarciabononad@fordham.edu if this use went beyond accepted expectations.//

/* =========================================================
   PENCIL: WRITE ON THE NOTEBOOK PAGE
   The cursor is a pencil (style.css). Pressing the mouse button
   and moving draws a thin graphite line on the page, behind the
   text, like pressing a pencil on paper. Just moving the mouse
   doesn't draw. A few seconds after you stop, the marks fade away.
   A handwritten note on the first screen says this.

   How it works:
   1. A <canvas> the size of the whole page sits behind everything
      (it scrolls with the page, like writing on paper).
   2. While the button is held down, every mouse move adds a
      smooth curve from the last point.
   3. A loop checks how long you've been still; after FADE_DELAY,
      it erases the drawing little by little until it's gone.
   Phones and tablets (touch): no drawing, so scrolling stays normal.
   ========================================================= */

const PENCIL_COLOR = 'rgba(45, 45, 45, 0.8)';   // graphite gray
const PENCIL_WIDTH = 1.8;                        // line thickness in pixels
const FADE_DELAY = 3;                            // seconds still before fading starts
const FADE_TIME = 1.2;                           // seconds the fade takes

// Only on screens with a mouse or trackpad ("fine" pointer)
const hasMouse = window.matchMedia('(pointer: fine)').matches;

if (hasMouse) {
  // 1. THE CANVAS (made here, so the HTML stays clean)
  const canvas = document.createElement('canvas');
  canvas.className = 'pencil-canvas';
  canvas.setAttribute('aria-hidden', 'true');   // decoration only
  document.body.prepend(canvas);
  const ctx = canvas.getContext('2d');

  // Sharp on Retina screens, but capped at 2x so a long page stays light
  const ratio = Math.min(window.devicePixelRatio || 1, 2);

  let last = null;        // the last mouse point
  let mid = null;         // halfway point, so the curves join smoothly
  let lastMove = 0;       // when the mouse last moved
  let hasMarks = false;   // is anything drawn right now?
  let fading = 0;         // how far into the fade we are (seconds)
  let prevTime = 0;
  let pressing = false;   // is the mouse button held down on the page?

  // Size the canvas to the WHOLE page (not just the screen).
  // Resizing a canvas wipes it, so only do it when the size really changed.
  function fitCanvas() {
    const width = document.documentElement.clientWidth;
    // the page height = where the content (<main>) ends. (Not scrollHeight:
    // that would count this canvas too, so the canvas could never shrink.)
    const main = document.querySelector('main');
    const height = Math.ceil(main.getBoundingClientRect().bottom + window.scrollY);
    if (canvas.width === Math.round(width * ratio) && canvas.height === Math.round(height * ratio)) return;
    canvas.width = Math.round(width * ratio);
    canvas.height = Math.round(height * ratio);
    canvas.style.width = width + 'px';
    canvas.style.height = height + 'px';
    ctx.setTransform(ratio, 0, 0, ratio, 0, 0);   // draw in normal page pixels
    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';
    hasMarks = false;
  }
  fitCanvas();
  new ResizeObserver(fitCanvas).observe(document.querySelector('main'));   // the page grew or shrank

  // 2. DRAW: a smooth curve from the last point to this one
  function drawTo(x, y) {
    if (!last) {            // first point: nothing to connect yet
      last = [x, y];
      mid = [x, y];
      return;
    }
    const midX = (last[0] + x) / 2;
    const midY = (last[1] + y) / 2;
    ctx.strokeStyle = PENCIL_COLOR;
    ctx.lineWidth = PENCIL_WIDTH;
    ctx.beginPath();
    ctx.moveTo(mid[0], mid[1]);
    ctx.quadraticCurveTo(last[0], last[1], midX, midY);   // curves through the last point
    ctx.stroke();
    mid = [midX, midY];
    last = [x, y];
    hasMarks = true;
  }

  // PRESS: the pencil touches the paper
  window.addEventListener('pointerdown', (event) => {
    if (event.pointerType === 'touch' || event.button !== 0) return;   // left button only, no fingers
    if (event.target.closest('#work')) return;                        // no drawing on Work
    // stop the browser from selecting text while you draw,
    // but not on links, buttons and videos, so they still work normally
    if (!event.target.closest('a, button, video, input, textarea, select, label')) {
      event.preventDefault();
    }
    pressing = true;
    liftPencil();                       // start a new line (no jump from the last one)
    lastMove = performance.now();
    fading = 0;
    drawTo(event.clientX + window.scrollX, event.clientY + window.scrollY);   // the first point
  });

  // LIFT: the button is released (or the browser cancels the press)
  function release() {
    pressing = false;
    liftPencil();
  }
  window.addEventListener('pointerup', release);
  window.addEventListener('pointercancel', release);

  // no dragging pictures or videos around while drawing
  window.addEventListener('dragstart', (event) => {
    if (pressing) event.preventDefault();
  });

  window.addEventListener('pointermove', (event) => {
    if (event.pointerType === 'touch') return;   // no drawing with fingers
    // only draw while the left button is held down ("buttons & 1" = left button pressed)
    if (!pressing || !(event.buttons & 1)) {
      if (pressing) release();                   // the button was let go outside the window
      return;
    }
    if (event.target.closest('#work')) {          // over the Work section: no pencil, no drawing
      liftPencil();
      return;
    }
    lastMove = performance.now();
    fading = 0;
    // getCoalescedEvents = the extra in-between points of a fast move (smoother lines)
    const points = event.getCoalescedEvents ? event.getCoalescedEvents() : [];
    (points.length ? points : [event]).forEach((p) => {
      drawTo(p.clientX + window.scrollX, p.clientY + window.scrollY);   // page position
    });
  }, { passive: true });

  // Lift the pencil when the mouse leaves the window or the page scrolls
  // (so it doesn't draw a long jump line)
  function liftPencil() {
    last = null;
    mid = null;
  }
  document.addEventListener('mouseleave', liftPencil);
  window.addEventListener('blur', liftPencil);
  window.addEventListener('scroll', liftPencil, { passive: true });

  // 3. FADE: after FADE_DELAY seconds of stillness, erase bit by bit
  function loop(now) {
    const step = prevTime ? Math.min(0.05, (now - prevTime) / 1000) : 0;   // seconds since last frame
    prevTime = now;
    const still = (now - lastMove) / 1000;

    if (hasMarks && still >= FADE_DELAY) {
      fading += step;
      if (fading >= FADE_TIME) {
        ctx.clearRect(0, 0, canvas.width, canvas.height);   // fully gone
        hasMarks = false;
        fading = 0;
      } else if (step > 0) {
        // "destination-out" = painting ERASES; a see-through layer erases a little
        const amount = Math.min(1, step / (FADE_TIME - fading + step));
        ctx.globalCompositeOperation = 'destination-out';
        ctx.fillStyle = 'rgba(0, 0, 0, ' + amount + ')';
        ctx.fillRect(0, 0, canvas.width, canvas.height);
        ctx.globalCompositeOperation = 'source-over';
      }
    }
    requestAnimationFrame(loop);
  }
  requestAnimationFrame(loop);

  // 4. THE NOTE: a handwritten "press and drag to write" with a little
  //    pencil squiggle, in the bottom-right corner of the first screen.
  //    Made here, so it only appears where the pencil works (mouse or trackpad).
  const landing = document.querySelector('.landing');
  if (landing) {
    const note = document.createElement('p');
    note.className = 'pencil-note';
    note.setAttribute('aria-hidden', 'true');   // decoration: the pencil is a visual extra
    note.innerHTML =
      // the squiggle: a short pen line that loops once, like a pencil test on paper
      '<svg class="pencil-squiggle" viewBox="0 0 60 24" aria-hidden="true">' +
        '<path d="M2 16 C 9 4, 15 4, 18 12 S 24 22, 30 13 C 34 6, 40 6, 41 12 C 42 18, 36 19, 37 13 C 38 7, 48 8, 58 11"/>' +
      '</svg>' +
      '<span>press and drag to write</span>';
    landing.append(note);
  }
}
