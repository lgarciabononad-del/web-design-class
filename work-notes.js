//CREDIT: AI (Claude) was used to help build this hover note from my own design direction (the idea is inspired by eranamjoshi.com/work; the look follows this site's own design). The workings of the code were reviewed and understood, and every part is commented. Please reach out to lgarciabononad@fordham.edu if this use went beyond accepted expectations.//

/* =========================================================
   WORK NOTES: a little note beside the cursor on the Work pictures
   Hovering a project picture shows a note with:
   - the project's title      (data-title on the card in index.html)
   - my role and who it was for (data-role and data-for)
   The note follows the mouse and disappears when you leave the picture.
   Its colored shadow takes turns through the 4 story colors.
   Phones and tablets can't hover, so there is no note there.
   ========================================================= */

// blue, pink, green, red: read from the design system tokens in style.css
const rootStyle = getComputedStyle(document.documentElement);
const NOTE_COLORS = ['--blue', '--pink', '--green', '--red'].map((name) => rootStyle.getPropertyValue(name).trim());
const NOTE_GAP = 22;   // pixels between the cursor and the note

// Only on screens with a mouse or trackpad
if (window.matchMedia('(hover: hover)').matches) {
  // 1. ONE note, made here and reused for every picture
  const note = document.createElement('div');
  note.className = 'work-note';
  note.setAttribute('aria-hidden', 'true');   // the pictures already have names for screen readers
  const title = document.createElement('span');
  title.className = 'work-note-title';
  const role = document.createElement('span');
  role.className = 'work-note-role';
  note.append(title, role);
  document.body.append(note);

  // 2. PLACE the note beside the cursor (on the right, or on the left
  //    when there isn't room before the edge of the window)
  // The mouse can fire many moves between two screen refreshes, so we keep
  // only the latest position and move the note once per frame
  // (requestAnimationFrame): smooth, no jitter.
  let lastEvent = null;
  let frameQueued = false;
  function place(event) {
    lastEvent = event;
    if (frameQueued) return;
    frameQueued = true;
    requestAnimationFrame(() => {
      frameQueued = false;
      placeNow(lastEvent);
    });
  }

  function placeNow(event) {
    let x = event.clientX + NOTE_GAP;
    let y = event.clientY + NOTE_GAP;
    if (x + note.offsetWidth > window.innerWidth - 12) {
      x = event.clientX - NOTE_GAP - note.offsetWidth;   // flip to the left side
    }
    if (y + note.offsetHeight > window.innerHeight - 12) {
      y = event.clientY - NOTE_GAP - note.offsetHeight;  // flip above
    }
    note.style.setProperty('--x', x + 'px');
    note.style.setProperty('--y', y + 'px');
  }

  // 3. EACH CARD: fill the note on enter, follow on move, hide on leave
  document.querySelectorAll('.work-card').forEach((card, i) => {
    card.addEventListener('mouseenter', (event) => {
      title.textContent = card.dataset.title || '';
      // e.g. "researcher · Xometry"
      role.textContent = [card.dataset.role, card.dataset.for].filter(Boolean).join(' · ');
      note.style.setProperty('--note-color', NOTE_COLORS[i % NOTE_COLORS.length]);
      placeNow(event);   // right away on enter, so it never appears in the wrong spot
      note.classList.add('show');
    });
    card.addEventListener('mousemove', place);
    card.addEventListener('mouseleave', () => note.classList.remove('show'));
  });

  // scrolling with the wheel moves the picture away from the cursor: hide the note
  window.addEventListener('scroll', () => note.classList.remove('show'), { passive: true });
}
