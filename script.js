//CREDIT: AI (Claude) was used to help build this landing page from my own design direction, text and inspiration board. The workings of the code were reviewed and understood, and every part is commented. Please reach out to lgarciabononad@fordham.edu if this use went beyond accepted expectations.//

/* =========================================================
   1. CONTENT: edit this list to change the story.
   ---------------------------------------------------------
   Each { } is one STEP: a text passage + its own small video.
   All steps continue ONE paragraph.

   text   = the passage. Two kinds of [brackets] go inside it:
            [video]      → where this step's video sits in the line
            [any words]  → the highlighted word (the button that shows
                           the next step). The LAST step has none.
   color  = the highlighted word's color (vibrant versions of the
            Figma rebrand palette, still readable on white)
   doodle = the pen doodle on the highlighted word:
            "circle" (with the "click here" cursor), "wave", "loops",
            "double", "zigzag" or "sparkle"
   frame  = the hand-drawn frame around the video:
            "browser", "laptop", "phone" or "camera"
   video / poster / label = the video, its still image, and a short
            description for screen readers
   ========================================================= */
const STORY = [
  {
    text: "Laura Garcia Bononad is a [video] [researcher]",
    color: "#494DE5",   // blue (the 4 word colors take turns: blue, pink, green, red)
    doodle: "circle",
    frame: "laptop",
    // "?v=2" = a version tag. The file was replaced under the same name, so
    // this makes the browser fetch the new one instead of an old saved copy.
    // If you replace this video again, change it to ?v=3, and so on.
    video: "materials/home-videos/alex-laura-podcast.mp4?v=2",
    poster: "materials/home-videos/posters/alex-laura-podcast.jpg",
    label: "Laura talking on the Alex and Laura podcast"
  },
  {
    text: "working [video] across [UX and academia],",
    color: "#F198E6",   // pink
    doodle: "wave",
    frame: "browser",
    video: "materials/home-videos/conference.mp4",
    poster: "materials/home-videos/posters/conference.jpg",
    label: "A talk at a research conference"
  },
  {
    text: "and a visual designer by [creative] [video] instinct.",
    color: "#1EAF7E",   // green
    doodle: "loops",
    frame: "phone",
    video: "materials/home-videos/micro.mp4",
    poster: "materials/home-videos/posters/micro.jpg",
    label: "Laura filming herself on a city street"
  },
  {
    text: "Born [video] in [Valencia]",
    color: "#B8200F",   // red
    doodle: "double",
    frame: "camera",
    video: "materials/home-videos/beach.mp4",
    poster: "materials/home-videos/posters/beach.jpg",
    label: "A bench overlooking the sea"
  },
  {
    text: "[video] and based in [NYC],",
    color: "#494DE5",   // blue
    doodle: "zigzag",
    frame: "browser",
    video: "materials/home-videos/skyline.mp4",
    poster: "materials/home-videos/posters/skyline.jpg",
    label: "The New York City skyline at sunset"
  },
  {
    text: "she explores people’s relationship with technology, from AI aversion [video] and algorithmic bias to [brain-computer]",
    color: "#F198E6",   // pink
    doodle: "sparkle",
    frame: "laptop",
    video: "materials/home-videos/protocols.mp4",
    poster: "materials/home-videos/posters/protocols.jpg",
    label: "A speaker on stage at the Protocols event"
  },
  {
    // LAST STEP: no highlighted word; 2 seconds after it appears, the page glides down to Work
    text: "interfaces and health-tracking [video] applications.",
    frame: "camera",
    video: "materials/home-videos/podcast.mp4",
    poster: "materials/home-videos/posters/podcast.jpg",
    label: "Recording a podcast in a studio"
  }
];

// The note on the FIRST word: handwritten, with a pen arrow pointing at it.
// It disappears after the first click (the circle stays).
const FIRST_HINT = "click here";

