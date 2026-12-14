//CREDIT: AI (Claude) was used to help build this photo animation from my own design direction. The workings of the code were reviewed and understood, and every part is commented. Please reach out to lgarciabononad@fordham.edu if this use went beyond accepted expectations.//

/* =========================================================
   ABOUT PAGE: SCRATCH THE PHOTO
   You press and drag on the photo (mouse or finger) and the
   next photo appears wherever you scratch, like a scratch card.
   Once most of it is uncovered, the rest fades in, the photo
   swings on its pin, and the next photo is waiting underneath.

   The doodled words choose WHICH photo is underneath.
   (Keyboard users: pressing Enter on a word swaps right away.)

   How the scratching works:
   1. A hidden "mask" canvas collects your scratch lines.
   2. The visible canvas draws the mask, then paints the next
      photo ONLY where the mask has lines
      (globalCompositeOperation = "source-in").
   ========================================================= */

// Grab everything we need from the page
const card = document.querySelector('#pin-card');
const frame = document.querySelector('#portrait-frame');
const photo = document.querySelector('#portrait');
const canvas = document.querySelector('#scratch-canvas');
const hint = document.querySelector('#about-hint');
const hintArrow = document.querySelector('#about-hint-arrow');
const hintText = document.querySelector('#about-hint-text');
const textBlock = document.querySelector('.about-text');   // the word note sits above it
const photoWords = [...document.querySelectorAll('.photo-word')];   // [...] = a real list
const ctx = canvas.getContext('2d');

// The hidden mask canvas (never added to the page)
const mask = document.createElement('canvas');
const maskCtx = mask.getContext('2d');

// A tiny canvas used to measure how much has been scratched
const probe = document.createElement('canvas');
probe.width = 40;
probe.height = 50;
const probeCtx = probe.getContext('2d', { willReadFrequently: true });

// People who ask their computer for less motion: no swinging
const reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

const BRUSH = 0.07;        // scratch line thickness, as a share of the photo's width
const REVEAL_AT = 0.4;     // once 40% is scratched, the rest fades in
const SVG_NS = 'http://www.w3.org/2000/svg';

let currentWord = photoWords[0];   // whose photo is showing
let nextWord = photoWords[1];      // whose photo is hiding underneath
let scratching = false;            // is the mouse/finger down on the photo?
let lastPoint = null;              // where the last bit of scratch ended
let strokeCount = 0;
let finishing = false;             // true while the last bit fades in


/* ---------------------------------------------------------
   1. PRELOAD every photo, so scratching never waits for one
   --------------------------------------------------------- */
const loadedPhotos = {};
photoWords.forEach((word) => {
  const img = new Image();
  img.src = word.dataset.photo;
  loadedPhotos[word.dataset.photo] = img;
});


/* ---------------------------------------------------------
   2. CANVAS SIZE
   The canvases match the photo in real screen pixels
   (devicePixelRatio = 2 on Retina screens, so it stays sharp).
   If the size changed (window resized), the scratch restarts.
   --------------------------------------------------------- */
function fitCanvases() {
  const ratio = window.devicePixelRatio || 1;
  const width = Math.round(frame.clientWidth * ratio);
  const height = Math.round(frame.clientHeight * ratio);
  if (canvas.width !== width || canvas.height !== height) {
    canvas.width = mask.width = width;
    canvas.height = mask.height = height;
    strokeCount = 0;
  }
}

function clearScratch() {
  maskCtx.clearRect(0, 0, mask.width, mask.height);
  ctx.clearRect(0, 0, canvas.width, canvas.height);
  strokeCount = 0;
}


/* ---------------------------------------------------------
   3. PAINT: the next photo, only where you've scratched
   --------------------------------------------------------- */
function paint() {
  const img = loadedPhotos[nextWord.dataset.photo];
  if (!img.complete) return;   // not loaded yet: it will show on the next scratch

  ctx.globalCompositeOperation = 'source-over';
  ctx.globalAlpha = 1;
  ctx.clearRect(0, 0, canvas.width, canvas.height);
  ctx.drawImage(mask, 0, 0);                       // your scratch lines
  ctx.globalCompositeOperation = 'source-in';      // keep the photo only inside them
  ctx.drawImage(img, 0, 0, canvas.width, canvas.height);
}


/* ---------------------------------------------------------
   4. SCRATCHING with the mouse or a finger
   "pointer" events work for both.
   --------------------------------------------------------- */

