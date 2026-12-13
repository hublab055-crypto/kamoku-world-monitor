// Ship-local X is starboard/right, +Z aft. Dimensions in metres.
export const SHIP_WIDTH=14,SHIP_HALF_WIDTH=SHIP_WIDTH/2,SHIP_WALK_LIMIT=SHIP_HALF_WIDTH-.52;
export const ASSEMBLY_LOCATION=Object.freeze({x:5.45,z:-1.35});
export const WORKPIECE_SHELF=Object.freeze({x:5.45,z:.60,width:1.55,depth:.68,levels:[.47,.92,1.37]});
export const LIVING_FURNITURE=Object.freeze([
 {x:-5.65,z:-2.35,width:1.35,depth:2.15,kind:"bed"},
 {x:-5.65,z:1.85,width:1.25,depth:1.9,kind:"sofa"},
 {x:-4.15,z:1.85,width:.65,depth:1.05,kind:"table"},
 {x:-5.8,z:3.65,width:1.45,depth:.45,kind:"storage"}
]);
export const footprint=b=>({x1:b.x-b.width/2,x2:b.x+b.width/2,z1:b.z-b.depth/2,z2:b.z+b.depth/2});
