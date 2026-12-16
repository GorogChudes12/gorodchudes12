/* Real DOM-to-WebGL Liquid Glass via @ybouane/liquidglass. */
(async()=>{
 'use strict';
 const header=document.querySelector('.site-header');
 const invite=document.querySelector('#pushInvite');
 const glassElements=[header,invite].filter(Boolean);
 if(!glassElements.length)return;
 const config={
  blurAmount:.12,
  refraction:.82,
  chromAberration:.075,
  edgeHighlight:.24,
  specular:.72,
  fresnel:1,
  distortion:.035,
  cornerRadius:26,
  zRadius:22,
  opacity:.94,
  saturation:.18,
  tintStrength:0,
  brightness:.035,
  shadowOpacity:.22,
  shadowSpread:12,
  shadowOffsetY:2,
  floating:false,
  button:false
 };
 glassElements.forEach(el=>{
  el.dataset.config=JSON.stringify({
   ...config,
   cornerRadius:el===header?26:24,
   zRadius:el===header?22:20,
   button:el===header
  });
 });
 try{
  const {LiquidGlass}=await import('https://cdn.jsdelivr.net/npm/@ybouane/liquidglass/dist/index.js');
  const instance=await LiquidGlass.init({root:document.body,glassElements,defaults:config});
  window.__gorodLiquidGlass=instance;
  document.documentElement.classList.add('liquid-glass-library-ready');
  console.info('LiquidGlass WebGL initialized; FPS:',instance.fps);
 }catch(error){
  console.warn('LiquidGlass library could not initialize; CSS glass fallback remains active.',error);
  document.documentElement.classList.add('liquid-glass-library-fallback');
 }
})();