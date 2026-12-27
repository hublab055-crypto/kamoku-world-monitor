// ASTRA-01 stepped city: chart coordinates remain the saved visitor coordinates.
// Heights are inward (toward the rotation axis), relative to the port entry.
export const TERRACE_ENTRY=-173,TERRACE_END=-647,TERRACE_HALF=62,RAMP_HALF=4.5;
const clamp=(x,a=0,b=1)=>Math.max(a,Math.min(b,x));
const band=(start,end,rise)=>Object.freeze({start,end,rise,steps:Math.round(Math.abs(rise)/.18)});
export const TERRACE_BANDS=Object.freeze([
 band(-181,-191,2.4),band(-226,-236,3.6),band(-271,-281,3.6),
 band(-380,-388,-3.6),band(-422,-432,3.6),band(-466,-476,-2.4),
 band(-510,-520,3.6),band(-554,-564,3.6),band(-598,-608,-2.4)
]);
export const ALLEY_INNER=50,ALLEY_OUTER=56,ALLEY_RISE=1.8,ALLEY_STEPS=10;
export const CROSS_RAMPS=Object.freeze([[-302,-286],[-388,-380],[-520,-510],[-608,-598]]);
export const alleyRamp=z=>CROSS_RAMPS.some(([a,b])=>z>=a&&z<=b);
export function terraceBand(z){return TERRACE_BANDS.find(b=>z<b.start&&z>b.end)||null;}
const staircase=(t,steps)=>clamp(Math.floor(clamp(t)*steps+1e-9)/steps);
function mainHeight(z,stepped,sampleZ=z){
 let h=0;
 for(const b of TERRACE_BANDS){let t=clamp((b.start-(stepped?sampleZ:z))/(b.start-b.end));h+=b.rise*(stepped?staircase(t,b.steps):t);}
 return h;
}
function sideHeight(x,z,stepped,sampleX=x){
 const t=clamp((Math.abs(stepped?sampleX:x)-ALLEY_INNER)/(ALLEY_OUTER-ALLEY_INNER));
 return ALLEY_RISE*(stepped?staircase(t,ALLEY_STEPS):t)*clamp((TERRACE_ENTRY-z)/12);
}
/** Cell samples allow a mesh tread's two ends to retain an identical step
 * height. Ramps use continuous coordinates; the point API uses the same model. */
export function terraceCellHeight(x,z,sampleX=x,sampleZ=z){
 if(z>TERRACE_ENTRY)return 0;
 return mainHeight(z,Math.abs(sampleX)>RAMP_HALF,sampleZ)+sideHeight(x,z,!alleyRamp(sampleZ),sampleX);
}
export const cityElevation=(x,z)=>terraceCellHeight(x,z);
export function terraceSurface(x,z){
 if(z>=TERRACE_ENTRY)return "港湾連絡口";
 if(Math.abs(x)>ALLEY_INNER&&Math.abs(x)<ALLEY_OUTER)return alleyRamp(z)?"裏路地への坂道":"裏路地への石段";
 if(terraceBand(z))return Math.abs(x)<=RAMP_HALF?"坂道":"石段";
 if(Math.abs(x)>=ALLEY_OUTER)return "高架裏路地";
 return z<-286&&z>-302?"段丘広場":"テラス街";
}
export const TERRACE_MAX=Math.max(...TERRACE_BANDS.map((_,i)=>TERRACE_BANDS.slice(0,i+1).reduce((s,b)=>s+b.rise,0)))+ALLEY_RISE;
export function terraceGrid(){
 const xs=new Set([-TERRACE_HALF,TERRACE_HALF,-RAMP_HALF,RAMP_HALF,-7.5,7.5,0]);
 for(let x=-TERRACE_HALF;x<TERRACE_HALF;x+=6)xs.add(x);
 for(const side of [-1,1])for(let i=0;i<=ALLEY_STEPS;i++)xs.add(side*(ALLEY_INNER+(ALLEY_OUTER-ALLEY_INNER)*i/ALLEY_STEPS));
 const zs=new Set([TERRACE_END,TERRACE_ENTRY]);
 for(let z=TERRACE_END;z<TERRACE_ENTRY;z+=4)zs.add(z);
 for(const b of TERRACE_BANDS)for(let i=0;i<=b.steps;i++)zs.add(b.start+(b.end-b.start)*i/b.steps);
 for(const [a,b] of CROSS_RAMPS){zs.add(a);zs.add(b);}
 const order=s=>[...s].sort((a,b)=>a-b).filter((v,i,a)=>i===0||v-a[i-1]>1e-7);
 return {xs:order(xs),zs:order(zs)};
}
