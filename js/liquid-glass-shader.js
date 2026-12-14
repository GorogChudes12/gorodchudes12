/* Liquid Glass WebGL shader: refracts a captured page texture and adds animated optical highlights. */
(()=>{
 'use strict';
 const desktop=window.matchMedia('(min-width: 701px)');
 const mobile=window.matchMedia('(max-width: 700px)');
 const targets=()=>desktop.matches
  ? [...document.querySelectorAll('.site-header.glass-panel')]
  : mobile.matches?[...document.querySelectorAll('nav.mobile-dock.glass-panel,.site-header .main-nav.open')]:[];
 const vertex=`
 attribute vec2 a_position;
 varying vec2 v_uv;
 void main(){
  v_uv=(a_position+1.0)*0.5;
  gl_Position=vec4(a_position,0.0,1.0);
 }`;
 const fragment=`
 precision highp float;
 varying vec2 v_uv;
 uniform sampler2D u_scene;
 uniform vec2 u_docSize;
 uniform vec4 u_rect;
 uniform float u_time;
 uniform vec2 u_pointer;
 uniform float u_press;
 void main(){
  vec2 local=vec2(v_uv.x,1.0-v_uv.y);
  vec2 docPx=u_rect.xy+local*u_rect.zw;
  vec2 baseUV=vec2(docPx.x/u_docSize.x,1.0-docPx.y/u_docSize.y);
  float waveA=sin(local.y*8.0+u_time*0.22);
  float waveB=cos(local.x*7.0-u_time*0.17);
  float dome=sin(local.x*3.14159)*sin(local.y*3.14159);
  vec2 pointerDelta=local-u_pointer;
  float pointerFalloff=exp(-dot(pointerDelta,pointerDelta)*13.0);
  vec2 normal=(local-0.5)*2.0;
  float edge=min(min(local.x,1.0-local.x),min(local.y,1.0-local.y));
  float rim=1.0-smoothstep(0.0,0.075,edge);
  vec2 bendPx=normal*(7.0+rim*3.0)+vec2(waveA*2.1,waveB*1.9);
  bendPx+=vec2(pointerDelta.x,-pointerDelta.y)*pointerFalloff*(3.5+u_press*5.0);
  bendPx*=0.52+0.48*dome;
  vec2 offset=vec2(bendPx.x/u_docSize.x,-bendPx.y/u_docSize.y);
  vec2 refractUV=clamp(baseUV+offset,vec2(0.001),vec2(0.999));
  vec3 scene=texture2D(u_scene,refractUV).rgb;
  vec3 dispersion=vec3(
   texture2D(u_scene,clamp(refractUV+offset*0.24,vec2(0.001),vec2(0.999))).r,
   scene.g,
   texture2D(u_scene,clamp(refractUV-offset*0.24,vec2(0.001),vec2(0.999))).b
  );
  float fresnel=pow(1.0-clamp(edge*13.0,0.0,1.0),2.0);
  float sweep=pow(max(0.0,1.0-abs(local.x-(fract(u_time*0.035)*1.65-0.32))),28.0);
  float sheen=pow(max(0.0,1.0-abs(local.y-0.105)),10.0);
  float movingGlint=pow(max(0.0,1.0-abs(dot(normalize(vec2(0.8,0.35)),normal)-sin(u_time*0.24)*0.72)),34.0);
  vec3 milk=vec3(0.94,0.965,1.0);
  vec3 color=mix(dispersion,milk,0.12+rim*0.12);
  color+=vec3(1.0)*(fresnel*0.12+rim*0.055+sweep*0.10+sheen*0.045+movingGlint*0.025);
  color+=vec3(0.78,0.85,1.0)*pointerFalloff*0.035;
  color*=1.0+0.018*dome;
  color+=vec3(0.12,0.16,0.22)*(1.0-rim)*0.018;
  gl_FragColor=vec4(color,1.0);
 }`;
 const compile=(gl,type,source)=>{
  const sh=gl.createShader(type);gl.shaderSource(sh,source);gl.compileShader(sh);
  if(!gl.getShaderParameter(sh,gl.COMPILE_STATUS)){const e=gl.getShaderInfoLog(sh);gl.deleteShader(sh);throw new Error(e);}
  return sh;
 };
 function makeRenderer(target){
  const canvas=document.createElement('canvas');
  const pointer={x:.5,y:.5};let press=0;
  canvas.className='liquid-shader-canvas';canvas.setAttribute('aria-hidden','true');
  const gl=canvas.getContext('webgl',{alpha:false,antialias:true,premultipliedAlpha:false,preserveDrawingBuffer:false})
   ||canvas.getContext('experimental-webgl');
  if(!gl)return null;
  try{
   const program=gl.createProgram();
   gl.attachShader(program,compile(gl,gl.VERTEX_SHADER,vertex));
   gl.attachShader(program,compile(gl,gl.FRAGMENT_SHADER,fragment));
   gl.linkProgram(program);
   if(!gl.getProgramParameter(program,gl.LINK_STATUS))throw new Error(gl.getProgramInfoLog(program));
   gl.useProgram(program);
   const buffer=gl.createBuffer();gl.bindBuffer(gl.ARRAY_BUFFER,buffer);
   gl.bufferData(gl.ARRAY_BUFFER,new Float32Array([-1,-1,1,-1,-1,1,1,1]),gl.STATIC_DRAW);
   const pos=gl.getAttribLocation(program,'a_position');gl.enableVertexAttribArray(pos);gl.vertexAttribPointer(pos,2,gl.FLOAT,false,0,0);
   const texture=gl.createTexture();gl.activeTexture(gl.TEXTURE0);gl.bindTexture(gl.TEXTURE_2D,texture);
   gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MIN_FILTER,gl.LINEAR);
   gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MAG_FILTER,gl.LINEAR);
   gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_WRAP_S,gl.CLAMP_TO_EDGE);
   gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_WRAP_T,gl.CLAMP_TO_EDGE);
   const uniforms={
    scene:gl.getUniformLocation(program,'u_scene'),
    docSize:gl.getUniformLocation(program,'u_docSize'),
    rect:gl.getUniformLocation(program,'u_rect'),
    time:gl.getUniformLocation(program,'u_time'),
    pointer:gl.getUniformLocation(program,'u_pointer'),
    press:gl.getUniformLocation(program,'u_press')
   };
   gl.uniform1i(uniforms.scene,0);
   target.insertBefore(canvas,target.firstChild);
   target.classList.add('liquid-shader-ready');
   const point=e=>{const r=target.getBoundingClientRect();pointer.x=Math.max(0,Math.min(1,(e.clientX-r.left)/r.width));pointer.y=Math.max(0,Math.min(1,(e.clientY-r.top)/r.height));};
   target.addEventListener('pointermove',point,{passive:true});
   target.addEventListener('pointerdown',e=>{point(e);press=1;},{passive:true});
   const release=()=>{press=0;};
   target.addEventListener('pointerup',release,{passive:true});
   target.addEventListener('pointercancel',release,{passive:true});
   target.addEventListener('pointerleave',release,{passive:true});
   return {
    target,canvas,gl,texture,uniforms,snapshot:null,rect:null,pointer:{x:.5,y:.5},press:0,
    update(snapshot){
     this.snapshot=snapshot;
     gl.activeTexture(gl.TEXTURE0);gl.bindTexture(gl.TEXTURE_2D,texture);
     gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL,true);
     gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA,gl.RGBA,gl.UNSIGNED_BYTE,snapshot);
    },
    draw(time){
     if(!this.snapshot||!target.isConnected)return;
     const r=target.getBoundingClientRect();
     const dpr=Math.min(window.devicePixelRatio||1,1.35);
     const w=Math.max(1,Math.round(r.width*dpr)),h=Math.max(1,Math.round(r.height*dpr));
     if(canvas.width!==w||canvas.height!==h){canvas.width=w;canvas.height=h;}
     canvas.style.width=r.width+'px';canvas.style.height=r.height+'px';
     gl.viewport(0,0,w,h);gl.useProgram(program);
     gl.uniform2f(uniforms.docSize,document.documentElement.scrollWidth,document.documentElement.scrollHeight);
     gl.uniform4f(uniforms.rect,r.left+window.scrollX,r.top+window.scrollY,r.width,r.height);
     gl.uniform1f(uniforms.time,time);
     gl.uniform2f(uniforms.pointer,pointer.x,pointer.y);
     gl.uniform1f(uniforms.press,press);
     gl.drawArrays(gl.TRIANGLE_STRIP,0,4);
    }
   };
  }catch(e){console.warn('Liquid Glass shader unavailable:',e);return null;}
 }
 let renderers=[],capturing=false,pending=false,lastCapture=0,raf=0,start=performance.now();
 const capture=async()=>{
  if(capturing){pending=true;return;}
  if(typeof window.html2canvas!=='function')return;
  const active=renderers.filter(x=>x.target.isConnected);
  if(!active.length)return;
  capturing=true;
  active.forEach(x=>x.target.classList.add('liquid-shader-capturing'));
  try{
   const shot=await window.html2canvas(document.documentElement,{
    backgroundColor:null,scale:0.55,useCORS:true,allowTaint:false,logging:false,
    windowWidth:window.innerWidth,windowHeight:window.innerHeight,scrollX:0,scrollY:0
   });
   active.forEach(x=>x.update(shot));
   lastCapture=Date.now();
  }catch(e){
   console.warn('Liquid Glass backdrop capture failed; restoring CSS/SVG fallback:',e);
   active.forEach(x=>{x.target.classList.remove('liquid-shader-ready');x.canvas.remove();});
   renderers=renderers.filter(x=>!active.includes(x));
  }
  finally{
   active.forEach(x=>x.target.classList.remove('liquid-shader-capturing'));
   capturing=false;
   if(pending){pending=false;setTimeout(capture,120);}
  }
 };
 const draw=now=>{
  raf=0;
  if(document.visibilityState==='visible'){
   const t=(now-start)/1000;
   renderers.forEach(x=>x.draw(t));
  }
  raf=requestAnimationFrame(draw);
 };
 const scheduleCapture=(()=>{
  let timer=0;
  return()=>{clearTimeout(timer);timer=setTimeout(capture,520);};
 })();
 const init=()=>{
  const els=targets();
  if(!els.length||typeof window.html2canvas!=='function')return;
  renderers=els.map(makeRenderer).filter(Boolean);
  if(!renderers.length)return;
  const attachOpenMenu=()=>{
   if(!mobile.matches)return;
   document.querySelectorAll('.site-header .main-nav.open').forEach(el=>{
    if(!renderers.some(x=>x.target===el)){
     const renderer=makeRenderer(el);
     if(renderer){renderers.push(renderer);scheduleCapture();}
    }
   });
  };
  const menuObserver=new MutationObserver(attachOpenMenu);
  document.querySelectorAll('.site-header .main-nav').forEach(el=>menuObserver.observe(el,{attributes:true,attributeFilter:['class']}));
  capture();
  if(!raf)raf=requestAnimationFrame(draw);
  window.addEventListener('scroll',scheduleCapture,{passive:true});
  window.addEventListener('resize',scheduleCapture,{passive:true});
  window.addEventListener('orientationchange',scheduleCapture,{passive:true});
  document.addEventListener('visibilitychange',()=>{if(document.visibilityState==='visible')capture();});
  setInterval(()=>{if(document.visibilityState==='visible'&&Date.now()-lastCapture>5800)capture();},6000);
 };
 if(document.readyState==='complete')init();else window.addEventListener('load',init,{once:true});
})();