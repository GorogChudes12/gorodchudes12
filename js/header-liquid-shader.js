/* WebGL Liquid Glass: animated surface normals, Fresnel rim, prismatic highlights. */
(()=>{'use strict';
 const desktop=window.matchMedia('(min-width:1101px)').matches;
 const targets=[...document.querySelectorAll('.site-header')].filter(el=>desktop&&el.querySelector('.main-nav'));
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
 float line(float d,float w){return exp(-pow(d/max(w,.0001),2.));}
 void main(){
  vec2 p=uv;
  float aspect=size.x/max(size.y,1.);
  vec2 q=(p-.5)*vec2(aspect,1.);
  float edge=min(min(p.x,1.-p.x),min(p.y,1.-p.y));
  float fresnel=1.-smoothstep(.0,.105,edge);
  float innerRim=line(edge-.024,.009);
  float outerRim=line(edge-.006,.004);
  float wave1=sin(p.x*7.0+p.y*3.1+t*.34);
  float wave2=sin(p.x*3.2-p.y*8.0-t*.22);
  float wave3=sin((p.x+p.y)*13.0+t*.18);
  float flow=wave1*.42+wave2*.34+wave3*.24;
  vec2 n=vec2(cos(p.y*8.0+t*.24)+.4*sin(p.x*13.0-t*.2),
              sin(p.x*7.0-t*.2)+.35*cos(p.y*11.0+t*.17));
  n=normalize(n+vec2(.0001));
  vec2 mp=(p-pointer)*vec2(aspect,1.);
  float lens=exp(-dot(mp,mp)*15.);
  float lensRing=line(length(mp)-.19,.035);
  float caustic=line(sin(p.x*9.0+p.y*5.0+t*.28)*.035+edge-.052,.009);
  float sweep=line(p.x-(.12+.76*fract(t*.035)+.035*sin(p.y*8.)),.009);
  float topSheen=line(p.y-(.12+.018*sin(p.x*8.+t*.2)),.014);
  float bottomSheen=line(p.y-(.91+.012*sin(p.x*6.-t*.16)),.009);
  float broadReflection=sat(.5+.5*sin(p.x*4.2-p.y*2.7+t*.12));
  float prismatic=fresnel*(.16+.10*abs(flow));
  vec3 base=vec3(.78,.88,.98);
  vec3 spectral=vec3(.38,.72,1.0)*prismatic
               +vec3(1.0,.62,.78)*prismatic*.58
               +vec3(1.0,.91,.68)*prismatic*.44;
  vec3 white=vec3(1.0,.995,.97);
  vec3 spec=white*(innerRim*.56+outerRim*.34+topSheen*.58+bottomSheen*.34);
  spec+=white*(sweep*.48+caustic*.25+lensRing*.24);
  spec+=vec3(.66,.83,1.)*lens*.15;
  spec+=white*(broadReflection*.025+abs(flow)*.018);
  float alpha=.018+fresnel*.10+innerRim*.17+outerRim*.12
              +topSheen*.10+bottomSheen*.055+sweep*.065
              +caustic*.035+lens*.035+lensRing*.045;
  vec3 color=base*.18+spectral+spec;
  color+=vec3(.18,.28,.40)*abs(n.x*n.y)*fresnel*.10;
  gl_FragColor=vec4(color,clamp(alpha,0.,.42));
 }
 `;
 function makeShader(gl,type,src){
  const s=gl.createShader(type);gl.shaderSource(s,src);gl.compileShader(s);
  if(!gl.getShaderParameter(s,gl.COMPILE_STATUS))throw Error(gl.getShaderInfoLog(s));
  return s;
 }
 targets.forEach(el=>{
  try{
   const canvas=document.createElement('canvas');
   const isInvite=el.id==='pushInvite';
   canvas.className='liquid-shader-canvas '+(isInvite?'invite-liquid-shader':'header-liquid-shader');
   canvas.setAttribute('aria-hidden','true');
   const gl=canvas.getContext('webgl',{alpha:true,antialias:true,premultipliedAlpha:false,powerPreference:'low-power'});
   if(!gl)return;
   const program=gl.createProgram();
   gl.attachShader(program,makeShader(gl,gl.VERTEX_SHADER,vertex));
   gl.attachShader(program,makeShader(gl,gl.FRAGMENT_SHADER,fragment));
   gl.linkProgram(program);
   if(!gl.getProgramParameter(program,gl.LINK_STATUS))throw Error(gl.getProgramInfoLog(program));
   const buffer=gl.createBuffer();gl.bindBuffer(gl.ARRAY_BUFFER,buffer);
   gl.bufferData(gl.ARRAY_BUFFER,new Float32Array([-1,-1,1,-1,-1,1,1,1]),gl.STATIC_DRAW);
   gl.useProgram(program);
   const loc=gl.getAttribLocation(program,'p');gl.enableVertexAttribArray(loc);
   gl.vertexAttribPointer(loc,2,gl.FLOAT,false,0,0);
   gl.enable(gl.BLEND);gl.blendFunc(gl.SRC_ALPHA,gl.ONE_MINUS_SRC_ALPHA);
   const time=gl.getUniformLocation(program,'t');
   const pointerLoc=gl.getUniformLocation(program,'pointer');
   const sizeLoc=gl.getUniformLocation(program,'size');
   let pointer=[.5,.5],raf=0,last=0,started=performance.now();
   el.insertBefore(canvas,el.firstChild);
   el.classList.add('liquid-shader-ready',isInvite?'invite-liquid-shader-overlay':'liquid-shader-overlay');
   const move=e=>{
    const r=el.getBoundingClientRect();
    pointer=[Math.max(0,Math.min(1,(e.clientX-r.left)/r.width)),Math.max(0,Math.min(1,(e.clientY-r.top)/r.height))];
   };
   el.addEventListener('pointermove',move,{passive:true});
   const resize=()=>{
    const r=el.getBoundingClientRect(),dpr=Math.min(devicePixelRatio||1,1.5);
    const w=Math.max(1,Math.round(r.width*dpr)),h=Math.max(1,Math.round(r.height*dpr));
    if(canvas.width!==w||canvas.height!==h){canvas.width=w;canvas.height=h;}
   };
   const observer=new ResizeObserver(resize);observer.observe(el);resize();
   const draw=now=>{
    raf=0;if(!el.isConnected){observer.disconnect();return;}
    if(document.visibilityState!=='visible'){raf=requestAnimationFrame(draw);return;}
    if(now-last<32){raf=requestAnimationFrame(draw);return;}
    last=now;resize();const r=el.getBoundingClientRect();
    gl.viewport(0,0,canvas.width,canvas.height);gl.clearColor(0,0,0,0);gl.clear(gl.COLOR_BUFFER_BIT);
    gl.useProgram(program);gl.uniform1f(time,(now-started)/1000);
    gl.uniform2f(pointerLoc,pointer[0],pointer[1]);gl.uniform2f(sizeLoc,r.width,r.height);
    gl.drawArrays(gl.TRIANGLE_STRIP,0,4);raf=requestAnimationFrame(draw);
   };
   const start=()=>{if(!raf)raf=requestAnimationFrame(draw);};
   start();
   document.addEventListener('visibilitychange',()=>{if(document.visibilityState==='visible')start();});
  }catch(e){console.warn('Liquid Glass shader unavailable:',e);}
 });
})();