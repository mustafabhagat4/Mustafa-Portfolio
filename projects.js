(() => {
  'use strict';
  const section=document.querySelector('#work');
  const sticky=section.querySelector('.work-sticky');
  const viewport=section.querySelector('.horizontal-viewport');
  const track=section.querySelector('.horizontal-track');
  const panels=[...section.querySelectorAll('.case-study')];
  const tabs=[...section.querySelectorAll('[role="tab"]')];
  const previous=section.querySelector('#previous-project');
  const next=section.querySelector('#next-project');
  const progress=section.querySelector('.work-progress span');
  const hint=section.querySelector('.horizontal-hint');
  const reduced=matchMedia('(prefers-reduced-motion: reduce)');
  const desktop=matchMedia('(min-width: 992px) and (min-height: 850px)');
  let pinned=false,index=0,range=0,travel=0,raf=0;
  const clamp=(n,a,b)=>Math.max(a,Math.min(b,n));
  const headerHeight=()=>document.querySelector('.site-header').offsetHeight;
  function select(i){
    index=clamp(i,0,panels.length-1);
    tabs.forEach((tab,n)=>{tab.setAttribute('aria-selected',String(n===index));tab.tabIndex=n===index?0:-1;panels[n].inert=n!==index;});
    previous.disabled=index===0;next.disabled=index===panels.length-1;
    section.dataset.activeProject=panels[index].id;
  }
  function update(){
    raf=0;
    if(pinned){const top=section.getBoundingClientRect().top;const p=clamp((headerHeight()-top)/range,0,1);track.style.transform=`translate3d(${-p*travel}px,0,0)`;progress.style.transform=`scaleX(${(1+p*(panels.length-1))/panels.length})`;select(Math.round(p*(panels.length-1)));}
    else {const p=viewport.scrollLeft/Math.max(1,viewport.clientWidth);select(Math.round(p));progress.style.transform=`scaleX(${(index+1)/panels.length})`;}
  }
  function requestUpdate(){if(!raf)raf=requestAnimationFrame(update);}
  function configure(){
    pinned=desktop.matches&&!reduced.matches;
    section.classList.toggle('is-pinned',pinned);
    track.style.transform='';viewport.scrollLeft=0;
    travel=viewport.clientWidth*(panels.length-1);range=Math.max(1,travel*.8);
    section.style.height=pinned?`${sticky.offsetHeight+range}px`:'';
    hint.textContent=pinned?'Scroll down to move across the projects':'Swipe or choose a project';
    if(!pinned)viewport.scrollLeft=index*viewport.clientWidth;
    update();
  }
  function goTo(i,focusTab=false){
    i=clamp(i,0,panels.length-1);
    const behavior=reduced.matches?'instant':'smooth';
    if(pinned){const top=scrollY+section.getBoundingClientRect().top-headerHeight()+range*i/(panels.length-1);window.scrollTo({top,behavior});}
    else viewport.scrollTo({left:i*viewport.clientWidth,behavior});
    if(focusTab)tabs[i].focus({preventScroll:true});
    if(reduced.matches)select(i);
  }
  tabs.forEach((tab,i)=>{tab.addEventListener('click',()=>goTo(i));tab.addEventListener('keydown',event=>{let target=i;if(event.key==='ArrowRight')target=(i+1)%tabs.length;else if(event.key==='ArrowLeft')target=(i+tabs.length-1)%tabs.length;else if(event.key==='Home')target=0;else if(event.key==='End')target=tabs.length-1;else return;event.preventDefault();goTo(target,true);});});
  previous.addEventListener('click',()=>goTo(index-1));next.addEventListener('click',()=>goTo(index+1));
  viewport.addEventListener('keydown',event=>{if(event.target!==viewport)return;if(event.key==='ArrowRight'){event.preventDefault();goTo(index+1);}else if(event.key==='ArrowLeft'){event.preventDefault();goTo(index-1);}});
  viewport.addEventListener('scroll',requestUpdate,{passive:true});window.addEventListener('scroll',requestUpdate,{passive:true});
  let resizeTimer;window.addEventListener('resize',()=>{clearTimeout(resizeTimer);resizeTimer=setTimeout(configure,120);},{passive:true});desktop.addEventListener('change',configure);reduced.addEventListener('change',configure);
  document.fonts.ready.then(configure);configure();
  window.PortfolioProjects={getState:()=>({pinned,index,project:panels[index].id,range,travel,sectionTop:scrollY+section.getBoundingClientRect().top,transform:track.style.transform}),goTo};
})();
