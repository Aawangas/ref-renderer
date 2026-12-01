(() => {
  // Crop coordinates refer to the 1344 × 768 comparison frames.
  const frameWidth = 1344;
  const frameHeight = 768;
  const details = {
    'display-a04-p02': {
      object: 'Metal canister', crop: [852, 336, 448, 336],
      cue: 'Compare the knob and the narrow highlight around the lid.'
    },
    'dining-a04-p02': {
      object: 'Floral pitcher', crop: [966, 260, 336, 252],
      cue: 'Compare the pink flowers and green leaves on the pitcher.'
    },
    'shed-a03-p02': {
      object: 'Open toolbox', crop: [848, 350, 448, 336],
      cue: 'Compare the dark front latch and the thin edges of the open lid.'
    }
  };
  const picker = document.getElementById('budget-scenes');
  const grid = document.querySelector('#reference-budgets .budget-grid');
  const note = document.createElement('p');
  note.setAttribute('aria-live', 'polite');
  grid.before(note);

  const panels = Array.from(grid.querySelectorAll('figure'), figure => {
    const frame = figure.querySelector('img[data-budget]');
    const link = frame.parentElement;
    link.classList.add('budget-frame');
    const closeup = document.createElement('div');
    closeup.className = 'budget-closeup';
    const detail = new Image();
    detail.loading = 'lazy';
    closeup.append(detail);
    figure.append(closeup);
    return {frame, link, detail};
  });

  function showScene(choice) {
    const scene = choice.dataset.scene;
    const label = choice.getAttribute('aria-label');
    const {object, crop: [x, y, width, height], cue} = details[scene];
    const fractions = {
      '--box-left': x / frameWidth, '--box-top': y / frameHeight,
      '--box-width': width / frameWidth, '--box-height': height / frameHeight,
      '--detail-width': frameWidth / width, '--detail-left': -x / width,
      '--detail-top': -y / height
    };
    for (const [name, fraction] of Object.entries(fractions)) {
      grid.style.setProperty(name, (fraction * 100) + '%');
    }
    grid.style.setProperty('--detail-aspect', width + ' / ' + height);
    note.textContent = object + ' close-up · ' + cue;
    for (const {frame, link, detail} of panels) {
      const budget = frame.dataset.budget;
      const src = 'reference-budgets/' + scene + '-ours' + budget + '.webp';
      link.href = frame.src = detail.src = src;
      frame.alt = label + ', frame 85 at ' + budget + '% budget. Box marks the ' + object.toLowerCase() + '.';
      detail.alt = object + ' close-up at ' + budget + '% reference budget';
    }
  }
  enhanceSceneStrip(picker, showScene);
  showScene(picker.querySelector('[data-scene][aria-pressed="true"]'));
})();