// The end of the story: how long the last line stays on screen before the
// page glides down to the Work section (in milliseconds: 2000 = 2 seconds).
// 400 more = the time the last line takes to fade in.
const GO_TO_WORK_AFTER = 2000 + 400;


/* =========================================================
   2. GRAB THINGS FROM index.html + CHECK SETTINGS
   ========================================================= */
const landing = document.querySelector('.landing');
const story = document.querySelector('#story');       // the ONE paragraph
const workSection = document.querySelector('#work');  // where the page goes after the story
const announcer = document.querySelector('#announcer');

// "Reduce motion" turned on in the computer/phone settings?
// Then: no slide (just a fade), doodles appear already drawn,
// and no autoplay (tap a video to play it).
const reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

const SVG_NS = 'http://www.w3.org/2000/svg';

// Every step's pieces, so we can find them later (steps[0] = first step...)
const steps = [];
// Every doodle on the page: { svg, kind, step } (redrawn if the window resizes)
const doodles = [];
let firstHint = null;


/* =========================================================
   3. HAND-DRAWN LINES
   The doodles are drawn by code at their exact size in pixels,
   with tiny random wobbles so they look drawn by hand.
   ========================================================= */

// A random number between min and max
function wobble(min, max) {
  return min + Math.random() * (max - min);
}

// A hand-drawn rectangle: each side bends a little, and the pen
// overshoots where it started, like a real quick sketch.
function sketchRect(x, y, w, h, r) {
  const j = () => wobble(-1.2, 1.2);   // small jitter in pixels
  return 'M' + (x + r) + ' ' + (y + j()) +
    ' Q' + (x + w / 2) + ' ' + (y + j()) + ' ' + (x + w - r) + ' ' + (y + j()) +
    ' Q' + (x + w + j()) + ' ' + (y + j()) + ' ' + (x + w + j()) + ' ' + (y + r) +
    ' Q' + (x + w + j()) + ' ' + (y + h / 2) + ' ' + (x + w + j()) + ' ' + (y + h - r) +
    ' Q' + (x + w + j()) + ' ' + (y + h + j()) + ' ' + (x + w - r) + ' ' + (y + h + j()) +
    ' Q' + (x + w / 2) + ' ' + (y + h + j()) + ' ' + (x + r) + ' ' + (y + h + j()) +
    ' Q' + (x + j()) + ' ' + (y + h + j()) + ' ' + (x + j()) + ' ' + (y + h - r) +
    ' Q' + (x + j()) + ' ' + (y + h / 2) + ' ' + (x + j()) + ' ' + (y + r) +
    ' Q' + (x + j()) + ' ' + (y + j()) + ' ' + (x + r + 6) + ' ' + (y + wobble(-2, 1));
}

// A small hand-drawn circle (for dots, lenses, buttons)
function sketchDot(cx, cy, r) {
  return 'M' + (cx + r) + ' ' + cy +
    ' A' + r + ' ' + r + ' 0 1 1 ' + (cx + r - 0.1) + ' ' + (cy - 0.5);
}

// A slightly wavy straight line from (x1,y1) to (x2,y2)
function sketchLine(x1, y1, x2, y2) {
  return 'M' + x1 + ' ' + y1 +
    ' Q' + ((x1 + x2) / 2 + wobble(-1, 1)) + ' ' + ((y1 + y2) / 2 + wobble(-1.5, 1.5)) +
    ' ' + x2 + ' ' + y2;
}


/* =========================================================
   4. THE DOODLE SHAPES
   Each function gets the doodle's size (w × h, in pixels) and,
   for frames, where the video screen sits inside it.
   It returns a list of pen strokes (SVG path "d" strings).
   ========================================================= */
