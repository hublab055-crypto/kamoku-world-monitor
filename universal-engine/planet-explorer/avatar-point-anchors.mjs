// Correspondences for the compact V10 portrait grids. Store vertex indices,
// never bind-space positions, so animation and profile edits cannot stale them.
// Subdivision appends vertices and keeps the original shell indices intact.
const empty=Object.freeze([]);
const cache=new WeakMap();
const sides=[-1,1];
const contour=[
 ["contourForehead",46,18],["contourTemple",38,18],["contourZygoma",30,18],
 ["contourMid",24,18],["contourJaw",19,18],["contourAngle",13,16],
 ["contourLower",8,16],["contourChinSide",6,13],["contourChinCurve",4,10],
 ["contourChin",4,0]
];
const cheek=[
 ["cheekHigh",28,8],["cheekOuter",28,12],["cheekInner",26,4],["cheekApple",24,8],
 ["cheekSide",22,13],["cheekHollow",20,10],["cheekLower",15,10],["cheekMouth",18,7]
];
const nose=[
 ["noseRoot",34,0],["noseUpper",32,0],["noseBridge",29,0],["noseLower",27,0],
 ["noseTip",24,0],["noseBase",20,0],["noseSide",29,2],["noseAlar",24,2],["noseWing",22,3]
];
function headAnchors(nares){
 const shell=sites=>sites.flatMap(([key,row,col])=>(col?sides:[0]).map(sign=>({
  key,sign,index:80*row+(80+sign*col)%80
 })));
 const nasal=shell(nose);
 for(const sign of sides){
  const rim=nares[sign<0?0:1]-56;
  for(const [key,offset] of [["nostrilInner",12],["nostrilTop",9],["nostrilOuter",5]])
   nasal.push({key,sign,index:rim+offset});
 }
 return {nose:nasal,contour:shell(contour),cheek:shell(cheek)};
}

// A curve stop can fall between two columns. Interpolate clip coordinates
// before the perspective divide, keeping the adjacent sample on the same row.
function stop(key,sign,column){
 const index=Math.floor(column),t=column-index;
 return t?{key,sign,index,index2:index+1,t}:{key,sign,index};
}
function featureAnchors(){
 const eye=[],brow=[],lip=[];
 for(const sign of sides){
  const at=(row,col)=>35*row+(sign<0?34-col:1050+col);
  // Lids share their corner vertices in space. Follow the actual moving
  // margins (rows 18 and 17), not the corneal cap or the lash tips.
  eye.push(stop("eyeInner",sign,at(18,0)),stop("eyeOuter",sign,at(18,34)));
  for(const [edge,row] of [["eyeUpper",18],["eyeLower",17]]){
   ["A","In","B","","C","Out","D"].forEach((suffix,i)=>{
    eye.push(stop(edge+suffix,sign,at(row,(i+1)*34/8)));
   });
  }
  for(const [key,row,col] of [
   ["browInner",29,2],["browUpperIn",29,10],["browUpper",29,18],["browArch",29,26],
   ["browTail",26,34],["browLowerOut",23,26],["browLower",23,18],
   ["browLowerIn",23,10],["browLowerStart",23,2]
  ])brow.push(stop(key,sign,at(row,col)));
 }
 // Keep the seam on the inner upper edge as the lower jaw opens.
 for(const [key,row,col] of [
  ["lipCenterTop",26,0],["lipTopIn",26,2],["lipBow",26,4],["lipTopOut",26,7.5],
  ["lipUpperSide",26,11],["lipEdge",26,14],["lipCorner",18,17],
  ["lipLowerOut",0,14],["lipLowerSide",0,11],["lipLowerIn",0,5.5],["lipBottom",0,0],
  ["lipSeamSide",18,8.5],["lipSeam",18,0]
 ])for(const sign of col?sides:[0])lip.push(stop(key,sign,2100+35*row+17+sign*col));
 return {eye,brow,lip};
}

export function avatarPointAnchors(source,group){
 if(!source)return empty;
 let groups=cache.get(source);
 if(!groups){
  if(source.cavities&&source.name==="Eyes, brows and lips")groups=featureAnchors();
  else if(source.nares?.length===2&&source.name==="Face and skull")groups=headAnchors(source.nares);
  else return empty;
  cache.set(source,groups);
 }
 return Object.hasOwn(groups,group)?groups[group]:empty;
}
