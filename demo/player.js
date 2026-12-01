// A local preview server can serve a complete MP4 even if a byte-range read fails.
(() => {
  const video = document.querySelector('[data-project-demo]');
  const start = document.querySelector('.demo-start');
  function play() {
    if (start) start.hidden = true;
    video.controls = true;
    video.play().catch(() => { video.controls = true; });
  }
  for (const link of document.querySelectorAll('[data-watch-demo]')) {
    link.addEventListener('click', play);
  }
  if (start) {
    start.hidden = false;
    video.controls = false;
    start.addEventListener('click', play);
    video.addEventListener('play', () => { start.hidden = true; video.controls = true; });
    video.addEventListener('ended', () => { start.hidden = false; video.controls = false; });
  }
  video.crossOrigin = 'anonymous';
  if (location.protocol === 'file:' || !(window.refIsLocalDev && window.refIsLocalDev() && !window.REF_RENDERER_MEDIA_BASE)) return;
  const file = video.src;
  let localCopy;
  let usingCopy = false;
  let wantedPlayback = false;

  function readFile() {
    if (!localCopy) {
      localCopy = fetch(file).then(response => {
        if (!response.ok) throw new Error('Video unavailable');
        return response.blob();
      }).then(blob => URL.createObjectURL(blob)).catch(error => {
        localCopy = null;
        throw error;
      });
    }
    return localCopy;
  }

  function useCopy(url, time, resume) {
    if (usingCopy) return;
    usingCopy = true;
    video.addEventListener('loadedmetadata', () => {
      if (time > 0) video.currentTime = Math.min(time, video.duration);
      if (resume) video.play().catch(() => {});
    }, { once: true });
    video.src = url;
    video.load();
  }

  video.addEventListener('play', () => { wantedPlayback = true; });
  video.addEventListener('pause', () => { if (!video.error) wantedPlayback = false; });
  video.addEventListener('error', async () => {
    if (usingCopy) return;
    const time = video.currentTime;
    const resume = wantedPlayback;
    try { useCopy(await readFile(), time, resume); } catch { /* Native controls report the error. */ }
  });

  if (['127.0.0.1', 'localhost', '[::1]'].includes(location.hostname)) {
    const observer = new IntersectionObserver(async ([entry]) => {
      if (!entry.isIntersecting) return;
      observer.disconnect();
      try {
        const url = await readFile();
        if (video.paused && !video.currentTime && !video.seeking) useCopy(url, 0, false);
      } catch { /* Keep the original source available. */ }
    });
    observer.observe(video);
  }
})();
