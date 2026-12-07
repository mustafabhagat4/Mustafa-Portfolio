(() => {
  'use strict';
  const canvas=document.createElement('canvas');canvas.id='page-particles';canvas.setAttribute('aria-hidden','true');document.body.append(canvas);
  const ctx=canvas.getContext('2d');if(!ctx)return;
  const header=document.querySelector('.site-header'),hero=document.querySelector('#home');
  const reduced=matchMedia('(prefers-reduced-motion: reduce)'),fine=matchMedia('(hover: hover) and (pointer: fine)');
  const clamp=(v,a,b)=>Math.max(a,Math.min(b,v));
  const random=n=>{const v=Math.sin(n*127.1+311.7)*43758.5453;return v-Math.floor(v);};
  let width=0,height=0,points=[],raf=0,lastTime=0,frames=0,scrollImpulse=0,lastScroll=scrollY,navTarget=null,navGain=0,navRect=null,peak=0;
  const pointer={x:-1000,y:-1000,dx:0,dy:0,active:false};
  function updateHeader(){header.classList.toggle('is-past-hero',hero.getBoundingClientRect().bottom<header.offsetHeight+35);header.classList.toggle('is-glass',scrollY>28);}
  function resize(){
    cancelAnimationFrame(raf);raf=0;
    const quality=window.PortfolioPerformance?.getProfile()??{density:1,dpr:1.75};
    width=innerWidth;height=innerHeight;const dpr=Math.min(devicePixelRatio||1,quality.dpr);canvas.width=Math.round(width*dpr);canvas.height=Math.round(height*dpr);ctx.setTransform(dpr,0,0,dpr,0,0);
    const count=Math.round(clamp(Math.round(width*height/(width<768?2200:2000)),160,900)*quality.density);
    points=Array.from({length:count},(_,i)=>({x:random(i*3+1)*width,y:random(i*3+2)*height,dx:0,dy:0,vx:0,vy:0,heat:0,r:.4+random(i*3+3)*.65,depth:.2+random(i+13)*.8,warm:i%5===0}));
    updateHeader();draw(performance.now(),true);
  }
  function wake(){if(raf||reduced.matches||document.hidden)return;lastTime=performance.now();raf=requestAnimationFrame(draw);}
  function draw(now,staticOnly=false){
    raf=0;ctx.clearRect(0,0,width,height);if(reduced.matches)return;frames++;
    if(!staticOnly)window.PortfolioPerformance?.reportFrame(now);
    const step=clamp((now-lastTime)/16.667||1,.5,2);lastTime=now;
    const deltaX=pointer.dx,deltaY=pointer.dy;pointer.dx=pointer.dy=0;const speed=Math.hypot(deltaX,deltaY);
    navGain+=(Number(!!navTarget)-navGain)*.12;if(navTarget)navRect=navTarget.getBoundingClientRect();
    let energy=0;peak=0;
    for(const p of points){
      if(!staticOnly){
        p.vx-=p.dx*.035*step;p.vy-=p.dy*.035*step;
        if(pointer.active&&speed>.01){const x=p.x+p.dx-pointer.x,y=p.y+p.dy-pointer.y,d=Math.hypot(x,y)+.01;if(d<145){const influence=Math.exp(-d*d/(2*55*55));p.vx+=(deltaX*.055+x/d*speed*.1)*influence;p.vy+=(deltaY*.055+y/d*speed*.1)*influence;p.heat=Math.min(1,p.heat+influence*Math.min(speed/10,1)*.45);}}
        p.vy-=scrollImpulse*p.depth*.035;
        if(navRect&&navGain>.002){const cx=navRect.left+navRect.width/2,cy=navRect.top+navRect.height/2,dx=p.x-cx,dy=p.y-cy,d=Math.hypot(dx,dy)+.01;const influence=Math.exp(-Math.pow(d/(navRect.width*.6+35),2))*navGain;p.vx+=dx/d*influence*.25;p.vy+=dy/d*influence*.25;p.heat=Math.max(p.heat,influence*.65);}
        p.vx*=Math.pow(.86,step);p.vy*=Math.pow(.86,step);p.dx+=p.vx*step;p.dy+=p.vy*step;p.heat*=Math.pow(.95,step);
        if(Math.abs(p.dx)<.015&&Math.abs(p.vx)<.015){p.dx=0;p.vx=0;}if(Math.abs(p.dy)<.015&&Math.abs(p.vy)<.015){p.dy=0;p.vy=0;}
      }
      const alpha=(p.warm?.12:.095)+p.heat*.5;ctx.fillStyle=p.warm||p.heat>.13?`rgba(255,151,77,${alpha})`:`rgba(235,229,221,${alpha})`;ctx.beginPath();ctx.arc(p.x+p.dx,p.y+p.dy,p.r*(1+p.heat*.35),0,Math.PI*2);ctx.fill();
      energy=Math.max(energy,Math.abs(p.vx)+Math.abs(p.vy)+Math.abs(p.dx)*.04+Math.abs(p.dy)*.04+p.heat);peak=Math.max(peak,p.heat);
    }
    scrollImpulse*=.5;
    if(!staticOnly&&(energy>.018||Math.abs(scrollImpulse)>.02||navGain>.002))raf=requestAnimationFrame(draw);
  }
  window.addEventListener('pointermove',event=>{if(!fine.matches||reduced.matches||event.pointerType==='touch')return;if(pointer.active){pointer.dx+=event.clientX-pointer.x;pointer.dy+=event.clientY-pointer.y;}pointer.x=event.clientX;pointer.y=event.clientY;pointer.active=true;wake();},{passive:true});
  document.documentElement.addEventListener('pointerleave',()=>{pointer.active=false;pointer.dx=pointer.dy=0;});
  window.addEventListener('scroll',()=>{const next=scrollY;scrollImpulse+=clamp(next-lastScroll,-90,90);lastScroll=next;updateHeader();wake();},{passive:true});
  for(const link of header.querySelectorAll('a,button')){link.addEventListener('pointerenter',()=>{if(!fine.matches)return;navTarget=link;wake();});link.addEventListener('pointerleave',()=>{navTarget=null;wake();});}
  header.addEventListener('pointermove',event=>{const shell=header.querySelector('.nav-shell'),rect=shell.getBoundingClientRect();shell.style.setProperty('--glass-x',`${event.clientX-rect.left}px`);},{passive:true});
  let resizeTimer;window.addEventListener('resize',()=>{clearTimeout(resizeTimer);resizeTimer=setTimeout(resize,120);},{passive:true});
  reduced.addEventListener('change',()=>{cancelAnimationFrame(raf);raf=0;navTarget=null;navGain=0;pointer.active=false;resize();});
  window.addEventListener('portfolio:quality',resize);
  document.addEventListener('visibilitychange',()=>{if(document.hidden){cancelAnimationFrame(raf);raf=0;}else wake();});
  resize();
  window.PortfolioAtmosphere={getState:()=>({count:points.length,heat:peak,frames,running:!!raf,navTarget:navTarget?.textContent.trim()??null,navGain,reducedMotion:reduced.matches,throughoutPage:true,grid:false})};
})();
