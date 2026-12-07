(() => {
  'use strict';
  const hero = document.querySelector('#home');
  const frame = document.querySelector('#portrait');
  const image = frame.querySelector('img');
  const reduced = matchMedia('(prefers-reduced-motion: reduce)');
  const finePointer = matchMedia('(hover: hover) and (pointer: fine)');
  const clamp = (v, lo, hi) => Math.max(lo, Math.min(hi, v));
  const canvas = document.createElement('canvas');
  canvas.className = 'hero-particles';
  canvas.setAttribute('aria-hidden', 'true');
  hero.prepend(canvas);
  const gl = canvas.getContext('webgl2', {alpha:true, antialias:false, premultipliedAlpha:true, powerPreference:'low-power'});
  let renderer = null;

  function shader(type, source) {
    const result = gl.createShader(type); gl.shaderSource(result, source); gl.compileShader(result);
    if (!gl.getShaderParameter(result, gl.COMPILE_STATUS)) throw new Error(gl.getShaderInfoLog(result));
    return result;
  }
  function program(vertex, fragment) {
    const result = gl.createProgram();
    gl.attachShader(result, shader(gl.VERTEX_SHADER, vertex));
    gl.attachShader(result, shader(gl.FRAGMENT_SHADER, fragment));gl.linkProgram(result);
    if (!gl.getProgramParameter(result, gl.LINK_STATUS)) throw new Error(gl.getProgramInfoLog(result));
    return result;
  }
  const vertexSource = `#version 300 es
    precision highp float;
    layout(location=0) in vec2 a_position;
    layout(location=1) in float a_brightness;
    layout(location=2) in float a_seed;
    layout(location=3) in float a_figure;
    uniform vec2 u_resolution;
    uniform float u_dpr, u_time, u_scroll, u_intro;
    uniform sampler2D u_field;
    uniform vec2 u_focus;
    uniform vec4 u_rings[4];
    uniform vec4 u_button;
    uniform float u_buttonGain;
    out vec4 v_color;
    float hash(float v){return fract(sin(v*127.1+311.7)*43758.5453);}
    void main(){
      vec2 p=a_position;
      vec3 field=texture(u_field,p/u_resolution).rgb;
      vec2 velocity=(field.rg-.5)*84.;
      float heat=field.b;
      float gain=mix(1.,.22,a_figure);
      p+=velocity*gain;
      for(int i=0;i<4;i++){
        if(u_rings[i].w>.5){
          vec2 direction=a_position-u_rings[i].xy;
          float distance=length(direction)+.01;
          float influence=exp(-pow((distance-u_rings[i].z*720.)/40.,2.))*max(0.,1.-u_rings[i].z/1.8);
          p+=direction/distance*influence*mix(24.,7.,a_figure);
          heat+=influence*.75;
        }
      }
      vec2 buttonCenter=u_button.xy+u_button.zw*.5;
      vec2 local=a_position-buttonCenter;
      vec2 q=abs(local)-u_button.zw*.5;
      float edgeDistance=length(max(q,0.))+min(max(q.x,q.y),0.);
      vec2 normal=normalize(local+vec2(.01));
      vec2 tangent=vec2(-normal.y,normal.x);
      float warp=exp(-pow(edgeDistance/54.,2.))*u_buttonGain;
      float angle=atan(local.y,local.x);
      p+=(normal*(6.+2.*sin(angle*3.+u_time*2.))+tangent*5.)*warp*mix(1.,.25,a_figure);
      heat+=warp*.55;
      float random=hash(a_seed*9.1);
      float travel=pow(u_scroll,1.3)*(150.+1100.*random);
      p+=vec2(.45*travel,-travel)+vec2(sin(a_seed*80.+u_time),cos(a_seed*60.+u_time))*30.*u_scroll;
      float reveal=smoothstep(random*.16,.72+random*.28,u_intro);
      p+=vec2((random-.5)*65.,45.+random*90.)*(1.-reveal);
      float fade=1.-smoothstep(.15,.95,u_scroll*(.55+random));
      vec3 ivory=vec3(.953,.929,.906)*(.32+.68*pow(a_brightness,.55));
      vec3 base=mix(vec3(.87,.84,.81),ivory,a_figure);
      vec3 warm=mix(vec3(1.,.416,.102),vec3(1.,.239,.498),clamp(a_position.x/u_resolution.x,0.,1.));
      base=mix(base,warm,clamp(heat*mix(.9,.48,a_figure),0.,1.));
      float alpha=mix(.06,.18+.77*pow(a_brightness,1.15),a_figure);
      alpha+=heat*mix(.45,.12,a_figure);
      v_color=vec4(base,clamp(alpha*fade*reveal,0.,1.));
      gl_Position=vec4(p/u_resolution*vec2(2.,-2.)+vec2(-1.,1.),0.,1.);
      gl_PointSize=(mix(.9,1.35,a_figure)+heat*mix(1.35,.15,a_figure))*u_dpr;
    }`;
  const fragmentSource = `#version 300 es
    precision highp float;
    in vec4 v_color;out vec4 color;
    void main(){float r=length(gl_PointCoord-.5);if(r>.5)discard;float a=v_color.a*(1.-smoothstep(.28,.5,r));color=vec4(v_color.rgb*a,a);}`;
  const lensVertex = `#version 300 es
    precision highp float;
    uniform vec2 u_resolution,u_lens;
    uniform float u_radius;
    void main(){vec2 positions[6]=vec2[6](vec2(-1.,-1.),vec2(1.,-1.),vec2(-1.,1.),vec2(-1.,1.),vec2(1.,-1.),vec2(1.,1.));vec2 p=u_lens+positions[gl_VertexID]*u_radius*1.85;gl_Position=vec4(p/u_resolution*vec2(2.,-2.)+vec2(-1.,1.),0.,1.);}`;
  const lensFragment = `#version 300 es
    precision highp float;
    uniform sampler2D u_image;
    uniform vec2 u_resolution, u_lens, u_velocity;
    uniform vec4 u_imageRect;
    uniform float u_dpr,u_radius,u_alpha,u_time;
    out vec4 color;
    vec4 samplePortrait(vec2 p){vec2 uv=(p-u_imageRect.xy)/u_imageRect.zw;if(any(lessThan(uv,vec2(0.)))||any(greaterThan(uv,vec2(1.))))return vec4(0.);return texture(u_image,uv);}
    float smoothUnion(float a,float b,float k){float h=clamp(.5+.5*(b-a)/k,0.,1.);return mix(b,a,h)-k*h*(1.-h);}
    void main(){
      vec2 p=vec2(gl_FragCoord.x/u_dpr,u_resolution.y-gl_FragCoord.y/u_dpr);
      vec2 delta=p-u_lens;
      float speed=length(u_velocity);
      vec2 direction=speed>.001?u_velocity/speed:vec2(1.,0.);
      vec2 rotated=vec2(dot(delta,direction),dot(delta,vec2(-direction.y,direction.x)));
      float stretch=1.+min(.14,speed*.007);
      float angle=atan(delta.y,delta.x);
      float wobble=(sin(angle*3.-u_time*3.)+sin(angle*5.+u_time*2.))*.011*min(speed/7.,1.);
      float mainDistance=length(rotated/vec2(stretch,1./stretch))-u_radius*(1.+wobble);
      vec2 tailOffset=clamp(u_velocity*2.2,vec2(-u_radius*.65),vec2(u_radius*.65));
      float tailDistance=length(delta+tailOffset)-u_radius*.57;
      float distance=smoothUnion(mainDistance,tailDistance,u_radius*.37);
      if(distance>3.||u_radius<1.)discard;
      float t=clamp(length(delta)/u_radius,0.,1.);
      float height=sqrt(max(0.,1.-t*t));
      vec2 source=u_lens+delta*(1.-.30*height)+normalize(delta+vec2(.001))*pow(t,12.)*.7;
      vec2 edge=normalize(delta+vec2(.001))*pow(t,14.)*.45;
      vec4 center=samplePortrait(source);
      vec3 rgb=vec3(samplePortrait(source+edge).r,center.g,samplePortrait(source-edge).b);
      float light=pow(clamp(dot(normalize(delta+vec2(.001)),normalize(vec2(-.65,-1.)))*.5+.5,0.,1.),4.);
      float rim=exp(-pow(distance/1.15,2.));
      float inside=1.-smoothstep(-3.,.75,distance);
      float imageAlpha=center.a*inside*u_alpha;
      vec3 specular=vec3(.96,.91,.84)*rim*(.10+.52*light);
      float glassAlpha=rim*(.12+.38*light)*u_alpha;
      color=vec4(rgb*imageAlpha+specular*u_alpha,clamp(imageAlpha+glassAlpha,0.,1.));
    }`;

  class PortraitRenderer {
    constructor(){
      this.pointProgram=program(vertexSource,fragmentSource);this.lensProgram=program(lensVertex,lensFragment);
      this.pointVAO=gl.createVertexArray();this.lensVAO=gl.createVertexArray();this.buffer=gl.createBuffer();
      this.fieldTexture=gl.createTexture();this.imageTexture=gl.createTexture();
      this.pointer={x:0,y:0,dx:0,dy:0,active:false,last:0,blocked:false,keyboard:false};
      this.lens={x:0,y:0,vx:0,vy:0,size:0,sizeVelocity:0};this.clicks=[];this.button=null;this.buttonGain=0;
      this.started=performance.now();this.visible=true;this.raf=0;this.lastTime=0;this.accumulator=0;this.count=0;this.heatPeak=0;this.progress=0;
      gl.bindTexture(gl.TEXTURE_2D,this.imageTexture);
      gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MIN_FILTER,gl.LINEAR);gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MAG_FILTER,gl.LINEAR);
      gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_WRAP_S,gl.CLAMP_TO_EDGE);gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_WRAP_T,gl.CLAMP_TO_EDGE);
      gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL,false);gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA,gl.RGBA,gl.UNSIGNED_BYTE,image);
      this.rebuild();this.bind();this.wake();
    }
    uniform(p,name){this.locations??=new WeakMap();if(!this.locations.has(p))this.locations.set(p,new Map());const map=this.locations.get(p);if(!map.has(name))map.set(name,gl.getUniformLocation(p,name));return map.get(name);}
    rebuild(){
      const previousWidth=this.w;
      const heroRect=hero.getBoundingClientRect(),frameRect=frame.getBoundingClientRect();
      const quality=window.PortfolioPerformance?.getProfile()??{density:1,dpr:1.75,columns:144};
      this.w=hero.clientWidth;this.h=hero.clientHeight;this.dpr=Math.min(devicePixelRatio||1,quality.dpr);this.narrow=this.w<760;this.density=quality.density;
      canvas.width=Math.round(this.w*this.dpr);canvas.height=Math.round(this.h*this.dpr);
      const scale=(this.narrow?Math.max(frameRect.width/image.naturalWidth,frameRect.height/image.naturalHeight)*1.2:Math.min(frameRect.width/image.naturalWidth,frameRect.height/image.naturalHeight)*1.22);
      const iw=image.naturalWidth*scale,ih=image.naturalHeight*scale;
      this.imageRect=[frameRect.left-heroRect.left+(frameRect.width-iw)/2,frameRect.top-heroRect.top,iw,ih];
      this.focus=[this.imageRect[0]+iw*.59,this.imageRect[1]+ih*.32];
      if(!previousWidth||Math.abs(previousWidth-this.w)>1){this.lens.x=this.focus[0];this.lens.y=this.focus[1];this.pointer.active=false;this.pointer.keyboard=false;this.pointer.dx=this.pointer.dy=0;}
      const sampling=document.createElement('canvas');sampling.width=Math.ceil(this.w);sampling.height=Math.ceil(this.h);
      const context=sampling.getContext('2d',{willReadFrequently:true});context.drawImage(image,...this.imageRect);
      const pixels=context.getImageData(0,0,sampling.width,sampling.height).data;
      const points=[];const brightnessAt=(x,y)=>{const i=(Math.floor(y)*sampling.width+Math.floor(x))*4;const bottom=clamp((frameRect.bottom-heroRect.top-y)/(frameRect.height*.17),0,1);const viewportEdge=clamp(Math.min(x,this.w-x)/42,0,1);const sourceEdge=clamp(Math.min(x-this.imageRect[0],this.imageRect[0]+iw-x)/(iw*.075),0,1);return pixels[i]/255*(pixels[i+3]/255)*bottom*viewportEdge*sourceEdge;};
      const add=(x,y,b,figure)=>{const seed=((Math.sin(x*12.9898+y*78.233)*43758.5453)%1+1)%1;points.push(x,y,b,seed,figure);};
      const budgetSpacing=1/Math.sqrt(quality.density),backgroundGap=(this.narrow?6.5:4.5)*budgetSpacing,figureGap=(this.narrow?2.6:1.75)*budgetSpacing;
      const jitter=(x,y,g,salt)=>{const a=((Math.sin(x*12.9898+y*78.233+salt)*43758.5453)%1+1)%1;const b=((Math.sin(x*35.127+y*13.981+salt)*24375.358)%1+1)%1;return [clamp(x+(a-.5)*g*.95,0,this.w-1),clamp(y+(b-.5)*g*.95,0,this.h-1)];};
      for(let y=backgroundGap/2;y<this.h;y+=backgroundGap)for(let x=backgroundGap/2;x<this.w;x+=backgroundGap){const [px,py]=jitter(x,y,backgroundGap,8);if(brightnessAt(px,py)<=.07)add(px,py,0,0);}
      for(let y=figureGap/2;y<this.h;y+=figureGap)for(let x=figureGap/2;x<this.w;x+=figureGap){const [px,py]=jitter(x,y,figureGap,19),b=brightnessAt(px,py);if(b>.07)add(px,py,b,1);}
      this.count=points.length/5;gl.bindVertexArray(this.pointVAO);gl.bindBuffer(gl.ARRAY_BUFFER,this.buffer);gl.bufferData(gl.ARRAY_BUFFER,new Float32Array(points),gl.STATIC_DRAW);
      for(const [location,size,offset] of [[0,2,0],[1,1,8],[2,1,12],[3,1,16]]){gl.enableVertexAttribArray(location);gl.vertexAttribPointer(location,size,gl.FLOAT,false,20,offset);}
      this.cols=quality.columns;this.rows=Math.max(1,Math.round(this.cols*this.h/this.w));this.field=new Float32Array(this.cols*this.rows*3);this.work=new Float32Array(this.field.length);this.packed=new Uint8Array(this.cols*this.rows*4);
      gl.bindTexture(gl.TEXTURE_2D,this.fieldTexture);gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MIN_FILTER,gl.LINEAR);gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MAG_FILTER,gl.LINEAR);gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_WRAP_S,gl.CLAMP_TO_EDGE);gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_WRAP_T,gl.CLAMP_TO_EDGE);
      gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA,this.cols,this.rows,0,gl.RGBA,gl.UNSIGNED_BYTE,null);this.updateField();
      hero.classList.add('has-particle-portrait');this.wake();
    }
    bind(){
      hero.addEventListener('pointermove',event=>{if(event.pointerType==='touch')return;const r=hero.getBoundingClientRect();const x=event.clientX-r.left,y=event.clientY-r.top;const p=this.pointer;if(p.active){p.dx+=x-p.x;p.dy+=y-p.y;}p.x=x;p.y=y;p.active=true;p.keyboard=false;p.last=performance.now();p.blocked=!!event.target.closest('a,button,nav,summary');this.wake();},{passive:true});
      hero.addEventListener('pointerleave',()=>{this.pointer.active=false;this.pointer.dx=this.pointer.dy=0;});
      hero.addEventListener('click',event=>{if(event.target.closest('a,button,nav,summary')||reduced.matches)return;const r=hero.getBoundingClientRect();this.clicks.push({x:event.clientX-r.left,y:event.clientY-r.top,time:performance.now()});this.clicks=this.clicks.slice(-4);this.lens.sizeVelocity+=.35;this.wake();});
      document.querySelector('.site-header').addEventListener('pointerenter',()=>{this.pointer.blocked=true;});
      document.querySelector('.site-header').addEventListener('pointerleave',()=>{this.pointer.blocked=false;});
      frame.addEventListener('focus',()=>{if(frame.matches(':focus-visible')){this.pointer.keyboard=true;this.pointer.x=this.focus[0];this.pointer.y=this.focus[1];this.pointer.blocked=false;this.wake();}});
      frame.addEventListener('blur',()=>{this.pointer.keyboard=false;});
      frame.addEventListener('keydown',event=>{const delta={ArrowLeft:[-20,0],ArrowRight:[20,0],ArrowUp:[0,-20],ArrowDown:[0,20]}[event.key];if(delta){event.preventDefault();this.pointer.keyboard=true;this.pointer.x=clamp(this.pointer.x+delta[0],0,this.w);this.pointer.y=clamp(this.pointer.y+delta[1],0,this.h);this.wake();}else if(event.key==='Escape'){this.pointer.keyboard=false;this.pointer.blocked=true;}});
      frame.addEventListener('pointerdown',event=>{if(event.pointerType==='touch'){const r=hero.getBoundingClientRect();this.pointer.keyboard=true;this.pointer.x=event.clientX-r.left;this.pointer.y=event.clientY-r.top;this.pointer.blocked=false;this.wake();}});
      frame.addEventListener('pointerup',event=>{if(event.pointerType==='touch')this.pointer.keyboard=false;});
      for(const button of document.querySelectorAll('.hero-actions a,.site-header a')){button.addEventListener('pointerenter',()=>{this.button=button;this.wake();});button.addEventListener('pointerleave',()=>{this.button=null;this.wake();});}
      this.observer=new IntersectionObserver(entries=>{this.visible=entries[0].isIntersecting;if(this.visible)this.wake();else{cancelAnimationFrame(this.raf);this.raf=0;}},{threshold:0});this.observer.observe(hero);
      let resizeTimer;new ResizeObserver(()=>{clearTimeout(resizeTimer);resizeTimer=setTimeout(()=>this.rebuild(),200);}).observe(hero);
      window.addEventListener('portfolio:quality',()=>{clearTimeout(resizeTimer);resizeTimer=setTimeout(()=>this.rebuild(),80);});
      window.addEventListener('scroll',()=>this.wake(),{passive:true});
      reduced.addEventListener('change',()=>{if(reduced.matches){cancelAnimationFrame(this.raf);this.raf=0;hero.classList.remove('has-particle-portrait');}else{hero.classList.add('has-particle-portrait');this.wake();}});
      document.addEventListener('visibilitychange',()=>{if(document.hidden){cancelAnimationFrame(this.raf);this.raf=0;}else this.wake();});
    }
    updateField(){
      const f=this.field,w=this.work,c=this.cols,r=this.rows,p=this.pointer;
      for(let i=0;i<f.length;i+=3){f[i]*=.915;f[i+1]*=.915;f[i+2]*=.955;}
      const speed=Math.hypot(p.dx,p.dy);
      if(p.active&&!p.blocked&&speed>.001){
        const minX=clamp(Math.floor((p.x-150)/this.w*c),0,c-1),maxX=clamp(Math.ceil((p.x+150)/this.w*c),0,c-1),minY=clamp(Math.floor((p.y-150)/this.h*r),0,r-1),maxY=clamp(Math.ceil((p.y+150)/this.h*r),0,r-1);
        for(let y=minY;y<=maxY;y++)for(let x=minX;x<=maxX;x++){const dx=(x+.5)/c*this.w-p.x,dy=(y+.5)/r*this.h-p.y,d=Math.hypot(dx,dy)+.01;if(d>150)continue;const weight=Math.exp(-d*d/(2*60*60)),i=(y*c+x)*3;f[i]+=(.55*p.dx+.45*dx/d*speed)*weight;f[i+1]+=(.55*p.dy+.45*dy/d*speed)*weight;f[i+2]=Math.min(1,f[i+2]+weight*Math.min(1,speed/14)*.5);}
      }
      p.dx=p.dy=0;this.heatPeak=0;
      for(let y=0;y<r;y++)for(let x=0;x<c;x++){const i=(y*c+x)*3,left=x?i-3:i,right=x<c-1?i+3:i,top=y?i-c*3:i,bottom=y<r-1?i+c*3:i;for(let v=0;v<2;v++)w[i+v]=.6*f[i+v]+.1*(f[left+v]+f[right+v]+f[top+v]+f[bottom+v]);w[i+2]=f[i+2];this.heatPeak=Math.max(this.heatPeak,f[i+2]);const j=(y*c+x)*4;this.packed[j]=clamp(Math.round((w[i]/84+.5)*255),0,255);this.packed[j+1]=clamp(Math.round((w[i+1]/84+.5)*255),0,255);this.packed[j+2]=Math.round(w[i+2]*255);this.packed[j+3]=255;}
      this.field=w;this.work=f;gl.activeTexture(gl.TEXTURE0);gl.bindTexture(gl.TEXTURE_2D,this.fieldTexture);gl.texSubImage2D(gl.TEXTURE_2D,0,0,0,c,r,gl.RGBA,gl.UNSIGNED_BYTE,this.packed);
    }
    wake(){if(this.raf||!this.visible||reduced.matches||document.hidden)return;this.lastTime=performance.now();this.raf=requestAnimationFrame(t=>this.render(t));}
    render(now){
      this.raf=0;if(reduced.matches||!this.visible||document.hidden)return;
      window.PortfolioPerformance?.reportFrame(now);
      const delta=Math.min(now-this.lastTime,65);this.lastTime=now;this.accumulator+=delta;let steps=0;while(this.accumulator>=1000/60&&steps<4){this.updateField();this.accumulator-=1000/60;steps++;}
      const time=(now-this.started)/1000,intro=clamp(time/1.35,0,1),p=this.pointer,l=this.lens;
      this.progress=clamp(-hero.getBoundingClientRect().top/this.h,0,1);
      const manual=p.keyboard||p.active;
      const targetX=manual?p.x:l.x,targetY=manual?p.y:l.y;
      const k=1-Math.pow(1-.32,delta/(1000/60)),oldX=l.x,oldY=l.y;l.x+=(targetX-l.x)*k;l.y+=(targetY-l.y)*k;l.vx=.7*l.vx+.3*(l.x-oldX);l.vy=.7*l.vy+.3*(l.y-oldY);
      const targetSize=manual&&intro>.35&&!p.blocked?1:0;l.sizeVelocity+=(targetSize-l.size)*.12;l.sizeVelocity*=.65;l.size=clamp(l.size+l.sizeVelocity,0,1.12);
      this.buttonGain+=(Number(!!this.button)-this.buttonGain)*.12;
      let buttonRect=this.lastButtonRect||[-1000,-1000,1,1];if(this.button){const b=this.button.getBoundingClientRect(),h=hero.getBoundingClientRect();buttonRect=[b.left-h.left,b.top-h.top,b.width,b.height];this.lastButtonRect=buttonRect;}
      this.clicks=this.clicks.filter(c=>now-c.time<1800);const rings=new Float32Array(16);this.clicks.forEach((c,i)=>rings.set([c.x,c.y,(now-c.time)/1000,1],i*4));
      gl.viewport(0,0,canvas.width,canvas.height);gl.clearColor(0,0,0,0);gl.clear(gl.COLOR_BUFFER_BIT);gl.enable(gl.BLEND);gl.blendFunc(gl.ONE,gl.ONE_MINUS_SRC_ALPHA);
      const pp=this.pointProgram;gl.useProgram(pp);gl.bindVertexArray(this.pointVAO);gl.activeTexture(gl.TEXTURE0);gl.bindTexture(gl.TEXTURE_2D,this.fieldTexture);gl.uniform1i(this.uniform(pp,'u_field'),0);
      gl.uniform2f(this.uniform(pp,'u_resolution'),this.w,this.h);gl.uniform1f(this.uniform(pp,'u_dpr'),this.dpr);gl.uniform1f(this.uniform(pp,'u_time'),time);gl.uniform1f(this.uniform(pp,'u_scroll'),this.progress);gl.uniform1f(this.uniform(pp,'u_intro'),intro);gl.uniform2fv(this.uniform(pp,'u_focus'),this.focus);gl.uniform4fv(this.uniform(pp,'u_rings[0]'),rings);gl.uniform4fv(this.uniform(pp,'u_button'),buttonRect);gl.uniform1f(this.uniform(pp,'u_buttonGain'),this.buttonGain);gl.drawArrays(gl.POINTS,0,this.count);
      const lp=this.lensProgram;gl.useProgram(lp);gl.bindVertexArray(this.lensVAO);gl.activeTexture(gl.TEXTURE1);gl.bindTexture(gl.TEXTURE_2D,this.imageTexture);gl.uniform1i(this.uniform(lp,'u_image'),1);gl.uniform2f(this.uniform(lp,'u_resolution'),this.w,this.h);gl.uniform2f(this.uniform(lp,'u_lens'),l.x,l.y);gl.uniform2f(this.uniform(lp,'u_velocity'),l.vx,l.vy);gl.uniform4fv(this.uniform(lp,'u_imageRect'),this.imageRect);gl.uniform1f(this.uniform(lp,'u_dpr'),this.dpr);gl.uniform1f(this.uniform(lp,'u_radius'),(this.narrow?82:118)*l.size*(1-this.progress));gl.uniform1f(this.uniform(lp,'u_alpha'),clamp(l.size,0,1));gl.uniform1f(this.uniform(lp,'u_time'),time);gl.drawArrays(gl.TRIANGLES,0,6);
      const unsettled=time<3.4||this.heatPeak>.003||this.clicks.length>0||this.buttonGain>.002||Math.hypot(l.vx,l.vy)>.02||Math.abs(l.size-targetSize)>.002||Math.abs(l.sizeVelocity)>.002;
      if(unsettled)this.raf=requestAnimationFrame(t=>this.render(t));
    }
    state(){return {webgl:true,points:this.count,progress:this.progress,heat:this.heatPeak,fieldColumns:this.cols,fieldRows:this.rows,figureGain:.22,backgroundGain:1,lensRadius:(this.narrow?82:118)*this.lens.size*(1-this.progress),lensX:this.lens.x,lensY:this.lens.y,buttonWarp:this.buttonGain,buttonTarget:this.button?.textContent.trim()??null,magnification:1/.7,active:this.visible&&!reduced.matches,imageRect:this.imageRect};}
  }

  function initialise(){
    if(!gl)return;
    try{renderer=new PortraitRenderer();if(reduced.matches)hero.classList.remove('has-particle-portrait');}
    catch(error){console.warn('Particle portrait unavailable; showing static portrait.',error);hero.classList.remove('has-particle-portrait');canvas.hidden=true;}
  }
  if(image.complete&&image.naturalWidth)initialise();else image.addEventListener('load',initialise,{once:true});
  canvas.addEventListener('webglcontextlost',event=>{event.preventDefault();hero.classList.remove('has-particle-portrait');if(renderer){cancelAnimationFrame(renderer.raf);renderer.raf=0;}});

  const cursor=document.createElement('span');cursor.className='cursor-point';cursor.setAttribute('aria-hidden','true');document.body.append(cursor);
  let cursorX=0,cursorY=0,cursorActive=false;
  function hideCursor(){cursorActive=false;document.body.classList.remove('has-custom-cursor');cursor.classList.remove('is-visible');}
  window.addEventListener('pointermove',event=>{if(!finePointer.matches||reduced.matches||event.pointerType==='touch'){hideCursor();return;}cursorX=event.clientX;cursorY=event.clientY;cursorActive=true;cursor.style.left=cursorX+'px';cursor.style.top=cursorY+'px';cursor.classList.add('is-visible');cursor.classList.toggle('is-interactive',!!event.target.closest('a,button,summary,[role="tab"]'));document.body.classList.add('has-custom-cursor');},{passive:true});
  document.documentElement.addEventListener('pointerleave',hideCursor);window.addEventListener('blur',hideCursor);reduced.addEventListener('change',hideCursor);finePointer.addEventListener('change',hideCursor);

  document.querySelectorAll('.button').forEach(button=>{
    button.addEventListener('pointermove',event=>{if(!finePointer.matches||reduced.matches)return;const r=button.getBoundingClientRect();button.style.setProperty('--mag-x',`${(event.clientX-r.left-r.width/2)*.22}px`);button.style.setProperty('--mag-y',`${(event.clientY-r.top-r.height/2)*.3}px`);});
    button.addEventListener('pointerleave',()=>{button.style.setProperty('--mag-x','0px');button.style.setProperty('--mag-y','0px');});
  });
  document.querySelectorAll('.project summary').forEach(summary=>summary.addEventListener('pointermove',event=>{const r=summary.getBoundingClientRect();summary.style.setProperty('--row-x',`${event.clientX-r.left}px`);}));
  window.PortfolioMotion={getState:()=>({...renderer?.state(),reducedMotion:reduced.matches,cursor:{x:cursorX,y:cursorY,active:cursorActive},staticFallback:!hero.classList.contains('has-particle-portrait')})};
})();
