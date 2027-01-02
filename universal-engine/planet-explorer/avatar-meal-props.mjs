// Coordinates in the Hand_R frame. +Z runs from little finger to thumb,
// -Y toward the fingers. The wrist solver aims the near rim at the lips.
export const MEAL_CONTACT=Object.freeze({
 drink:Object.freeze([.024,-.032,.068]),
 eat:Object.freeze([.024,-.052,.074])
});

function mealMesh(node,action){
 const positions=[],normals=[],colors=[],indices=[];
 const cup=action==="drink";
 const [x,y]=MEAL_CONTACT[action];
 const centerY=y-(cup?.032:.012);
 // Lathe a colored profile in millimetres. Give each bevel its own normal
 // and keep the circumferential shading continuous across the seam.
 function band(r,z,R,Z,color,dx=0,dy=0,count=28){
  const first=positions.length/3,len=Math.hypot(Z-z,R-r);
  const radial=(Z-z)/len,vertical=(r-R)/len;
  for(let i=0;i<count;i++){
   const a=2*Math.PI*i/count,c=Math.cos(a),s=Math.sin(a);
   for(const [radius,h] of [[r,z],[R,Z]]){
    positions.push(x+.001*(dx+radius*c),centerY+.001*(dy+radius*s),.001*h);
    normals.push(radial*c,radial*s,vertical);
    colors.push(...color);
   }
   const j=first+i*2,k=first+(i+1)%count*2;
   if(r)indices.push(j,k,j+1);
   if(R)indices.push(j+1,k,k+1);
  }
 }
 if(cup){
  // Insulated tumbler, recessed base, blue grip, rolled rim and tea.
  const teal=[.025,.23,.31],dark=[.012,.045,.066],silver=[.49,.64,.70],amber=[.94,.36,.04];
  band(0,-66,25,-66,dark);
  band(25,-66,28,-63,silver);
  band(28,-63,29,-54,dark);
  band(29,-54,29,-51,amber);
  band(29,-51,31,40,teal);
  band(31,40,31,44,silver);
  band(31,44,31,47,dark);
  band(31,47,32,64,teal);
  band(32,64,32,68,silver);
  band(32,68,29,68,[.76,.81,.84]);
  band(29,68,29,58,dark);
  band(29,58,0,58,[.16,.047,.011]);
 }else{
  // Nori-wrapped rice roll with three fillings, served in a paper sleeve.
  const rice=[.92,.86,.73],nori=[.023,.052,.03],paper=[.77,.52,.26];
  band(0,-46,25,-46,paper);
  band(25,-46,28,-39,paper);
  band(28,-39,28,13,paper);
  band(28,13,28,18,[.63,.11,.035]);
  band(28,18,28,24,rice);
  band(28,24,27,24,paper);
  band(27,24,27,58,nori);
  band(27,58,24,59,nori);
  band(24,59,22,67,rice);
  band(22,67,18,70,rice);
  band(18,70,0,70,rice);
  for(const [dx,dy,r,c] of [[0,5,8,[.94,.24,.11]],[-8,-5,7,[.97,.61,.07]],[7,-6,7,[.21,.48,.058]]]){
   band(r,70,r-1,74,c,dx,dy,12);
   band(r-1,74,0,74,c,dx,dy,12);
  }
 }
 const count=positions.length/3;
 const arrays={positions:new Float32Array(positions),colors:new Float32Array(colors),normals:new Float32Array(normals),
  uv:new Float32Array(count*2),joints:new Float32Array(count*4),weights:new Float32Array(count*4),
  morph0:new Float32Array(count*3),morph1:new Float32Array(count*3)};
 return {name:cup?"Travel tumbler":"Rice roll",material:cup?"polymer":"paper",mealProp:action,node,
  arrays,indices:new Uint32Array(indices),skin:null,textureImage:null,names:[]};
}

export function createMealProps(rig){
 const hand=rig?.jointsByName?.get("Hand_R");
 if(!rig?.isV10||!Number.isInteger(hand)||!rig.nodes?.[hand])return [];
 return ["drink","eat"].map(action=>mealMesh(hand,action));
}
