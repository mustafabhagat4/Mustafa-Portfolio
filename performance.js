(() => {
  'use strict';
  const profiles=[
    {name:'High',density:1,dpr:1.75,columns:144},
    {name:'Balanced',density:.74,dpr:1.4,columns:120},
    {name:'Light',density:.48,dpr:1.15,columns:96},
    {name:'Essential',density:.28,dpr:1,columns:76}
  ];
  let tier=0,last=0,windowStart=0,lastChange=-Infinity,measuredFPS=null,recovery=0,changes=0;
  let intervals=[];
  function reportFrame(now){
    if(document.hidden||!document.hasFocus()){last=0;intervals=[];windowStart=0;return;}
    if(last&&now-last<4)return;
    const delta=last?now-last:0;last=now;
    if(delta<5||delta>220){if(delta>220){intervals=[];windowStart=now;}return;}
    if(!windowStart)windowStart=now;
    intervals.push(delta);
    if(now-windowStart<1600||intervals.length<12)return;
    const sorted=intervals.slice().sort((a,b)=>a-b);
    const median=sorted[Math.floor(sorted.length/2)];
    const upper=sorted[Math.floor(sorted.length*.8)];
    measuredFPS=Math.round(1000/(median*.7+upper*.3));
    let next=tier;
    if(now-lastChange>5200){
      const threshold=[43,37,30,0][tier];
      if(measuredFPS<threshold){next=Math.min(3,tier+(measuredFPS<23?2:1));recovery=0;}
      else if(measuredFPS>56&&tier>0){recovery++;if(recovery>=3&&now-lastChange>11000){next=tier-1;recovery=0;}}
      else recovery=0;
    }
    intervals=[];windowStart=now;
    if(next!==tier){tier=next;changes++;lastChange=now;window.dispatchEvent(new CustomEvent('portfolio:quality',{detail:{tier,...profiles[tier],measuredFPS}}));}
  }
  function resetSample(){last=0;intervals=[];windowStart=0;}
  document.addEventListener('visibilitychange',resetSample);window.addEventListener('focus',resetSample);
  window.PortfolioPerformance={reportFrame,getProfile:()=>profiles[tier],getState:()=>({tier,...profiles[tier],measuredFPS,samples:intervals.length,changes})};
})();
