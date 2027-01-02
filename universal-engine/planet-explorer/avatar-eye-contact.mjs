/** Camera-driven eye contact for the original V10 painted-eye meshes.
 * Relationships influence attention only; this never changes affinity or consent.
 */
const clamp=(v,a,b)=>Math.max(a,Math.min(b,Number.isFinite(v)?v:a));
const mix=(a,b,t)=>a+(b-a)*t;
const smooth=(a,b,x)=>{const t=clamp((x-a)/(b-a),0,1);return t*t*(3-2*t);};
const dot=(a,b)=>a[0]*b[0]+a[1]*b[1]+a[2]*b[2];
const unit=v=>{const n=Math.hypot(...v);return n>1e-8?v.map(x=>x/n):[0,0,0];};
const columns=m=>[[m[0],m[1],m[2]],[m[4],m[5],m[6]],[m[8],m[9],m[10]]];
const linear=(m,v)=>[m[0]*v[0]+m[4]*v[1]+m[8]*v[2],m[1]*v[0]+m[5]*v[1]+m[9]*v[2],m[2]*v[0]+m[6]*v[1]+m[10]*v[2]];
const point=(m,v)=>linear(m,v).map((x,i)=>x+m[12+i]);
const multiply=(a,b)=>{const out=new Array(16).fill(0);for(let c=0;c<4;c++)for(let r=0;r<4;r++)for(let k=0;k<4;k++)out[c*4+r]+=a[k*4+r]*b[c*4+k];return out;};
const seed=id=>{let h=2166136261;for(const c of String(id))h=Math.imul(h^c.charCodeAt(0),16777619);return (h>>>0)/4294967296;};
export function crewEyeAffinity(status){
 const points=clamp(status?.points,0,500),levels=[[0,0],[20,.28],[75,.62],[150,.82],[280,.96],[500,1]];
 for(let i=1;i<levels.length;i++)if(points<=levels[i][0]){
  const [a,b]=levels[i-1],[c,d]=levels[i];return mix(b,d,(points-a)/(c-a));
 }
 return 1;
}
export function stationEyeAffinity(person,id){
 // City chat pause totals are already saved per resident. Treat accumulated
 // conversation time as familiarity, not as a new trust or consent score.
 const previous=Number.isFinite(person?.cityPauses?.[id])?person.cityPauses[id]:0;
 const current=person?.cityChat?.id===id&&Number.isFinite(person.elapsed)&&Number.isFinite(person.cityChat.start)?Math.max(0,person.elapsed-person.cityChat.start):0;
 return .72*(1-Math.exp(-Math.max(0,previous+current)/150));
}
export const mrEyeAffinity=(affinity,anger=0)=>clamp(affinity/100,0,1)*(1-clamp(anger/85,0,1));
/** Stable staggered attention windows: familiar characters glance more often
 * and hold eye contact longer, but everyone periodically looks away.
 */
export function eyeContactDuty({affinity=0,talking=false,busy=false,avoid=false}={}){
 const a=clamp(affinity,0,1);
 if(avoid)return 0;
 const duty=talking?mix(.55,.94,a):mix(.18,.83,a);
 return busy&&!talking?duty*.46:duty;
}
export function eyeContactPulse(id,time,context={}){
 const duty=eyeContactDuty(context);if(duty===0)return 0;
 // A monotone clock varies the duration of successive holds and glances
 // without changing the ordering of attention windows across affinities.
 const offset=seed(id),period=7.2+offset*1.1;
 const t=Math.max(0,time)+offset*period;
 const phase=(t+.45*Math.sin(t*.72)+.31*Math.sin(t*.37))%period;
 const on=period*duty,edge=Math.min(.25,on*.32,(period-on)*.32);
 return smooth(0,edge,phase)*(1-smooth(on-edge,on,phase));
}
export function advanceEyeContact(state,id,dt,context){
 const step=clamp(dt,0,.12);
 state.clock=(state.clock||0)+step;
 const talking=Boolean(context?.talking&&!context?.avoid);
 if(talking&&!state.wasTalking)state.talkAge=0;
 if(talking)state.talkAge=(state.talkAge||0)+step;
 state.wasTalking=talking;
 // A conversational greeting gets prompt attention, then returns to the
 // relationship-dependent rhythm rather than forcing a permanent stare.
 const initial=talking?1-smooth(.75,1.35+clamp(context.affinity,0,1)*1.45,state.talkAge):0;
 const wanted=Number.isFinite(context?.direct)&&!context.avoid?clamp(context.direct,0,1):
  context?Math.max(initial,eyeContactPulse(id,state.clock,context)):0;
 const blend=1-Math.exp(-step*9);
 state.contact=mix(state.contact||0,wanted,blend);
 // Conversation otherwise freezes the pupils for the entire line. Visit
 // small targets around the listener's eyes and mouth, without moving the
 // head or interfering with a deliberate camera look or choreographed turn.
 if(talking&&!Number.isFinite(context.direct)){
  const t=state.clock+seed(id)*5;
  const hold=Math.floor(t*1.38+.31*Math.sin(t*2.1));
  state.fixX=.011*Math.sin(hold*2.37)*state.contact;
  state.fixY=-.007*(1+Math.cos(hold*1.93))*state.contact;
 }else state.fixX=state.fixY=0;
 // The eye reaches a new fixation before the heavier head catches up.
 state.headContact=mix(state.headContact||0,state.contact,1-Math.exp(-step*7.5));
 return state.contact;
}
/** Extract the two authored eye grids into a small static RGBA8 atlas.
 * Metadata limits protect unexpected GLBs. Each eye uses its own grid, and
 * shifting only the original eye colors never moves lids, brows or lip mesh.
 */
