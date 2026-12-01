(() => {
  const worlds = window.REF_RENDERER_DATA.worlds;
  const board = document.querySelector('.world-board');
  const byId = id => document.getElementById(id);
  const camera = byId('paired-video');
  const geometry = byId('geometry-view').getContext('2d');
  const play = byId('pair-play'), seek = byId('pair-seek');
  const trays = byId('ref-tray'), layers = board.querySelectorAll('.outlines');
  const source = new URL(board.dataset.assets, document.baseURI);
  let world, tiles = [], selected = null, version = 0, lastFrame = -1;
  const pair=board.querySelector('.pair'), screens=pair.querySelectorAll('.screen');
  let mediaRequest, objectURL, queuedFrame=null, failed=false;
  let callback = null, ready = false;
  const picker = byId('world-scenes');
  let worldIndex = 0;
  const reducedMotion = matchMedia('(prefers-reduced-motion: reduce)');
  let inView = false;
  let wantsPlay = !reducedMotion.matches;

  function updatePlayback() {
    if (!ready || !inView || document.hidden || !wantsPlay) {
      camera.pause();
      return;
    }
    camera.play().catch(error => {
      if (error.name === 'NotAllowedError') wantsPlay = false;
      syncButton();
    });
  }
  worlds.forEach((item, index) => {
    const button = document.createElement('button');
    button.type = 'button';
    button.dataset.index = index;
    button.title = item.name;
    button.setAttribute('aria-label', item.name);
    const image = new Image();
    image.alt = '';
    image.loading = 'lazy';
    image.src = 'assets/scene-thumbs/' + item.id + '.webp';
    button.append(image);
    picker.querySelector('.scene-track').append(button);
  });
  function placeBox(ref, box, layer) {
    const [left,top,right,bottom] = box;
    const target = document.createElement('div');
    target.className = 'target';
    Object.assign(target.style, { left:left*100+'%', top:top*100+'%', width:(right-left)*100+'%', height:(bottom-top)*100+'%' });
    const n = document.createElement('span'); n.textContent=ref.index;
    target.append(n); layer.append(target);
  }
  function render(time) {
    if (!ready || camera.readyState < 2 || (selected!==null && camera.paused)) return;
    const frame=Math.max(0,Math.min(world.frames-1,Math.round(time*world.fps)));
    geometry.drawImage(camera, camera.videoWidth/2,0,camera.videoWidth/2,camera.videoHeight,0,0,1344,768);
    if (queuedFrame!==null && frame!==queuedFrame && camera.paused) return;
    queuedFrame=null;
    pair.classList.remove('show-poster');
    paintFrame(frame);
  }
  function paintFrame(frame) {
    if (frame === lastFrame) return;
    lastFrame=frame;seek.value=frame;
    byId('pair-clock').textContent=(frame/world.fps).toFixed(2)+' / '+((world.frames-1)/world.fps).toFixed(2)+' s';
    layers.forEach(l=>l.replaceChildren());
    world.references.forEach((ref,i) => {
      const box=ref.boxes[frame] || (frame===ref.anchor_frame ? ref.anchor_box : null);
      const exact=frame===ref.anchor_frame;
      // Keep the numbered outline briefly visible after binding, using that frame's moving box.
      const recent=frame>ref.anchor_frame && frame-ref.anchor_frame<=7 && !camera.paused;
      const hot=Boolean(box && (exact || recent) && (selected===null || selected===i));
      tiles[i].dataset.visible=Boolean(box);tiles[i].dataset.anchor=hot;
      if (hot) layers.forEach(l=>placeBox(ref,box,l));
    });
  }
  function frameLoop() {
    if (!camera.requestVideoFrameCallback || callback!==null) return;
    callback=camera.requestVideoFrameCallback((_,info)=>{
      callback=null;render(info.mediaTime);if (!camera.paused) frameLoop();
    });
  }
  function go(frame) {
    lastFrame=-1;queuedFrame=frame;
    camera.currentTime=(frame+0.1)/world.fps;
  }
  function inspect(i) {
    wantsPlay=false;camera.pause();selected=i;
    const frame=world.references[i].anchor_frame;
    showAnchor(frame);
    go(frame);paintFrame(frame);syncButton();
  }
  function syncButton(){
    if(failed){play.textContent='Retry';return}
    play.textContent=camera.ended?'Replay':camera.paused?'Play':'Pause';
  }
  function showAnchor(frame){
    const suffix=frame===world.references[0].anchor_frame?'':'-f'+frame;
    const url='world-board/'+world.id+suffix+'.jpg';
    screens.forEach(screen=>screen.style.backgroundImage='url("'+url+'")');
    pair.classList.add('show-poster');
  }
  async function changeWorld(){
    const token=++version;camera.pause();camera.onloadeddata=null;camera.onerror=null;mediaRequest?.abort();camera.removeAttribute('src');camera.load();if(objectURL){URL.revokeObjectURL(objectURL);objectURL=null;}queuedFrame=null;failed=false;ready=false;selected=null;lastFrame=-1;
    if (callback!==null){camera.cancelVideoFrameCallback(callback);callback=null;}
    world=worlds[worldIndex];seek.max=world.frames-1;seek.disabled=play.disabled=true;
    trays.replaceChildren();layers.forEach(l=>l.replaceChildren());geometry.clearRect(0,0,1344,768);
    tiles=world.references.map((r,i)=>{
      const b=document.createElement('button');b.type='button';b.className='ref-tile';b.disabled=true;
      b.setAttribute('aria-label',r.short+', inspect anchor at '+r.anchor_sec.toFixed(2)+' seconds');
      b.title = b.getAttribute('aria-label');
      b.innerHTML='<span class="ref-id"></span><i class="dot status-dot"></i><img alt="">';
      b.querySelector('.ref-id').textContent=r.index;b.querySelector('img').src=new URL(r.cutout,source);
      b.onclick=()=>inspect(i);trays.append(b);return b;
    });
    const first=world.references[0].anchor_frame;
    const base='world-board/'+world.id;
    pair.classList.remove('show-poster');
    screens.forEach(screen => screen.style.backgroundImage = '');
    paintFrame(0);
    function fail(){
      if(token!==version)return;
      failed=true;ready=false;play.disabled=false;
      showAnchor(first);paintFrame(first);syncButton();
    }
    camera.onerror=fail;
    camera.onloadeddata=()=>{
      if(token!==version)return;
      ready=true;seek.disabled=play.disabled=false;tiles.forEach(b=>b.disabled=false);
      render(camera.currentTime);syncButton();updatePlayback();
    };
    try {
      let url=window.refMediaUrl(base+'.mp4');
      camera.crossOrigin='anonymous';
      if(window.refIsLocalDev && window.refIsLocalDev() && !window.REF_RENDERER_MEDIA_BASE){
        mediaRequest=new AbortController();
        const response=await fetch(url,{signal:mediaRequest.signal});
        if(!response.ok)throw new Error('Video fetch failed');
        const blob=await response.blob();
        if(token!==version)return;
        objectURL=URL.createObjectURL(blob);url=objectURL;
      }
      camera.src=url;camera.load();
    }catch(error){if(error.name!=='AbortError')fail();}
    syncButton();
  }
  play.onclick=()=>{
    if (failed){wantsPlay=true;changeWorld();return;}
    wantsPlay=camera.paused;
    if (wantsPlay) {
      selected=null;
      lastFrame=-1;
      if (camera.ended) go(0);
    }
    updatePlayback();
  };
  seek.oninput=()=>{wantsPlay=false;camera.pause();selected=null;go(Number(seek.value));syncButton()};
  camera.onseeked=()=>{render(camera.currentTime);frameLoop()};
  camera.onplay=()=>{syncButton();frameLoop()};
  camera.onpause=()=>{lastFrame=-1;render(camera.currentTime);syncButton()};
  camera.onended=()=>{lastFrame=-1;render(camera.currentTime);syncButton()};
  camera.ontimeupdate=()=>{if(camera.paused || !camera.requestVideoFrameCallback)render(camera.currentTime)};
  camera.loop = !reducedMotion.matches;
  new IntersectionObserver(([entry]) => {
    inView = entry.isIntersecting && entry.intersectionRatio >= 0.15;
    updatePlayback();
  }, { threshold: [0, 0.15] }).observe(pair);
  document.addEventListener('visibilitychange', updatePlayback);
  reducedMotion.addEventListener('change', () => {
    camera.loop = !reducedMotion.matches;
    wantsPlay = !reducedMotion.matches;
    updatePlayback();
  });
  enhanceSceneStrip(picker, button => {
    wantsPlay = !reducedMotion.matches;
    worldIndex = Number(button.dataset.index);
    changeWorld();
  });
  changeWorld();
})();
