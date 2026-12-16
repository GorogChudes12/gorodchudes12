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
 precision highp float;
 varying vec2 uv;
 uniform float t;
 uniform vec2 pointer;
 uniform vec2 size;
 float sat(float x){return clamp(x,0.,1.);}
 float line(float d,float w){return 1.-smoothstep(w,w*2.2,abs(d));}
 void main(){
  vec2 p=uv;
  vec2 q=(p-.5)*vec2(size.x/size.y,1.);
  float tm=t*.42;
  float edge=min(min(p.x,1.-p.x),min(p.y,1.-p.y));
  float fresnel=pow(1.-smoothstep(0.,.16,edge),2.1);
  float corner=exp(-length((abs(p-.5)-vec2(.5))*vec2(1.0,1.8))*18.);
  float wave1=sin((p.x*2.1+p.y*.85)*7.0+tm*1.35);
  float wave2=sin((p.x*.72-p.y*1.8)*10.0-tm*.92);
  float wave3=sin((p.x*1.15+p.y*1.7)*15.0+tm*.68);
  float caustic=pow(sat(.5+.5*sin(wave1+wave2*.55+wave3*.22)),7.0);
  float ribbon1=line(p.y-(.18+.055*sin(p.x*5.2+tm)),.018);
  float ribbon2=line(p.y-(.77+.075*sin(p.x*4.4-tm*.8)),.012);
  float diagonal=line(p.y-(.34+.23*p.x+.045*sin(p.x*8.0+tm*1.2)),.009);
  float sweep=line(p.x-(mod(t*.075,1.5)-.25),.012);
  float px=length((p-pointer)*vec2(size.x/size.y,1.));
  float pointerLight=exp(-px*px*9.);
  float rimWhite=fresnel*.78+corner*.26;
  float glassGlow=caustic*.22+ribbon1*.25+ribbon2*.2+diagonal*.17+sweep*.14+pointerLight*.17;
  vec3 warm=vec3(1.0,.79,.38);
  vec3 ice=vec3(.78,.91,1.0);
  vec3 pearl=vec3(1.0,.985,.91);
  vec3 color=mix(warm,pearl,sat(p.y*.82+.16));
  color=mix(color,ice,sat(ribbon1*.38+diagonal*.25+pointerLight*.16));
  color+=vec3(1.0,.97,.82)*rimWhite*.8;
  color+=vec3(.26,.31,.38)*fresnel*.22;
  color+=vec3(.32,.23,.09)*caustic*.38;
  float alpha=sat(.10+fresnel*.30+glassGlow*.55+corner*.12);
  gl_FragColor=vec4(color,alpha);
 }
 `;;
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