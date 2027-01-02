// Sculpt the existing two 14-column, six-ring nostril openings. Measurements
// are in the actor's head frame, relative to the underside of the nose.
// The first ring draws the alar lobule, the next rolls under to the sill.
// Column order follows the border from the medial foot around the wing.
const lobule=[
 [2.,-5.05,-7.9],[6.6,-4.2,-10.76],[12.6,-4.19,-12.83],[17.,-3.5,-14.44],
 [19.55,-1.55,-13.88],[20.2,2.4,-11.87],[19.65,5.9,-10.1],[17.65,9.1,-8.66],
 [13.1,10.75,-4.32],[7.2,10.0,3.1],[2.6,8.4,5.7],[1.7,3.7,3.3],
 [1.45,-1.2,-.4],[1.63,-3.7,-4.1]
];
const roll=[
 [4.55,-3.3,-8.5],[7.55,-3.21,-10.28],[12.2,-3.28,-11.44],[15.97,-2.94,-11.5],
 [17.9,-1.68,-10.7],[18.41,.7,-8.9],[17.6,3.45,-6.4],[15.48,5.24,-4.6],
 [12.6,6.15,-2.9],[8.3,5.9,.3],[5.35,4.1,1.4],[3.95,2.1,1.1],
 [3.34,-.23,-1.05],[3.7,-2.15,-5.1]
];
// Actor-specific proportions. A longer nasal spine has a different
// relationship to the upper lip than a short, turned-up tip.
const profiles={
 tapered:{offset:.33,width:1.04,depth:-1.82,turn:.15,bridge:.69,round:1.94},
 oval:   {width:.975,depth:0,turn:.04,bridge:1.9,round:1.1},
 heart:  {width:1.00,depth:-.5,turn:.17,bridge:1.2,round:1.5},
 diamond:{width:1.12,depth:-1.,turn:.07,bridge:.7,round:1.9},
 square: {width:1.075,depth:-2.55,turn:0,bridge:1.3,round:1.5}
};
const rim=[
 // Aperture half-width, height, distance into the vestibule.
 [5.16,2.34,0],[4.22,1.73,.76],[3.95,1.61,3.2],[3.05,1.2,6.0]
];
const at=(r,c=0)=>80*r+(80+c)%80;

const bell=x=>Math.exp(-x*x);
const blend=(a,b,k)=>a+(b-a)*k;