// where the pointer is, in canvas pixels
function pointFrom(event) {
  const box = canvas.getBoundingClientRect();
  return {
    x: (event.clientX - box.left) * (canvas.width / box.width),
    y: (event.clientY - box.top) * (canvas.height / box.height)
  };
}

// draw one bit of scratch line, from a to b
function scratchLine(a, b) {
  maskCtx.lineWidth = canvas.width * BRUSH;
  maskCtx.lineCap = 'round';      // round ends, like a marker
  maskCtx.lineJoin = 'round';
  maskCtx.beginPath();
  maskCtx.moveTo(a.x, a.y);
  maskCtx.lineTo(b.x, b.y);
  maskCtx.stroke();
  paint();

  // every few lines, check how much is uncovered
  strokeCount++;
  if (strokeCount % 6 === 0) checkProgress();
}

canvas.addEventListener('pointerdown', (event) => {
  if (finishing) return;
  event.preventDefault();                      // don't select text or drag the image
  fitCanvases();
  scratching = true;
  canvas.setPointerCapture(event.pointerId);   // keep scratching even if you slip off the edge
  lastPoint = pointFrom(event);
  scratchLine(lastPoint, lastPoint);           // a dot where you pressed
});

canvas.addEventListener('pointermove', (event) => {
  if (!scratching || finishing) return;
  const point = pointFrom(event);
  scratchLine(lastPoint, point);
  lastPoint = point;
});

function stopScratching() {
  if (!scratching) return;
  scratching = false;
  checkProgress();
}
canvas.addEventListener('pointerup', stopScratching);
canvas.addEventListener('pointercancel', stopScratching);   // e.g. the phone decided to scroll


/* ---------------------------------------------------------
   5. HOW MUCH IS SCRATCHED?
   Shrink the mask onto the tiny 40×50 canvas and count the
   pixels that have scratch on them.
   --------------------------------------------------------- */
function checkProgress() {
  if (finishing || !mask.width) return;
  probeCtx.clearRect(0, 0, probe.width, probe.height);
  probeCtx.drawImage(mask, 0, 0, probe.width, probe.height);
  const pixels = probeCtx.getImageData(0, 0, probe.width, probe.height).data;

  let scratched = 0;
  for (let i = 3; i < pixels.length; i += 4) {   // every 4th value is the transparency
    if (pixels[i] > 128) scratched++;
  }

  if (scratched / (probe.width * probe.height) >= REVEAL_AT) {
    revealRest();
  }
}


/* ---------------------------------------------------------
   6. REVEAL THE REST: fade in what's still covered,
      then make it the real photo
   --------------------------------------------------------- */
function revealRest() {
  finishing = true;
  scratching = false;
  const img = loadedPhotos[nextWord.dataset.photo];
  const start = performance.now();

  function step(now) {
    const t = Math.min(1, (now - start) / 350);   // 350ms fade
    paint();
    ctx.globalCompositeOperation = 'source-over';
    ctx.globalAlpha = t;                          // the full photo, more and more visible
    ctx.drawImage(img, 0, 0, canvas.width, canvas.height);
    ctx.globalAlpha = 1;

    if (t < 1) {
      requestAnimationFrame(step);
    } else {
      showPhoto(nextWord);
      finishing = false;
    }
  }
  requestAnimationFrame(step);
}


/* ---------------------------------------------------------
   7. SHOW A PHOTO for real (the <img>)
   --------------------------------------------------------- */
function showPhoto(word) {
  photo.src = word.dataset.photo;
  photo.alt = word.dataset.alt;   // screen readers describe the new photo
  currentWord = word;

  // aria-pressed="true" on the word whose photo is showing (underlined in CSS)
  photoWords.forEach((w) => {
    w.setAttribute('aria-pressed', w === word ? 'true' : 'false');
  });

  // the next photo waiting underneath = the next word in the text (back to the first after the last)
  const after = photoWords[(photoWords.indexOf(word) + 1) % photoWords.length];
  setNext(after, false);

  swing();
  hint.classList.add('done');   // the note fades out once you've got it
}


/* ---------------------------------------------------------
   8. CHOOSE THE PHOTO UNDERNEATH
   picked = true when you clicked the word yourself
   (class "queued", in case you want to style it later).
   --------------------------------------------------------- */
