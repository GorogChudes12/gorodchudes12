/* WebGL Liquid Glass via @ybouane/liquidglass. */
(async()=>{
 'use strict';
 const header=document.querySelector('.site-header');
 if(!header || !window.matchMedia('(min-width: 701px)').matches)return;
 const root=document.body;
 root.style.position='relative';
 let backdrop=document.getElementById('liquid-glass-backdrop');
 if(!backdrop){
  backdrop=document.createElement('div');
  backdrop.id='liquid-glass-backdrop';
  backdrop.setAttribute('aria-hidden','true');
  root.insertBefore(backdrop,root.firstChild);
 }
 const config={
  blurAmount:.18,refraction:.86,chromAberration:.055,edgeHighlight:.32,
  specular:.62,fresnel:1,distortion:.025,cornerRadius:26,zRadius:22,
  opacity:.72,saturation:.16,tintStrength:0,brightness:0,
  shadowOpacity:.18,shadowSpread:12,shadowOffsetY:2,floating:false,button:true
 };
 header.dataset.config=JSON.stringify(config);
 try{
  const {LiquidGlass}=await import('https://cdn.jsdelivr.net/npm/@ybouane/liquidglass/dist/index.js');
  const instance=await LiquidGlass.init({root,glassElements:[header],defaults:config});
  window.__gorodLiquidGlass=instance;
  document.documentElement.classList.add('liquid-glass-library-ready');
  console.info('LiquidGlass initialized:',instance.fps);
 }catch(error){
  console.warn('LiquidGlass initialization failed; translucent CSS fallback enabled.',error);
  document.documentElement.classList.add('liquid-glass-library-fallback');
 }
})();