export function buildEyePalette(primitive){
 const meta=primitive?.gaze,columns=meta?.columns,ranges=meta?.ranges,a=primitive?.arrays;
 if(primitive?.name!=="Eyes, brows and lips"||!Number.isInteger(columns)||columns<4||columns>128||!Array.isArray(ranges)||ranges.length!==2||!a?.positions||!a.colors)return null;
 if(ranges.some(r=>!Array.isArray(r)||r.length!==2||!Number.isInteger(r[0])||!Number.isInteger(r[1])||r[0]<0||r[1]%columns||r[1]<columns*4||r[0]+r[1]>a.positions.length/3||r[0]+r[1]>a.colors.length/3))return null;
 const rows=ranges[0][1]/columns;if(rows>128||ranges[1][1]!==ranges[0][1])return null;
 if(Math.max(ranges[0][0],ranges[1][0])<Math.min(ranges[0][0]+ranges[0][1],ranges[1][0]+ranges[1][1]))return null;
 const width=columns*2,pixels=new Uint8Array(width*rows*4),centers=[],signs=[];
 const pos=i=>Array.from(a.positions.subarray(i*3,i*3+3));
 for(let eye=0;eye<2;eye++){
  const start=ranges[eye][0],row=Math.floor(rows/2),col=Math.floor(columns/2);
  centers.push(pos(start+row*columns+col));
  signs.push([Math.sign(pos(start+row*columns+columns-1)[0]-pos(start+row*columns)[0])||1,
   Math.sign(pos(start+(rows-1)*columns+col)[1]-pos(start+col)[1])||1]);
  for(let y=0;y<rows;y++)for(let x=0;x<columns;x++){
   const source=(start+y*columns+x)*3,target=(y*width+eye*columns+x)*4;
   for(let k=0;k<3;k++)pixels[target+k]=Math.round(clamp(a.colors[source+k],0,1)*255);
   pixels[target+3]=255;
  }
 }
 return {width,rows,columns,starts:ranges.map(r=>r[0]),centers,signs,pixels,skin:primitive.skin};
}
/** A camera-facing head correction supplements the existing conversation pose,
 * leaving work and authored gestures in control. Pitch follows quaternion X
 * rotation convention; the exact pupil target is solved after skeletal pose.
 */
export function cameraHeadLook(viewOrigin,avatar,eyeHeight,contact,current,busy=false){
 if(viewOrigin[3]!==1||contact<.01)return current;
 const [right,up,forward]=columns(avatar).map(unit);
 const local=[dot(viewOrigin,right),dot(viewOrigin,up)-eyeHeight,dot(viewOrigin,forward)];
 const distance=Math.hypot(...local),yaw=Math.atan2(local[0],local[2]);
 if(distance>9||local[2]<0||Math.abs(yaw)>1.55)return current;
 const weight=contact*(busy?.24:.78)*(1-smooth(6,9,distance));
 const pitch=-Math.atan2(local[1],Math.hypot(local[0],local[2]));
 return {...current,yaw:mix(current?.yaw||0,clamp(yaw*.68,-.47,.47),weight),
  pitch:mix(current?.pitch||0,clamp(pitch*.52,-.32,.26),weight)};
}
/** Actual posed head/eye anchors and projected camera, in the same world
 * coordinate system. Each pupil converges independently for close subjects.
 */
