// Vault coordinates share the skull's 1.60 m rest origin. Keep the lower
// face and the brow unchanged so the eye and forehead still meet.
const ease=t=>t<=0?0:t>=1?1:t*t*(3-2*t);
const breadth={tapered:.103,oval:.099,heart:.105,diamond:.097,square:.109};
export function shapeVault(p,x,h,z,sculpt){
 if(h<=45||!sculpt?.cranium)return;
 const square=sculpt.cranium==="square";
 const side=ease((Math.abs(x)-.042)/.05);
 // Ease the flat strip above the temples into the parietal ridge.
 const temple=ease((h-45)/24)*(1-ease((h-69)/43));
 p[0]-=x*side*temple*(square?.015:.019);
 if(h<=109)return;
 // Compress the high dome inward so the hair envelope stays outside
 // it through head rotations. Blend the upper rings into an ellipsoid
 // with a horizontal tangent instead of extending the pointed silhouette.
 const turn=ease((h-109)/34)*(1-ease((h-143)/29));
 p[0]-=x*(square?.011:.034)*turn;
 p[2]-=(z+.011)*.012*turn;
 const drop=square?.0083:.0095;
 p[1]-=drop*ease((h-109)/73);
 const crown=ease((h-142)/44);
 if(crown){
  const u=x/(breadth[sculpt.cranium]??.101);
  const v=(z+.010)/.113;
  const cap=.093-drop+.106*Math.sqrt(Math.max(0,1-u*u-v*v));
  p[1]+=Math.min(.002,cap-p[1])*crown;
 }
}