function setNext(word, picked) {
  nextWord = word;
  photoWords.forEach((w) => w.classList.toggle('queued', picked && w === word));
  clearScratch();   // start a fresh scratch for the new photo
}


/* ---------------------------------------------------------
   9. SWING on the pin (restart the CSS animation)
   --------------------------------------------------------- */
function swing() {
  if (reduceMotion) return;
  card.classList.remove('swing');
  void card.offsetWidth;          // makes the browser notice, so the animation can play again
  card.classList.add('swing');
}


/* ---------------------------------------------------------
   10. CLICKING A WORD
   Mouse/finger: that word's photo goes underneath, and the
   note comes back to say "now scratch me!".
   Keyboard (event.detail is 0) or reduced motion: swap right away.
   --------------------------------------------------------- */
photoWords.forEach((word) => {
  word.addEventListener('click', (event) => {
    wordHint.classList.add('done');   // you found the words: the word note fades out
    drawWordDoodle(word, true);       // the pen redraws the doodle, so the click feels noticed
    if (word === currentWord || finishing) return;

    if (event.detail === 0 || reduceMotion) {
      showPhoto(word);
      return;
    }

    setNext(word, true);
    hintText.textContent = 'now scratch me!';
    hint.classList.remove('done');
    drawShape(hintArrow, 'arrow', true, 600);
  });
});


/* ---------------------------------------------------------
   11. PEN DOODLES (same as the home page)
   Every doodle is a list of pen strokes, built at its exact
   size in pixels, with tiny random wobbles so it looks hand-drawn.
   --------------------------------------------------------- */

// A random number between min and max
function wobble(min, max) {
  return min + Math.random() * (max - min);
}

// A slightly wavy straight line from (x1,y1) to (x2,y2)
function sketchLine(x1, y1, x2, y2) {
  return 'M' + x1 + ' ' + y1 +
    ' Q' + ((x1 + x2) / 2 + wobble(-1, 1)) + ' ' + ((y1 + y2) / 2 + wobble(-1.5, 1.5)) +
    ' ' + x2 + ' ' + y2;
}

const SHAPES = {
  // a loose circle around the word
  circle(w, h) {
    return ['M' + w * 0.12 + ' ' + h * 0.2 +
      ' C' + w * 0.3 + ' ' + (-h * 0.02) + ', ' + w * 0.85 + ' 0, ' + w * 0.96 + ' ' + h * 0.35 +
      ' C' + w * 1.03 + ' ' + h * 0.7 + ', ' + w * 0.75 + ' ' + h * 0.98 + ', ' + w * 0.45 + ' ' + h * 0.96 +
      ' C' + w * 0.15 + ' ' + h * 0.94 + ', ' + w * 0.01 + ' ' + h * 0.75 + ', ' + w * 0.04 + ' ' + h * 0.47 +
      ' C' + w * 0.07 + ' ' + h * 0.22 + ', ' + w * 0.3 + ' ' + h * 0.1 + ', ' + w * 0.55 + ' ' + h * 0.12];
  },
  // a wavy underline
  wave(w, h) {
    let d = 'M0 ' + h / 2;
    const n = Math.max(3, Math.round(w / 28));   // number of waves depends on the width
    for (let i = 0; i < n; i++) {
      const x1 = (w / n) * (i + 0.5), x2 = (w / n) * (i + 1);
      d += ' Q' + x1 + ' ' + (i % 2 ? h : 0) + ' ' + x2 + ' ' + h / 2;
    }
    return [d];
  },
  // a pointy zigzag underline
  zigzag(w, h) {
    let d = 'M0 ' + h * 0.7;
    const n = Math.max(4, Math.round(w / 14));
    for (let i = 1; i <= n; i++) {
      d += ' L' + (w / n) * i + ' ' + (i % 2 ? h * 0.15 : h * 0.85);
    }
    return [d];
  },
  // two underlines
  double(w, h) {
    return [sketchLine(0, h * 0.3, w, h * 0.25), sketchLine(w * 0.06, h * 0.85, w * 0.97, h * 0.8)];
  },
  // cursive loops, like a pen doodling along
  loops(w, h) {
    let d = 'M0 ' + h * 0.75;
    const n = Math.max(3, Math.round(w / 34));
    const step = w / n;
    for (let i = 0; i < n; i++) {
      const x = step * i;
      d += ' C' + (x + step * 0.7) + ' ' + h * 0.9 + ', ' + (x + step * 0.9) + ' ' + (-h * 0.1) +
           ', ' + (x + step * 0.55) + ' ' + h * 0.1 +
           ' C' + (x + step * 0.25) + ' ' + h * 0.3 + ', ' + (x + step * 0.6) + ' ' + h * 0.95 +
           ', ' + (x + step) + ' ' + h * 0.75;
    }
    return [d];
  },
  // the loopy "click here" arrow
  arrow(w, h) {
    return [
      'M2 ' + h * 0.3 +
        ' C' + w * 0.35 + ' 0, ' + w * 0.6 + ' ' + h * 0.15 + ', ' + w * 0.5 + ' ' + h * 0.45 +
        ' C' + w * 0.42 + ' ' + h * 0.7 + ', ' + w * 0.25 + ' ' + h * 0.45 + ', ' + w * 0.48 + ' ' + h * 0.38 +
        ' C' + w * 0.72 + ' ' + h * 0.32 + ', ' + w * 0.86 + ' ' + h * 0.6 + ', ' + w * 0.94 + ' ' + (h - 2),
      'M' + w * 0.74 + ' ' + (h * 0.86) + ' L' + w * 0.95 + ' ' + (h - 1) + ' L' + w * 0.98 + ' ' + h * 0.68
    ];
  }
};

