(() => {
  'use strict';
  const reduced=matchMedia('(prefers-reduced-motion: reduce)');
  const headings=[...document.querySelectorAll('h1,h2,.case-copy h3,.experience-entry h3,.education-entry h3,.skill-group h3')];
  const copy=[...document.querySelectorAll('.hero-intro,.section-heading>p,.case-summary,.case-copy li,.case-tools,.experience-entry>p,.education-entry>p,.skill-group>p,.about-copy>p,.creator-stat,.credentials>div,.contact-bottom')];
  const targets=[...headings,...copy],animations=new Set();let revealed=0;
  for(const heading of headings){
    const lines=heading.innerHTML.split(/<br\s*\/?>/i);
    heading.innerHTML=lines.map(line=>`<span class="type-line"><span class="type-ink">${line}</span></span>`).join('');
    heading.classList.add('type-reveal');
  }
  copy.forEach(element=>element.classList.add('copy-reveal'));
  function play(element){
    if(element.classList.contains('is-revealed'))return;
    element.classList.add('is-revealed');revealed++;
    if(reduced.matches)return;
    const inks=element.classList.contains('type-reveal')?[...element.querySelectorAll('.type-ink')]:[element];
    for(const [index,ink]of inks.entries()){
      const heading=element.classList.contains('type-reveal');
      const animation=ink.animate([{transform:heading?'translateY(112%)':'translateY(17px)',opacity:0},{transform:'translateY(0)',opacity:1}],{duration:heading?900:650,delay:index*85,easing:'cubic-bezier(.16,1,.3,1)',fill:'both'});
      animations.add(animation);
      animation.finished.then(()=>{animations.delete(animation);animation.cancel();}).catch(()=>animations.delete(animation));
    }
  }
  const observer=new IntersectionObserver(entries=>{for(const entry of entries)if(entry.isIntersecting){play(entry.target);observer.unobserve(entry.target);}},{threshold:.14,rootMargin:'0px 0px -24px 0px'});
  if(reduced.matches)targets.forEach(play);else targets.forEach(element=>observer.observe(element));
  document.addEventListener('focusin',event=>{const parent=event.target.closest('.copy-reveal,.type-reveal');if(parent)play(parent);});
  reduced.addEventListener('change',()=>{if(!reduced.matches)return;observer.disconnect();targets.forEach(play);for(const animation of animations){animation.cancel();}animations.clear();});
  window.PortfolioTypography={getState:()=>({targets:targets.length,revealed,activeAnimations:animations.size,reducedMotion:reduced.matches,style:'line-mask-and-lift'})};
})();