export function fitNasalCartilage(source,p,scale,sculpt,d){
 const shape=Object.hasOwn(profiles,sculpt?.cranium)&&profiles[sculpt.cranium];
 if(!shape||source.nares?.length!==2)return;
 const mm=scale*.001;
 const x=i=>p[3*i]/mm,y=i=>p[3*i+1]/mm,z=i=>p[3*i+2]/mm;
 // Tie the base to the philtrum, the projection to the moving tip.
 const y0=blend(y(at(22)),y(at(19))+9.1,.48)-.55;
 const z0=blend(z(at(22)),z(at(25))-10,.47)+shape.depth;
 // Keep the lateral attachment inside the next cheek column at slider extremes.
 const w=Math.min((Math.abs(x(at(22,4)))-1.6)/22.9,shape.width*(sculpt.alarScale??1)*(1+.11*d.alaWidth+.04*d.alaFlare+.05*(d.noseSize-1)));
 // Apply the same curvature to the crease, lobule and recessed opening
 // so custom width and tilt edits still meet the surrounding skin.
 const rounding=sculpt.alarRoll??0;
 const changes=source.detailRefined?new Float32Array(3*(source.nares[1]+1)):null;
 function move(i,X,Y,Z,k=1){
  const j=i*3;
  for(let a=0;a<3;a++){
   const delta=k*((a===0?X:a===1?Y:Z)*mm-p[j+a]);
   if(changes)changes[j+a]+=delta;
   p[j+a]+=delta;
  }
 }
 // Keep the glabella and tip fixed while grading the dorsum. Widen
 // the two domes beneath the nasal bones to remove a knife-edge ridge.
 for(let row=24;row<=33;row++)for(let col=-3;col<=3;col++){
  const i=at(row,col),a=Math.abs(x(i));
  const ridge=shape.bridge*bell((row-29)/2.55)*bell(a/12);
  const peak=bell((row-25.2)/1.86);
  const shoulder=bell((a-8)/5.1)*bell((row-25.6)/2.2);
  move(i,x(i),y(i)-.83*peak*bell(a/12),
   z(i)+ridge-shape.round*peak*bell(a/8.5)+1.56*shoulder);
 }
 for(const [which,end] of source.nares.entries()){
  const side=which===0?-1:1;
  const sx=w*side;
  // The outer crease turns back into the nasolabial plane.
  for(let r=20;r<=24;r++){
   const i=at(r,3*side);
   move(i,sx*(21.65+1.25*bell((r-22)/1.52)),y(i),z(i)-.37*bell((r-22)/1.5)+1.4*rounding*bell((r-23)/1.2),.84);
  }
  for(const col of [1,2]){
   const i=at(20,col*side);
   move(i,x(i),blend(y(at(19,col*side)),y0-5.24,.55),blend(z(at(19,col*side)),z0-(col===1?10.84:13.39),.47));
  }
  const tipSupport=Math.max(0,-shape.depth);
  const wingBias=1.25*d.alaThickness+.54*d.alaFlare+rounding;
  const space=1.12*d.nostrilSpacing;
  const anchor=10.25+space;
  for(let col=0;col<14;col++){
   for(const [ring,points] of [lobule,roll].entries()){
    const [a,b,c]=points[col],i=end-84+col+14*ring;
    const wing=bell((a-17)/4.7);
    const upperFold=rounding?rounding*bell((b-9)/3.5)*bell((a-17)/5)*1.5:0;
    move(i,sx*(a+ring*.46*space),y0+b+wing*(.5*d.alaThickness-.23*rounding),
     z0+c+wing*wingBias-upperFold+bell((a-5)/6.3)*bell((b-7)/4)*tipSupport,.94);
   }
   // The aperture faces down and slightly out, with the medial end
   // farther forward. The dark interior recedes up behind the rim.
   const phi=(col-5)*Math.PI/7,u=Math.cos(phi),v=Math.sin(phi);
   for(let j=0;j<4;j++){
    const [rx,ry,depth]=rim[j];
    const across=rx*u*(1+.145*d.nostrilWidth)*(1-.069*rounding);
    const rise=ry*v*(1-(.13+.12*rounding)*u)*(1+.165*d.nostrilHeight);
    const tilt=(-.169+.18*d.nostrilTilt)*across;
    const Y=y0+(shape.offset??.245)+rise+tilt+.73*depth+shape.turn*rise-rounding*(.29+.25*u-.04*rise);
    const Z=z0-7.15-.58*across+1.38*rise-.76*depth+.36*rounding;
    move(end-56+14*j+col,sx*(anchor+across),Y,Z);
   }
  }
  move(end,sx*anchor,y0+6.1,z0-14.6);
 }
 // Each triangle in the detail mesh has three shared edge midpoints.
 // Transfer the same displacement to those points, retaining the
 // authored curvature and keeping the border watertight at both LODs.
 if(!changes)return;
 const edges=nasalEdges(source);
 for(let k=0;k<edges.length;k+=3){
  const a=edges[k]*3,b=edges[k+1]*3,id=edges[k+2]*3;
  for(let j=0;j<3;j++)p[id+j]+=.5*(changes[a+j]+changes[b+j]);
 }
}

// refineAvatarFace stores four triangles per original face. Cache only
// the edges touching the nasal rows or the inserted rings, once per mesh.
const edgeCache=new WeakMap();
function nasalEdges(source){
 const idx=source.indices;
 if(edgeCache.has(idx))return edgeCache.get(idx);
 const seen=new Set(),edges=[];
 const relevant=i=>(i>=at(20)&&i<at(34))||i>=source.nares[0]-84;
 function add(a,b,id){
  if(seen.has(id)||(!relevant(a)&&!relevant(b)))return;
  seen.add(id);
  edges.push(a,b,id);
 }
 for(let i=0;i<idx.length;i+=12){
  const a=idx[i],b=idx[i+4],c=idx[i+8];
  add(a,b,idx[i+1]);add(b,c,idx[i+5]);add(c,a,idx[i+2]);
 }
 const result=Uint32Array.from(edges);
 edgeCache.set(idx,result);
 return result;
}

// Even out the highlights along the tiny triangles under the alar rim.
// Do not smooth between the outer skin and the dark vestibule.
export function smoothNasalEdges(source,n){
 if(!source.detailRefined)return;
 const edges=nasalEdges(source);
 for(let k=0;k<edges.length;k+=3){
  const a=edges[k]*3,b=edges[k+1]*3,i=edges[k+2]*3;
  if(n[a]*n[b]+n[a+1]*n[b+1]+n[a+2]*n[b+2]<.35)continue;
  const x=n[a]+n[b]+.6*n[i],y=n[a+1]+n[b+1]+.6*n[i+1],z=n[a+2]+n[b+2]+.6*n[i+2];
  const len=Math.hypot(x,y,z)||1;
  n[i]=x/len;n[i+1]=y/len;n[i+2]=z/len;
 }
}
