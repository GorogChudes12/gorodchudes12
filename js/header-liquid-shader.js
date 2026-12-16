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
 float soft(float d,float w){return 1.0-smoothstep(w,w*2.0,abs(d));}
 void main(){
  vec2 p=uv;
  vec2 aspect=vec2(size.x/max(size.y,1.0),1.0);
  vec2 q=(p-.5)*aspect;
  float edge=min(min(p.x,1.0-p.x),min(p.y,1.0-p.y));
  float rim=1.0-smoothstep(0.0,.085,edge);
  float top=exp(-pow((p.y-.035)*13.0,2.0));
  float bottom=exp(-pow((p.y-.985)*22.0,2.0));
  float sweepX=fract(t*.035);
  float sweep=exp(-pow((p.x-sweepX)*18.0,2.0))*.16;
  float arc=soft(p.y-(.22+.025*sin(p.x*3.14159+t*.18)),.035);
  float pointerDist=length((p-pointer)*aspect);
  float lens=exp(-pointerDist*pointerDist*16.0);
  vec3 pearl=vec3(1.0,.985,.94);
  vec3 warm=vec3(1.0,.88,.66);
  vec3 tint=mix(pearl,warm,.16+top*.12);
  tint=mix(tint,vec3(.88,.94,1.0),lens*.12);
  float alpha=.035+rim*.18+top*.11+bottom*.045+arc*.025+sweep+ lens*.045;
  vec3 highlight=vec3(1.0,.995,.96)*(rim*.42+top*.42+bottom*.16+arc*.09+sweep*.55+lens*.18);
  gl_FragColor=vec4(tint+highlight,clamp(alpha,0.0,.42));
 }
 `;;;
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