const SHAPES = {

  // --- under/around the highlighted words ---
  circle(w, h) {
    return ['M' + w * 0.12 + ' ' + h * 0.2 +
      ' C' + w * 0.3 + ' ' + (-h * 0.02) + ', ' + w * 0.85 + ' ' + 0 + ', ' + w * 0.96 + ' ' + h * 0.35 +
      ' C' + w * 1.03 + ' ' + h * 0.7 + ', ' + w * 0.75 + ' ' + h * 0.98 + ', ' + w * 0.45 + ' ' + h * 0.96 +
      ' C' + w * 0.15 + ' ' + h * 0.94 + ', ' + w * 0.01 + ' ' + h * 0.75 + ', ' + w * 0.04 + ' ' + h * 0.47 +
      ' C' + w * 0.07 + ' ' + h * 0.22 + ', ' + w * 0.3 + ' ' + h * 0.1 + ', ' + w * 0.55 + ' ' + h * 0.12];
  },
  wave(w, h) {
    let d = 'M0 ' + h / 2;
    const n = Math.max(3, Math.round(w / 28));   // number of waves depends on the width
    for (let i = 0; i < n; i++) {
      const x1 = (w / n) * (i + 0.5), x2 = (w / n) * (i + 1);
      d += ' Q' + x1 + ' ' + (i % 2 ? h : 0) + ' ' + x2 + ' ' + h / 2;
    }
    return [d];
  },
  zigzag(w, h) {
    let d = 'M0 ' + h * 0.7;
    const n = Math.max(4, Math.round(w / 14));
    for (let i = 1; i <= n; i++) {
      d += ' L' + (w / n) * i + ' ' + (i % 2 ? h * 0.15 : h * 0.85);
    }
    return [d];
  },
  double(w, h) {
    return [sketchLine(0, h * 0.3, w, h * 0.25), sketchLine(w * 0.06, h * 0.85, w * 0.97, h * 0.8)];
  },
  loops(w, h) {
    // cursive loops, like a pen doodling along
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
  // --- frames around the videos (s = where the video screen is) ---
  browser(w, h, s) {
    const barY = s.y - 2;
    return [
      sketchRect(1.5, 1.5, w - 3, h - 3, 3),
      sketchLine(1.5, barY, w - 1.5, barY + wobble(-1, 1)),
      sketchDot(8, barY / 2 + 1, 2), sketchDot(15, barY / 2 + 1, 2), sketchDot(22, barY / 2 + 1, 2)
    ];
  },
  laptop(w, h, s) {
    const lidBottom = s.y + s.h + 4;
    return [
      sketchRect(s.x - 4, 1.5, s.w + 8, lidBottom - 1.5, 4),          // the lid around the screen
      'M' + (s.x - 4) + ' ' + lidBottom +                              // the keyboard base
        ' L1.5 ' + (h - 2) + ' Q' + w / 2 + ' ' + (h + wobble(-1, 1)) + ' ' + (w - 1.5) + ' ' + (h - 2) +
        ' L' + (s.x + s.w + 4) + ' ' + lidBottom,
      sketchLine(w * 0.42, h - 4, w * 0.58, h - 4)                     // the trackpad notch
    ];
  },
  phone(w, h, s) {
    // a phone held sideways: round body, camera dot and side button
    return [
      sketchRect(1.5, 1.5, w - 3, h - 3, Math.min(10, h / 3)),
      sketchDot(s.x / 2 + 0.5, h / 2, 1.8),
      sketchLine(w * 0.35, 0, w * 0.5, 0)
    ];
  },
  camera(w, h, s) {
    const top = s.y - 6;   // top of the camera body
    return [
      sketchRect(1.5, top, w - 3, h - top - 1.5, 4),                  // body
      'M' + w * 0.12 + ' ' + top + ' L' + w * 0.17 + ' 2 L' + w * 0.36 + ' 2 L' + w * 0.41 + ' ' + top,  // viewfinder hump
      sketchRect(w * 0.72, top - 5, w * 0.12, 5, 1),                  // shutter button
      sketchDot(w - 8, top + 6, 2.2)                                   // little light
    ];
  }
};
// hintArrow = a small pen line that loops once and points down-right at the word
SHAPES.hintArrow = (w, h) => [
  'M2 ' + h * 0.3 +
    ' C' + w * 0.35 + ' 0, ' + w * 0.6 + ' ' + h * 0.15 + ', ' + w * 0.5 + ' ' + h * 0.45 +
    ' C' + w * 0.42 + ' ' + h * 0.7 + ', ' + w * 0.25 + ' ' + h * 0.45 + ', ' + w * 0.48 + ' ' + h * 0.38 +
    ' C' + w * 0.72 + ' ' + h * 0.32 + ', ' + w * 0.86 + ' ' + h * 0.6 + ', ' + w * 0.94 + ' ' + (h - 2),
  'M' + w * 0.74 + ' ' + (h * 0.86) + ' L' + w * 0.95 + ' ' + (h - 1) + ' L' + w * 0.98 + ' ' + h * 0.68
];

// shine = three little dashes fanning out from a word's corner (used by "sparkle")
SHAPES.shine = (w, h) => [
  sketchLine(w * 0.85, h * 0.55, w * 0.4, h * 0.02),
  sketchLine(w * 0.7, h * 0.85, w * 0.05, h * 0.62),
  sketchLine(w * 0.98, h * 0.4, w * 0.92, -h * 0.15)
];


/* =========================================================
   5. DRAW A DOODLE
   Measures the doodle's box, builds the pen strokes at that exact
   size, and gets them ready to be "drawn" (hidden behind a dash).
   ========================================================= */
function drawDoodle(d, animate) {
  const box = d.svg.getBoundingClientRect();
  const w = box.width, h = box.height;
  if (!w || !h) return;

  // frames need to know where the video screen is inside them
  let screen = null;
  if (d.screenEl) {
    const sb = d.screenEl.getBoundingClientRect();
    screen = { x: sb.left - box.left, y: sb.top - box.top, w: sb.width, h: sb.height };
  }

  d.svg.setAttribute('viewBox', '0 0 ' + w + ' ' + h);
  d.svg.innerHTML = '';   // remove old strokes (when redrawing after a resize)

  SHAPES[d.kind](w, h, screen).forEach((shape, i) => {
    const path = document.createElementNS(SVG_NS, 'path');
    path.setAttribute('d', shape);
    d.svg.append(path);

    // The "pen drawing" trick: the line is one long dash, pushed out of
    // sight by its own length; animating the offset to 0 draws it in.
    const length = path.getTotalLength();
    path.style.strokeDasharray = length + 1;
    if (animate && !reduceMotion) {
      path.style.strokeDashoffset = length + 1;
      path.getBoundingClientRect();                 // let the browser register the hidden state
      path.style.transition = 'stroke-dashoffset 650ms ease-out ' + (250 + i * 120) + 'ms';
      requestAnimationFrame(() => { path.style.strokeDashoffset = 0; });
    } else {
      path.style.strokeDashoffset = d.shown ? 0 : length + 1;
    }
  });
}

// Creates an empty doodle <svg> and remembers it (it's drawn later)
function addDoodle(kind, className, stepIndex, screenEl) {
  const svg = document.createElementNS(SVG_NS, 'svg');
  svg.setAttribute('class', 'doodle ' + className);
  svg.setAttribute('aria-hidden', 'true');   // decoration only
  doodles.push({ svg: svg, kind: kind, step: stepIndex, screenEl: screenEl, shown: false });
  return svg;
}


/* =========================================================
   6. BUILD EVERY STEP
   ALL steps are laid out from the start but invisible
   (class "pending"), so the text never jumps or shifts when a
   new part appears: it's already in its final place.
   ========================================================= */

// The video element for a step
function makeVideo(part) {
  const video = document.createElement('video');
  video.src = part.video;
  video.poster = part.poster;      // still image until the video is ready
  video.muted = true;              // must be muted to play by itself
  video.setAttribute('muted', '');       // Safari also checks the written-out attribute
  video.setAttribute('playsinline', ''); // (same for this one)
  video.loop = true;               // plays on repeat
  video.playsInline = true;        // iPhones: play inside the page, not fullscreen
  video.preload = 'none';          // don't download yet (we preload one step ahead)
  video.setAttribute('aria-label', part.label);
  return video;
}

// The video inside its hand-drawn frame (browser, laptop, phone or camera)
function makeClip(part, video, stepIndex) {
  const clip = document.createElement('span');
  clip.className = 'clip clip-' + part.frame;   // style.css sizes each frame type

  // The poster is ALSO the screen's background, so it's never empty
  const screen = document.createElement('span');
  screen.className = 'clip-screen';
  screen.style.backgroundImage = 'url("' + part.poster + '")';
  screen.append(video);

  clip.append(screen, addDoodle(part.frame, 'frame', stepIndex, screen));

  // Reduced motion: nothing plays by itself, so the frame becomes a
  // play/pause button (click, Enter or Space)
  if (reduceMotion) {
    clip.setAttribute('role', 'button');
    clip.tabIndex = 0;
    clip.setAttribute('aria-label', 'Play video: ' + part.label);
    const toggle = () => {
      if (video.paused) { video.play().catch(() => {}); } else { video.pause(); }
    };
    clip.addEventListener('click', toggle);
    clip.addEventListener('keydown', (event) => {
      if (event.key === 'Enter' || event.key === ' ') {
        event.preventDefault();
        toggle();
      }
    });
  }
  return clip;
}

// The handwritten "click here" with a little loopy pen arrow pointing up at the word
function makeHandHint(text, stepIndex) {
  const hint = document.createElement('span');
  hint.className = 'hand-hint';
  hint.setAttribute('aria-hidden', 'true');   // the button's aria-label already says it
  const words = document.createElement('span');
  words.textContent = text;
  hint.append(addDoodle('hintArrow', 'hint-arrow', stepIndex), words);   // arrow first, then the words
  return hint;
}

STORY.forEach((part, index) => {
  const step = document.createElement('span');
  step.className = 'step pending';

  const video = part.video ? makeVideo(part) : null;
  let button = null;

  // Split the text at the [brackets]:
  // "Born [video] in [Valencia]" → ["Born ", "video", " in ", "Valencia", ""]
  // Odd positions (1, 3, ...) are the bracket contents.
  const pieces = part.text.split(/\[(.+?)\]/);

  pieces.forEach((piece, i) => {
    const isBracket = i % 2 === 1;

    if (!isBracket) {
      // plain text (may be empty if a word-group took its punctuation)
      if (piece) step.append(piece);
      return;
    }

    if (piece === 'video') {
      if (video) step.append(makeClip(part, video, index));
      return;
    }

    // Any other [bracket] = the highlighted word: a REAL <button>
    // (you can Tab to it, and Enter/Space press it automatically)
    button = document.createElement('button');
    button.type = 'button';
    button.className = 'story-word';
    button.textContent = piece;
    button.setAttribute('aria-label', piece + ': continue the story');   // starts with the visible word
    button.style.setProperty('--accent', part.color);
    button.addEventListener('click', () => {
      showNextStep(index, button);
    });

    // its pen doodle
    if (part.doodle === 'circle') {
      firstHint = document.createElement('span');
      firstHint.className = 'first-hint';
      firstHint.append(addDoodle('circle', 'around', index), makeHandHint(FIRST_HINT, index));
      button.append(firstHint);
    } else if (part.doodle === 'sparkle') {
      // sparkle = a wave under the word + little shine dashes at its top-left corner
      button.append(addDoodle('wave', 'under', index), addDoodle('shine', 'shine', index));
    } else {
      button.append(addDoodle(part.doodle, 'under', index));
    }

    // Punctuation right after the word (like "," or "’s") stays on the same
    // line as the word: take the next text's first characters, up to a space.
    const next = pieces[i + 1] || '';
    const cut = next.search(/\s|$/);
    const group = document.createElement('span');
    group.className = 'word-group';
    group.append(button, next.slice(0, cut));
    pieces[i + 1] = next.slice(cut);
    step.append(group);
  });

  // add the step to the paragraph, with a space before the next one
  story.append(step, ' ');
  steps.push({ step: step, video: video, button: button });
});

// (The "work" word and arrow that used to sit under the story were removed:
//  now the page moves down to Work by itself, see goToWork below.)

// the down arrow's shape: a long wobbly line + arrowhead
SHAPES.downArrow = (w, h) => [
  'M' + w / 2 + ' 2 C' + w * 0.2 + ' ' + h * 0.3 + ', ' + w * 0.8 + ' ' + h * 0.55 + ', ' + w / 2 + ' ' + (h - 4),
  'M' + w * 0.18 + ' ' + (h - 18) + ' Q' + w * 0.35 + ' ' + (h - 10) + ' ' + w / 2 + ' ' + (h - 3) +
    ' Q' + w * 0.65 + ' ' + (h - 12) + ' ' + w * 0.84 + ' ' + (h - 20)
];


/* =========================================================
   7. FIT THE WHOLE STORY ON ONE SCREEN
   Finds the biggest text size at which the FULL story (all steps)
   plus the "work" arrow fit inside the window, so nobody ever
   has to scroll while the story unfolds.
   ========================================================= */
function fitToScreen() {
  const available = window.innerHeight;
  let low = 16, high = 72;   // smallest and biggest text size to try (px)

  // "binary search": try the middle size, keep the half that works, repeat
  for (let i = 0; i < 12; i++) {
    const size = (low + high) / 2;
    story.style.fontSize = size + 'px';
    if (landing.scrollHeight <= available) {
      low = size;    // it fits: try bigger
    } else {
      high = size;   // too tall: try smaller
    }
  }
  story.style.fontSize = Math.floor(low) + 'px';
  alignNotebookLines();
}

// Where the first line's baseline is: an invisible 0×0 box placed
// in the text sits exactly on the baseline.
function firstBaseline() {
  const probe = document.createElement('span');
  probe.style.cssText = 'display:inline-block;width:0;height:0;';
  story.prepend(probe);
  const baseline = probe.getBoundingClientRect().top + window.scrollY;
  probe.remove();
  return baseline;
}

// NOTEBOOK LINES: make the page's ruled lines match the story's lines,
// so the text sits on them like handwriting in a notebook.
function alignNotebookLines() {
  const root = document.documentElement;
  const lineHeight = parseFloat(getComputedStyle(story).lineHeight);
  const fontSize = parseFloat(story.style.fontSize);

  const baseline = firstBaseline();

  // The ruled line goes just under the baseline (where handwriting sits).
  const lineY = baseline + fontSize * 0.1;
  root.style.setProperty('--rule', lineHeight + 'px');
  // each line is drawn at the bottom of its stripe, so shift the stripes to match
  root.style.setProperty('--rule-offset', ((lineY + 1) % lineHeight) + 'px');
}

// Redraw every doodle at its new size (after fitting or resizing)
function redrawDoodles() {
  doodles.forEach((d) => drawDoodle(d, false));
}


/* =========================================================
   8. PRELOAD + PLAY ONLY WHAT'S ON SCREEN
   ========================================================= */
// Start downloading a step's video before it's needed
function preload(index) {
  if (index >= steps.length) return;
  const video = steps[index].video;
  if (video && video.preload !== 'auto') {
    video.preload = 'auto';
    video.load();
  }
}

// In view = play, out of view = pause (nothing plays by itself with reduced motion)
const watcher = new IntersectionObserver((entries) => {
  entries.forEach((entry) => {
    if (entry.isIntersecting && !reduceMotion) {
      entry.target.play().catch(() => {});
    } else if (!entry.isIntersecting) {
      entry.target.pause();
    }
  });
}, { threshold: 0.25 });


// SAFARI SAFETY NET: depending on its auto-play setting, Safari can refuse
// to start a video before you've clicked anything on the page (that's
// video 1, the only one that plays right away). The first time you click,
// tap or press a key anywhere, every revealed video in view gets started.
function playVisibleVideos() {
  if (reduceMotion) return;
  steps.forEach((s) => {
    if (!s.video || s.step.classList.contains('pending')) return;   // not shown yet
    const box = s.video.getBoundingClientRect();
    const inView = box.bottom > 0 && box.top < window.innerHeight;
    if (inView && s.video.paused) s.video.play().catch(() => {});
  });
}
['pointerdown', 'keydown', 'touchstart'].forEach((type) => {
  document.addEventListener(type, playVisibleVideos, { once: true, passive: true });
});


/* =========================================================
   9. SHOW A STEP
   Makes the step visible (text + video together), plays the
   fade + slide, draws its doodles, and preloads the next video.
   ========================================================= */
function revealStep(index) {
  const s = steps[index];
  s.step.classList.remove('pending');
  s.step.classList.add('reveal');      // the fade + slide lives in style.css
  if (s.video) watcher.observe(s.video);

  // draw this step's doodles with the pen animation
  doodles.forEach((d) => {
    if (d.step === index && !d.svg.closest('.work-arrow')) {
      d.shown = true;
      drawDoodle(d, true);
    }
  });

  // last step: 2 seconds later, glide down to the Work section
  if (index === steps.length - 1) {
    setTimeout(goToWork, GO_TO_WORK_AFTER);
  }

  announcer.textContent = s.step.textContent;   // screen readers read it aloud
  preload(index + 1);
}


/* =========================================================
   10. WHEN A HIGHLIGHTED WORD IS CLICKED
   (No scrolling: everything already fits on the screen.)
   ========================================================= */
function showNextStep(index, button) {
  button.disabled = true;   // keeps its color, but can't be used again

  if (index === 0 && firstHint) {
    firstHint.classList.add('done');   // the "click here" cursor fades away
  }

  revealStep(index + 1);

  // Keyboard users: focus moves to the new word
  // (after the last line, goToWork moves it to the Work section)
  const next = steps[index + 1];
  if (next.button) next.button.focus({ preventScroll: true });
}


/* =========================================================
   10b. AFTER THE STORY: GLIDE DOWN TO WORK
   Only if the visitor is still at the top (if they already scrolled
   somewhere, we leave them there). It's a normal scroll, so they can
   scroll back up to the story any time.
   ========================================================= */
function goToWork() {
  if (!workSection) return;
  if (window.scrollY > landing.offsetHeight / 3) return;   // they already moved on: don't pull them
  workSection.scrollIntoView({ behavior: reduceMotion ? 'auto' : 'smooth' });
  // keyboard and screen reader users land on the first project
  const firstProject = workSection.querySelector('a');
  if (firstProject) firstProject.focus({ preventScroll: true });
}


/* =========================================================
   11. START
   Wait for the fonts (their size changes the layout), fit the
   story to the screen, draw, then show the first step.
   ========================================================= */
// Opening the home page (for example by clicking "Laura") always starts
// at the top, unless the address asks for a section like #work.
if ('scrollRestoration' in history) {
  history.scrollRestoration = 'manual';   // don't jump back to an old scroll position
}
if (!location.hash) {
  window.scrollTo(0, 0);
}

document.fonts.ready.then(() => {
  fitToScreen();
  redrawDoodles();
  preload(0);
  revealStep(0);
});

// If the window changes size: fit again and redraw the doodles
let resizeTimer;
window.addEventListener('resize', () => {
  clearTimeout(resizeTimer);
  resizeTimer = setTimeout(() => {
    fitToScreen();
    redrawDoodles();
  }, 150);
});

