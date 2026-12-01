(() => {
  const comparison = document.querySelector('#comparisons');
  const video = comparison.querySelector('video');
  const method = document.querySelector('#comparison-method');
  const narrow = matchMedia('(max-width:600px)');
  let scene = 'H3977';
  let sourceVersion = 0;
  let desiredTime = 0;
  let shouldResume = false;

  let request;
  let objectURL;

  async function loadPair(keepTime) {
    const version = ++sourceVersion;
    if (video.readyState >= 1) {
      desiredTime = video.currentTime;
      shouldResume = !video.paused;
    }
    if (!keepTime) { desiredTime = 0; shouldResume = false; }
    const stem = 'results/' + scene + '-' + method.value + (narrow.matches ? '-stack' : '');
    const option = method.selectedOptions[0];
    document.querySelector('#compare-label').textContent = option.text;
    video.setAttribute('aria-label', 'Ref-Renderer and ' + option.text + ' on the same clip');
    request?.abort();
    request = new AbortController();
    video.pause();
    video.removeAttribute('src');
    video.load();
    if (objectURL) {
      URL.revokeObjectURL(objectURL);
      objectURL = null;
    }
    video.poster = stem + '.webp';
    video.onloadedmetadata = () => {
      if (version !== sourceVersion) return;
      if (desiredTime > 0) video.currentTime = Math.min(desiredTime, video.duration);
      if (shouldResume) video.play().catch(() => {});
    };
    const file = window.refMediaUrl(stem + '.mp4');
    video.crossOrigin = 'anonymous';
    video.dataset.file = file;
    let url = file;
    if (window.refIsLocalDev && window.refIsLocalDev() && !window.REF_RENDERER_MEDIA_BASE) {
      try {
        const response = await fetch(file, {signal: request.signal});
        if (!response.ok) throw new Error('Video unavailable');
        const blob = await response.blob();
        if (version !== sourceVersion) return;
        objectURL = URL.createObjectURL(blob);
        url = objectURL;
      } catch (error) {
        if (version !== sourceVersion || error.name === 'AbortError') return;
      }
    }
    video.src = url;
    video.preload = desiredTime || shouldResume ? 'auto' : 'none';
    video.load();
  }

  enhanceSceneStrip(document.querySelector('#comparison-scenes'), button => {
    scene = button.dataset.scene;
    const reference = document.querySelector('#result-reference');
    reference.querySelector('img').src = 'results/' + scene + '-reference.webp';
    reference.querySelector('span').textContent = button.dataset.reference;
    loadPair(false);
  });
  method.addEventListener('change', () => loadPair(true));
  narrow.addEventListener('change', () => loadPair(true));
  const firstView = new IntersectionObserver(entries => {
    if (entries.some(entry => entry.isIntersecting)) {
      if (sourceVersion === 0) loadPair(false);
      firstView.disconnect();
    }
  }, {rootMargin: '200px'});
  firstView.observe(comparison);

  const tabs = [...document.querySelectorAll('.source-tabs button')];
  const clips = [...document.querySelectorAll('.more-grid figure')];
  for (const tab of tabs) {
    tab.onclick = () => {
      tabs.forEach(item => item.setAttribute('aria-pressed', String(item === tab)));
      for (const clip of clips) {
        clip.hidden = tab.dataset.source !== 'all' && tab.dataset.source !== clip.dataset.source;
        if (clip.hidden) clip.querySelector('video').pause();
      }
    };
  }
  const appearance = document.querySelector('#appearance-dialog');
  if (typeof appearance.showModal === 'function') {
    for (const link of document.querySelectorAll('.sample-ref')) {
      link.addEventListener('click', event => {
        if (event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
        event.preventDefault();
        const name = link.dataset.object;
        const sceneName = link.closest('figcaption').querySelector('span').textContent;
        const reference = document.querySelector('#appearance-reference');
        const generated = document.querySelector('#appearance-generated');
        document.querySelector('#appearance-title').textContent = sceneName + ' · ' + name;
        document.querySelector('#appearance-frame').textContent = 'Generated · frame ' + link.dataset.frame;
        reference.src = link.href;
        reference.alt = 'Input reference for ' + name;
        generated.src = link.dataset.crop;
        generated.alt = 'Crop of the highlighted ' + name + ' in the generated shot';
        for (const clip of clips) clip.querySelector('video').pause();
        appearance.showModal();
      });
    }
    appearance.addEventListener('click', event => {
      if (event.target !== appearance) return;
      const rect = appearance.getBoundingClientRect();
      if (event.clientX < rect.left || event.clientX > rect.right ||
          event.clientY < rect.top || event.clientY > rect.bottom) appearance.close();
    });
  }
  for (const figure of clips) {
    const player = figure.querySelector('video');
    const cover = document.createElement('button');
    cover.type = 'button';
    cover.className = 'sample-cover';
    cover.setAttribute('aria-label', 'Play ' + figure.querySelector('figcaption').textContent);
    const frame = document.createElement('div');
    frame.className = 'sample-frame';
    player.before(frame);
    frame.append(player, cover);
    player.controls = false;
    cover.onclick = () => {
      if (player.ended) player.currentTime = 0;
      player.play().catch(() => { player.controls = true; cover.hidden = true; player.focus(); });
    };
    player.addEventListener('play', () => {
      const fromCover = document.activeElement === cover;
      player.controls = true;
      cover.hidden = true;
      if (fromCover) player.focus({ preventScroll: true });
    });
    player.addEventListener('pause', () => {
      if (player === document.activeElement || document.fullscreenElement === player) return;
      player.controls = false;
      cover.hidden = false;
    });
    player.addEventListener('ended', () => {
      player.controls = false;
      cover.hidden = false;
      if (document.activeElement === player) cover.focus({ preventScroll: true });
    });
  }
  const players = [video, ...clips.map(clip => clip.querySelector('video'))];
  const observer = new IntersectionObserver(entries => {
    for (const entry of entries) {
      if (!entry.isIntersecting) {
        entry.target.pause();
        if (entry.target === video) shouldResume = false;
      }
    }
  });
  for (const player of players) {
    observer.observe(player);
    player.addEventListener('play', () => {
      for (const other of players) if (player !== other) other.pause();
    });
  }
})();