// Draw a shape into an <svg> at its exact size.
// animate = true: the "pen drawing" effect, starting after "delay" ms.
function drawShape(svg, shape, animate, delay) {
  const box = svg.getBoundingClientRect();
  const w = box.width, h = box.height;
  if (!w || !h) return;

  svg.setAttribute('viewBox', '0 0 ' + w + ' ' + h);
  svg.innerHTML = '';   // remove old strokes (when redrawing)

  SHAPES[shape](w, h).forEach((d, i) => {
    const path = document.createElementNS(SVG_NS, 'path');
    path.setAttribute('d', d);
    svg.append(path);

    // pen trick: the line is one long dash, pushed out of sight, then slid back in
    const length = path.getTotalLength();
    path.style.strokeDasharray = length + 1;
    if (animate && !reduceMotion) {
      path.style.strokeDashoffset = length + 1;
      path.getBoundingClientRect();   // let the browser register the hidden state
      path.style.transition = 'stroke-dashoffset 600ms ease-out ' + (delay + i * 150) + 'ms';
      requestAnimationFrame(() => { path.style.strokeDashoffset = 0; });
    }
  });
}

// The doodle on a word: an <svg class="doodle"> inside the button.
// "circle" goes around the word, the others underneath (classes from style.css).
function drawWordDoodle(word, animate, delay = 0) {
  let svg = word.querySelector('.doodle');
  if (!svg) {
    svg = document.createElementNS(SVG_NS, 'svg');
    svg.setAttribute('class', 'doodle ' + (word.dataset.doodle === 'circle' ? 'around' : 'under'));
    svg.setAttribute('aria-hidden', 'true');
    word.append(svg);
  }
  drawShape(svg, word.dataset.doodle, animate, delay);
}


/* ---------------------------------------------------------
   12. THE WORD NOTE: "(click a word to pick a photo)"
   Made here and placed above the text; it bounces (style.css).
   aria-hidden: screen readers skip it (the words are already buttons).
   --------------------------------------------------------- */
const wordHint = document.createElement('span');
wordHint.className = 'word-hint';
wordHint.setAttribute('aria-hidden', 'true');
const wordHintText = document.createElement('span');
wordHintText.textContent = '(click a word to pick a photo)';
wordHint.append(wordHintText);
textBlock.append(wordHint);


/* ---------------------------------------------------------
   DOODLE SHADOW
   A wobbly pen outline the size of the photo, filled with
   diagonal hatch lines (only the part peeking out from behind
   the photo shows). Redrawn whenever the photo changes size.
   --------------------------------------------------------- */
const doodleShadow = document.querySelector('#doodle-shadow');