export function eyeCameraShifts(viewOrigin,avatar,rig,pose,palette,contact){
 if(viewOrigin[3]!==1||!palette||contact<.001)return [0,0,0,0];
 const head=rig.jointsByName?.get("Head"),headWorld=pose.world?.[head],skin=rig.skins?.[palette.skin];
 const j=skin?.joints?.indexOf(head);
 if(!headWorld||!(j>=0)||!skin.inverseBind?.[j])return [0,0,0,0];
 const bone=multiply(headWorld,skin.inverseBind[j]);
 const basis=columns(bone).map(axis=>unit(linear(avatar,axis)));
 if(basis.some(a=>Math.hypot(...a)<.5))return [0,0,0,0];
 return palette.centers.flatMap((center,eye)=>{
  const normalized=point(bone,center).map((x,i)=>(x-rig.center[i])*rig.scale);
  const eyePosition=linear(avatar,normalized);
  const target=viewOrigin.slice(0,3).map((v,i)=>v-eyePosition[i]);
  const local=basis.map(axis=>dot(target,axis)),distance=Math.hypot(...local);
  if(distance<.05||distance>9||local[2]<=0)return [0,0];
  const yaw=Math.atan2(local[0],local[2]),pitch=Math.atan2(local[1],Math.hypot(local[0],local[2]));
  const visible=(1-smooth(.82,1.34,Math.abs(yaw)))*(1-smooth(6,9,distance))*contact;
  return [clamp(yaw*.32,-.18,.18)*visible*palette.signs[eye][0],clamp(pitch*.57,-.20,.20)*visible*palette.signs[eye][1]];
 });
}
export function smoothEyeShifts(state,target,dt){
 const alpha=1-Math.exp(-clamp(dt,0,.12)*18);
 // Share the remaining travel across both eyes so a peripheral glance
 // preserves convergence without allowing either pupil past the rim.
 let dx=0,dy=0;
 if((state.fixX||state.fixY)&&target.some(Boolean)){
  const xRoom=Math.max(0,.18-Math.max(Math.abs(target[0]),Math.abs(target[2])));
  const yRoom=Math.max(0,.20-Math.max(Math.abs(target[1]),Math.abs(target[3])));
  dx=clamp(state.fixX,-xRoom,xRoom);
  dy=clamp(state.fixY,-yRoom,yRoom);
 }
 state.shifts=(state.shifts||[0,0,0,0]).map((v,i)=>{
  return mix(v,target[i]+(i%2?dy:dx),alpha);
 });
 return state.shifts;
}
// A static palette is sampled only on the two authored eye ranges. The edge
// deformation mask keeps corners and eyelid boundary colors where they were.
export const EYE_GAZE_GLSL=`
uniform sampler2D uEyePalette;
uniform ivec4 uEyeGrid;
uniform vec4 uEyeShift;
vec3 avatarEyeColor(vec3 original){
 int cols=uEyeGrid.x,rows=uEyeGrid.y;
 if(cols<4||rows<4)return original;
 int count=cols*rows,vertex=gl_VertexID,eye=-1,index=0;
 if(vertex>=uEyeGrid.z&&vertex<uEyeGrid.z+count){eye=0;index=vertex-uEyeGrid.z;}
 else if(vertex>=uEyeGrid.w&&vertex<uEyeGrid.w+count){eye=1;index=vertex-uEyeGrid.w;}
 if(eye<0)return original;
 vec2 shift=eye==0?uEyeShift.xy:uEyeShift.zw;
 if(abs(shift.x)+abs(shift.y)<.0001)return original;
 vec2 extent=vec2(float(cols-1),float(rows-1));
 vec2 q=vec2(float(index%cols),float(index/cols))/extent;
 vec2 edge=smoothstep(vec2(0.),vec2(.18),q)*(1.-smoothstep(vec2(.82),vec2(1.),q));
 vec2 uv=clamp(q-shift*edge,0.,1.)*extent;
 uv=(uv+vec2(float(eye*cols)+.5,.5))/vec2(float(cols*2),float(rows));
 return textureLod(uEyePalette,uv,0.).rgb;
}
`;
