// Every thumbnail is a native button. Scrolling the strip leaves the current scene in place.
function enhanceSceneStrip(strip, onSelect) {
  const track = strip.querySelector('.scene-track');
  const choices = [...track.querySelectorAll('button')];
  const buttons = [...strip.querySelectorAll('.strip-arrow')];
  const name = strip.querySelector('.scene-name');

  function updateArrows() {
    const end = track.scrollWidth - track.clientWidth;
    buttons[0].disabled = track.scrollLeft < 2;
    buttons[1].disabled = track.scrollLeft >= end - 2;
    for (const arrow of buttons) arrow.hidden = end < 2;
  }

  function select(choice, notify) {
    for (const item of choices) item.setAttribute('aria-pressed', String(item === choice));
    name.textContent = choice.getAttribute('aria-label');
    if (notify) {
      const bounds = track.getBoundingClientRect();
      const tile = choice.getBoundingClientRect();
      if (tile.left < bounds.left) track.scrollLeft += tile.left - bounds.left;
      if (tile.right > bounds.right) track.scrollLeft += tile.right - bounds.right;
      onSelect(choice);
    }
  }

  choices.forEach((choice, index) => {
    choice.onclick = () => select(choice, true);
    choice.onkeydown = event => {
      const destination = { ArrowLeft: index - 1, ArrowRight: index + 1, Home: 0, End: choices.length - 1 }[event.key];
      if (destination === undefined) return;
      event.preventDefault();
      const next = choices[Math.max(0, Math.min(choices.length - 1, destination))];
      next.focus({ preventScroll: true });
      select(next, true);
    };
  });
  buttons.forEach((arrow, i) => {
    arrow.onclick = () => track.scrollBy({
      left: (i ? 1 : -1) * track.clientWidth * 0.75,
      behavior: matchMedia('(prefers-reduced-motion: reduce)').matches ? 'instant' : 'smooth'
    });
  });
  track.addEventListener('scroll', updateArrows, { passive: true });
  new ResizeObserver(updateArrows).observe(track);
  select(choices[0], false);
  updateArrows();
}
