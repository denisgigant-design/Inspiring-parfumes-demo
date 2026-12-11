// A phone in desktop-site mode still receives the mobile GPU budget.
export const compactGPU=typeof window!=='undefined'&&(matchMedia('(pointer:coarse)').matches||innerWidth<850);
export const budgetRatio=(w,h)=>Math.min(Math.max(1,devicePixelRatio||1),compactGPU?2.25:1.75,Math.sqrt((compactGPU?1950000:3500000)/Math.max(1,w*h)));
