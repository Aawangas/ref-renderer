(() => {
  const section = document.getElementById('viewpoint');
  const get = id => document.getElementById(id);
  const film = get('view-film');
  const play = get('view-play');
  const seek = get('view-seek');
  const speed = get('view-speed');
  const rows = [...section.querySelectorAll('.example-row')];
  let active = rows[0];
  let controller, blobURL, ready = false, failed = false, wantPlay = false;

  function paint() {
    play.textContent = failed ? 'Retry' : !ready && wantPlay ? 'Loading…' :
      film.ended ? 'Replay' : film.paused ? 'Play' : 'Pause';
    seek.disabled = !ready || !Number.isFinite(film.duration);
    seek.value = seek.disabled ? 0 : 1000 * film.currentTime / film.duration;
  }

  function start() {
    film.defaultPlaybackRate = film.playbackRate = Number(speed.value);
    if (film.ended) film.currentTime = 0;
    film.play().catch(paint);
  }

  async function select(row, autoplay) {
    controller?.abort();
    const request = new AbortController();
    controller = request;
    active = row;
    wantPlay = autoplay;
    failed = ready = false;
    film.onloadeddata = film.onerror = null;
    film.pause();
    film.removeAttribute('src');
    film.load();
    if (blobURL) { URL.revokeObjectURL(blobURL); blobURL = null; }
    const data = row.dataset;
    const stem = 'canvas-view-review/' + data.stem;
    film.poster = stem + '.jpg';
    get('view-meta').textContent = data.angle + ' viewing-angle change';
    get('view-note').textContent = data.note;
    get('view-detail').src = stem + '-detail.jpg';
    get('view-measure').textContent = 'Frames ' + data.start + '–' + data.end +
      '. The angle is measured between the viewing directions from the object to the camera at these two frames in the input 3D scene.';
    rows.forEach(item => item.setAttribute('aria-pressed', String(item === row)));
    paint();
    try {
      let url = window.refMediaUrl(stem + '.mp4');
      film.crossOrigin = 'anonymous';
      if (window.refIsLocalDev && window.refIsLocalDev() && !window.REF_RENDERER_MEDIA_BASE) {
        const response = await fetch(url, { signal: request.signal });
        if (!response.ok) throw new Error('Video unavailable');
        const blob = await response.blob();
        if (request.signal.aborted) return;
        blobURL = URL.createObjectURL(blob);
        url = blobURL;
      }
      film.onloadeddata = () => {
        if (request.signal.aborted) return;
        ready = true;
        paint();
        if (wantPlay) { wantPlay = false; start(); }
      };
      film.onerror = () => {
        if (!request.signal.aborted) { failed = true; ready = false; paint(); }
      };
      film.src = url;
      film.preload = 'auto';
      film.load();
    } catch {
      if (!request.signal.aborted) { failed = true; paint(); }
    }
  }

  enhanceSceneStrip(get('view-scenes'), row => select(row, true));
  play.onclick = () => {
    if (failed || !controller) { select(active, true); return; }
    if (!ready) { wantPlay = true; paint(); return; }
    if (film.paused) start(); else film.pause();
  };
  film.controls = false;
  film.onclick = () => play.click();
  for (const event of ['timeupdate', 'playing', 'pause', 'ended', 'seeked']) film.addEventListener(event, paint);
  speed.onchange = () => { film.defaultPlaybackRate = film.playbackRate = Number(speed.value); };
  seek.oninput = () => { if (!seek.disabled) film.currentTime = film.duration * Number(seek.value) / 1000; };
  get('view-expand').onclick = () => {
    if (film.requestFullscreen) film.requestFullscreen().catch(() => {});
    else film.webkitEnterFullscreen?.();
  };
  film.onfullscreenchange = () => { film.controls = document.fullscreenElement === film; };
  new IntersectionObserver(([entry]) => {
    if (entry.isIntersecting && !controller) select(active, false);
    if (!entry.isIntersecting) { wantPlay = false; film.pause(); }
  }).observe(film);
})();
