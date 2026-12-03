(() => {
  const wall=document.querySelector('.review-window');
  const group=wall.firstElementChild, toggle=document.querySelector('.wall-toggle');
  const reduced=(window.hhMotionPreference || matchMedia('(prefers-reduced-motion: reduce)'));
  const copy=group.cloneNode(true);
  copy.setAttribute('aria-hidden','true');
  copy.inert=true;
  let paused=false,visible=false,frame=0,last=0,fraction=0;
  function tick(now){
    fraction+=Math.min(now-last,64)*.019;
    const step=Math.floor(fraction);
    fraction-=step;
    last=now;
    if(step)wall.scrollTop=(wall.scrollTop+step)%group.offsetHeight;
    frame=requestAnimationFrame(tick);
  }
  function update(){
    cancelAnimationFrame(frame);
    if(paused||reduced.matches||!visible||document.hidden||wall.matches(':hover,:focus-within'))return;
    last=performance.now();
    frame=requestAnimationFrame(tick);
  }
  function configure(){
    if(paused||reduced.matches)copy.remove();else wall.append(copy);
    toggle.hidden=reduced.matches;
    toggle.textContent=paused?'Resume scrolling':'Pause scrolling';
    update();
  }
  toggle.onclick=()=>{paused=!paused;configure()};
  for(const event of ['mouseenter','mouseleave','focusin','focusout'])wall.addEventListener(event,()=>queueMicrotask(update));
  document.addEventListener('visibilitychange',update);
  reduced.addEventListener('change',configure);
  new IntersectionObserver(([entry])=>{visible=entry.isIntersecting;update()}).observe(wall);
  configure();
})();
