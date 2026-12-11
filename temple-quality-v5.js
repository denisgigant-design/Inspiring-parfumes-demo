// Adaptive quality: Apple devices and desktop-site iPads receive a separate GPU budget.
const ua=typeof navigator==='undefined'?'':navigator.userAgent, platform=typeof navigator==='undefined'?'':navigator.platform;
export const appleTouch=/iPhone|iPad|iPod/i.test(ua)||(/Mac/i.test(platform)&&(navigator.maxTouchPoints||0)>1);
export const appleDesktop=!appleTouch&&(/Macintosh|Mac OS X/i.test(ua)||/Mac/i.test(platform));
export const appleGPU=appleTouch||appleDesktop;
export const compactGPU=typeof window!=='undefined'&&(appleGPU||matchMedia('(pointer:coarse)').matches||innerWidth<850);
export const budgetRatio=(w,h)=>Math.max(.5,Math.min(Math.max(1,devicePixelRatio||1),appleTouch?1.35:appleDesktop?1.4:compactGPU?1.7:1.75,Math.sqrt((appleTouch?700000:appleDesktop?1150000:compactGPU?1450000:3500000)/Math.max(1,w*h)),4096/Math.max(1,w,h)));