function drawDoodleShadow() {
  const w = frame.clientWidth, h = frame.clientHeight;
  if (!w || !h) return;
  doodleShadow.setAttribute('viewBox', '0 0 ' + w + ' ' + h);

  // the outline: four slightly wavy lines, like a quick pen box
  const outline = [
    sketchLine(0, 0, w, wobble(-1, 1)),
    sketchLine(w, 0, w + wobble(-1, 1), h),
    sketchLine(w, h, 0, h + wobble(-1, 1)),
    sketchLine(0, h, wobble(-1, 1), 0)
  ].join(' ');

  // the hatching: diagonal lines every 8px, each with a tiny wobble
  let hatch = '';
  for (let x = -h; x < w; x += 8) {
    hatch += 'M' + (x + wobble(-1, 1)) + ' ' + h + ' L' + (x + h + wobble(-1, 1)) + ' 0 ';
  }

  // clipPath = only show the hatching INSIDE the outline
  doodleShadow.innerHTML =
    '<defs><clipPath id="shadow-clip"><rect width="' + w + '" height="' + h + '"/></clipPath></defs>' +
    '<path d="' + hatch + '" clip-path="url(#shadow-clip)" stroke-width="1.3"/>' +
    '<path d="' + outline + '" stroke-width="2"/>';
}


/* ---------------------------------------------------------
   13. PHOTO NO TALLER THAN THE TEXT
   Measures the text's height and hands it to style.css as
   --text-h, which keeps the photo from being longer than it.
   Measured twice: a narrower photo can give the text more room.
   --------------------------------------------------------- */
const aboutSection = document.querySelector('.about');
const aboutText = document.querySelector('.about-text');
function matchPhotoToText() {
  for (let i = 0; i < 2; i++) {
    aboutSection.style.setProperty('--text-h', aboutText.offsetHeight + 'px');
  }
}


/* ---------------------------------------------------------
   14. FIT EVERYTHING ON ONE SCREEN (computers only)
   Tries text sizes (binary search, like fitToScreen on the
   home page) and keeps the biggest one where the text, the
   photo and the notes all fit between the top bar and the
   contact bar. The photo follows the text's height.
   Phones stack photo and text, so they scroll instead.
   --------------------------------------------------------- */
const contactBar = document.querySelector('.contact-bar');
const isPhone = window.matchMedia('(max-width: 600px)');

function fitsOnScreen() {
  const bottomLimit = window.innerHeight - (contactBar ? contactBar.offsetHeight : 0) - 40;   // 40px of space above the contact bar
  const textBottom = aboutText.getBoundingClientRect().bottom + window.scrollY;
  const photoBottom = card.getBoundingClientRect().bottom + window.scrollY;
  return Math.max(textBottom, photoBottom) <= bottomLimit;
}

function fitAbout() {
  if (isPhone.matches) {
    aboutSection.style.removeProperty('--about-font');   // phones: the normal size
    matchPhotoToText();
    return;
  }
  let small = 14, big = 30;                 // text size range, in pixels
  for (let i = 0; i < 9; i++) {             // 9 tries narrows it to a fraction of a pixel
    const size = (small + big) / 2;
    aboutSection.style.setProperty('--about-font', size + 'px');
    matchPhotoToText();
    if (fitsOnScreen()) small = size; else big = size;
  }
  aboutSection.style.setProperty('--about-font', small + 'px');   // the biggest size that fit
  matchPhotoToText();

  // final check: on some screens the photo's width and the text's height
  // affect each other, so step down half a pixel at a time until it truly fits
  let size = small;
  while (!fitsOnScreen() && size > 14) {
    size -= 0.5;
    aboutSection.style.setProperty('--about-font', size + 'px');
    matchPhotoToText();
  }
}


/* ---------------------------------------------------------
   12. START
   --------------------------------------------------------- */
photoWords.forEach((w) => {
  w.setAttribute('aria-pressed', w === currentWord ? 'true' : 'false');
});

// wait for the fonts, so the doodles are measured at the words' real size
document.fonts.ready.then(() => {
  photoWords.forEach((word, i) => drawWordDoodle(word, true, 300 + i * 180));   // one after another
  fitAbout();
  drawDoodleShadow();
  drawShape(hintArrow, 'arrow', true, 600);        // the "scratch me!" arrow
});

// if the window changes size, redraw the doodles at the new size (no animation)
let resizeTimer;
window.addEventListener('resize', () => {
  clearTimeout(resizeTimer);
  resizeTimer = setTimeout(() => {
    photoWords.forEach((word) => drawWordDoodle(word, false));
    fitAbout();
    drawDoodleShadow();
    drawShape(hintArrow, 'arrow', false, 0);
  }, 150);
});
