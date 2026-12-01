(() => {
  const hero=document.querySelector('.opening');
  const screen=hero.querySelector('.opening-screen');
  const video=hero.querySelector('.reel');
  const button=hero.querySelector('#gallery-toggle');
  const overlay=hero.querySelector('.paper-overlay');
  const next=hero.querySelector('.opening-next');
  const narrow=matchMedia('(max-width:640px)');
  const reduced=matchMedia('(prefers-reduced-motion: reduce)');
  let finished=false, wantsPlay=!reduced.matches, visible=false, queued=false;
  const clamp=value=>Math.max(0,Math.min(1,value));
  function paint() {
    queued=false;
    const rect=hero.getBoundingClientRect();
    const traveled=-rect.top/screen.offsetHeight;
    const fade=clamp((traveled-.03)/.72);
    const progress=finished?1:fade;
    const content=clamp((progress-.32)/.68);
    hero.style.setProperty('--dark',progress);
    hero.style.setProperty('--copy',content);
    hero.style.setProperty('--lift',(1-content)*24+'px');
    const readable=reduced.matches || content>.02;
    hero.classList.toggle('readable',readable);
    overlay.inert=!readable;
    next.href=new URL(progress>.88?'#worlds':'#paper',location.href);
    const label=progress>.88?'Explore scenes':'Project overview';
    if(next.firstChild.nodeValue!==label+' ')next.firstChild.nodeValue=label+' ';
    const on=rect.bottom>0 && rect.top<innerHeight && !document.hidden;
    if(on!==visible){visible=on;playIfVisible();}
  }
  function requestPaint(){if(!queued){queued=true;requestAnimationFrame(paint)}}
  function state(){const label=finished?'Replay':video.paused?'Play':'Pause';button.textContent=label;button.setAttribute('aria-label',label+' gallery')}
  function playIfVisible(){if(visible && wantsPlay && !finished)video.play().catch(state);else video.pause();state()}
  function load(){
    const fraction=video.duration?video.currentTime/video.duration:0;
    video.crossOrigin='anonymous';video.src=window.refMediaUrl(narrow.matches?'opening-four.mp4':'opening-grid-hq.mp4');
    video.onloadedmetadata=()=>{if(finished)video.currentTime=video.duration;else if(fraction)video.currentTime=video.duration*fraction;playIfVisible()};
  }
  button.onclick=()=>{
    if(finished){hero.classList.remove('auto-reveal');finished=false;wantsPlay=true;video.currentTime=0;if(!reduced.matches)hero.scrollIntoView({behavior:'instant'});paint();}
    else wantsPlay=video.paused;
    playIfVisible();
  };
  video.onplay=video.onpause=state;
  video.onended=()=>{finished=true;wantsPlay=false;hero.classList.add('auto-reveal');state();paint()};
  reduced.addEventListener('change',()=>{wantsPlay=!reduced.matches&&!finished;paint();playIfVisible()});
  narrow.addEventListener('change',load);
  addEventListener('scroll',requestPaint,{passive:true});
  addEventListener('resize',requestPaint);
  document.addEventListener('visibilitychange',paint);
  load();paint();
})();
