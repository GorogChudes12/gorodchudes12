/* WebGL Liquid Glass shader for the desktop header and notification invitation. */
(()=>{'use strict';
 const targets=[...document.querySelectorAll('.site-header')].filter(el=>window.matchMedia('(min-width:1101px)').matches&&el.querySelector('.main-nav'));
 const invite=document.querySelector('#pushInvite');if(invite)targets.push(invite);
 if(!targets.length||window.matchMedia('(prefers-reduced-motion: reduce)').matches)return;
 const vertex=`
 attribute vec2 p; varying vec2 uv;
 void main(){uv=p*.5+.5;gl_Position=vec4(p,0.,1.);}
 `;
 const fragment=`
 precision mediump float;
 varying vec2 uv; uniform float t; uniform vec2 pointer; uniform vec2 size;
 float band(float x,float c,float w){return 1.-smoothstep(w,w*2.,abs(x-c));}
 void main(){
  vec2 p=uv; vec2 q=p-.5;
  float edge=min(min(p.x,1.-p.x),min(p.y,1.-p.y));
  float rim=1.-smoothstep(0.,.065,edge);
  float topSheen=exp(-pow((p.y-.055)*15.,2.));
  float bottomGlow=exp(-pow((p.y-.98)*28.,2.));
  float sweep=band(p.x,mod(t*.055,1.45)-.22,.018);
  float diagonal=band(dot(q,normalize(vec2(.9,.38))),sin(t*.22)*.48,.012);
  float dome=1.-smoothstep(.05,.72,length(q));
  float pointerGlow=exp(-dot((p-pointer)*vec2(size.x/size.y,1.),(p-pointer)*vec2(size.x/size.y,1.))*22.);
  float alpha=.075+rim*.23+topSheen*.14+bottomGlow*.045+sweep*.14+diagonal*.055+pointerGlow*.07;
  vec3 gold=vec3(1.,.88,.56);
  vec3 pearl=vec3(.92,.97,1.);
  vec3 tint=mix(gold,pearl,clamp(p.y*.78+.16,0.,1.));
  tint+=vec3(.12,.18,.24)*(rim*.42+pointerGlow*.16);
  tint+=vec3(.12,.075,.025)*sweep*.22;
  gl_FragColor=vec4(tint,alpha*(.78+dome*.22));
 }
 `;
 function shader(gl,type,src){const s=gl.createShader(type);gl.shaderSource(s,src);gl.compileShader(s);if(!gl.getShaderParameter(s,gl.COMPILE_STATUS))throw Error(gl.getShaderInfoLog(s));return s;}
 targets.forEach(header=>{
  try{
   const canvas=document.createElement('canvas');canvas.className='liquid-shader-canvas '+(header.id==='pushInvite'?'invite-liquid-shader':'header-liquid-shader');canvas.setAttribute('aria-hidden','true');
   const gl=canvas.getContext('webgl',{alpha:true,antialias:true,premultipliedAlpha:true,powerPreference:'low-power'});
   if(!gl)return;
   const program=gl.createProgram();gl.attachShader(program,shader(gl,gl.VERTEX_SHADER,vertex));gl.attachShader(program,shader(gl,gl.FRAGMENT_SHADER,fragment));gl.linkProgram(program);
   if(!gl.getProgramParameter(program,gl.LINK_STATUS))throw Error(gl.getProgramInfoLog(program));
   const buffer=gl.createBuffer();gl.bindBuffer(gl.ARRAY_BUFFER,buffer);gl.bufferData(gl.ARRAY_BUFFER,new Float32Array([-1,-1,1,-1,-1,1,1,1]),gl.STATIC_DRAW);
   gl.useProgram(program);const loc=gl.getAttribLocation(program,'p');gl.enableVertexAttribArray(loc);gl.vertexAttribPointer(loc,2,gl.FLOAT,false,0,0);
   gl.enable(gl.BLEND);gl.blendFunc(gl.SRC_ALPHA,gl.ONE_MINUS_SRC_ALPHA);
   const time=gl.getUniformLocation(program,'t'),pointerLoc=gl.getUniformLocation(program,'pointer'),sizeLoc=gl.getUniformLocation(program,'size');
   let pointer=[.5,.5],raf=0,last=0,started=performance.now(),visible=true;
   header.insertBefore(canvas,header.firstChild);header.classList.add('liquid-shader-ready',header.id==='pushInvite'?'invite-liquid-shader-overlay':'liquid-shader-overlay');
   const move=e=>{const r=header.getBoundingClientRect();pointer=[Math.max(0,Math.min(1,(e.clientX-r.left)/r.width)),Math.max(0,Math.min(1,(e.clientY-r.top)/r.height))];};
   header.addEventListener('pointermove',move,{passive:true});
   const resize=()=>{const r=header.getBoundingClientRect(),dpr=Math.min(devicePixelRatio||1,1.25),w=Math.max(1,Math.round(r.width*dpr)),h=Math.max(1,Math.round(r.height*dpr));if(canvas.width!==w||canvas.height!==h){canvas.width=w;canvas.height=h;}};
   const observer=new ResizeObserver(resize);observer.observe(header);resize();
   const draw=now=>{raf=0;if(!header.isConnected){observer.disconnect();return;}if(document.visibilityState!=='visible'){raf=requestAnimationFrame(draw);return;}if(now-last<32){raf=requestAnimationFrame(draw);return;}last=now;resize();const r=header.getBoundingClientRect();gl.viewport(0,0,canvas.width,canvas.height);gl.clearColor(0,0,0,0);gl.clear(gl.COLOR_BUFFER_BIT);gl.useProgram(program);gl.uniform1f(time,(now-started)/1000);gl.uniform2f(pointerLoc,pointer[0],pointer[1]);gl.uniform2f(sizeLoc,r.width,r.height);gl.drawArrays(gl.TRIANGLE_STRIP,0,4);raf=requestAnimationFrame(draw);};
   const start=()=>{if(!raf)raf=requestAnimationFrame(draw);};start();
   document.addEventListener('visibilitychange',()=>{if(document.visibilityState==='visible')start();});
  }catch(e){console.warn('Header Liquid Glass shader unavailable:',e);}
 });
})();