// Original low-poly furniture; no external assets or branded product models.
import {CABIN_CATALOG,CABIN_BOUNDS,CABIN_WALLS,CABIN_DOOR,CABIN_THEMES,normalizeCabin} from "./ship-personal-cabin.mjs?v=20261227-personal-cabin";
const dark=[.09,.10,.11],metal=[.49,.51,.54],white=[.94,.94,.92],green=[.20,.45,.24],gold=[.80,.63,.32];
const faces=[
 [[0,0,1],[[-1,-1,1],[1,-1,1],[1,1,1],[-1,1,1]]],
 [[0,0,-1],[[1,-1,-1],[-1,-1,-1],[-1,1,-1],[1,1,-1]]],
 [[1,0,0],[[1,-1,1],[1,-1,-1],[1,1,-1],[1,1,1]]],
 [[-1,0,0],[[-1,-1,-1],[-1,-1,1],[-1,1,1],[-1,1,-1]]],
 [[0,1,0],[[-1,1,1],[1,1,1],[1,1,-1],[-1,1,-1]]],
 [[0,-1,0],[[-1,-1,-1],[1,-1,-1],[1,-1,1],[-1,-1,1]]]
];
export function personalCabinGeometry(data,upperY=3.2){
 const cabin=normalizeCabin(data),t=CABIN_THEMES[cabin.theme],g={positions:[],normals:[],colors:[],indices:[]};
 let ox=0,oz=0,cs=1,sn=0;
 function box(x,y,z,w,h,d,col){
  for(const [n,points] of faces){
   const i=g.positions.length/3;
   for(const p of points){
    const xx=x+p[0]*w/2,zz=z+p[2]*d/2;
    g.positions.push(ox+xx*cs+zz*sn,upperY+y+p[1]*h/2,oz-xx*sn+zz*cs);
    g.normals.push(n[0]*cs+n[2]*sn,n[1],-n[0]*sn+n[2]*cs);
    g.colors.push(...col);
   }
   g.indices.push(i,i+1,i+2,i,i+2,i+3);
  }
 }
 const b=CABIN_BOUNDS,cx=(b.x1+b.x2)/2,cz=(b.z1+b.z2)/2;
 box(cx,.027,cz,b.x2-b.x1,.024,b.z2-b.z1,t.floor);
 for(let x=b.x1+.28;x<b.x2-.10;x+=.48)box(x,.041,cz,.014,.004,b.z2-b.z1-.12,t.wood);
 for(const w of CABIN_WALLS){
  const x=(w.x1+w.x2)/2,z=(w.z1+w.z2)/2,dx=w.x2-w.x1,dz=w.z2-w.z1;
  box(x,1.69,z,dx,3.38,dz,t.wall);
  box(x,.09,z,dx+.025,.18,dz+.025,t.wood);
  box(x,3.22,z,dx+.045,.075,dz+.045,t.accent);
 }
 const doorZ=(CABIN_DOOR.z1+CABIN_DOOR.z2)/2;
 box(CABIN_DOOR.x,3.02,doorZ,.21,.35,CABIN_DOOR.z2-CABIN_DOOR.z1,t.wood);
 for(const z of [CABIN_DOOR.z1,CABIN_DOOR.z2])box(CABIN_DOOR.x,1.55,z,.21,3.1,.12,t.wood);
 box(CABIN_DOOR.x,2.88,doorZ,.24,.045,1.27,t.accent);
 // An understated ceiling tray and perimeter strips stay above the walk envelope.
 box(cx,3.30,cz,4.9,.11,6.9,t.wood);
 for(const x of [cx-2.18,cx+2.18])box(x,3.225,cz,.07,.035,6.5,t.accent);
 box(cx,3.22,cz,1.4,.05,.30,t.linen);
 for(const f of cabin.items){
  ox=f.x;oz=f.z;cs=Math.cos(f.turn*Math.PI/2);sn=Math.sin(f.turn*Math.PI/2);
  const {width:w,depth:d}=CABIN_CATALOG[f.kind];
  const legs=(height)=>{for(const x of [-w/2+.09,w/2-.09])for(const z of [-d/2+.09,d/2-.09])box(x,height/2,z,.075,height,.075,dark);};
  const casework=(height,levels)=>{
   box(0,height/2,-d/2+.025,w,height,.05,t.wood);
   for(const x of [-w/2+.035,w/2-.035])box(x,height/2,0,.07,height,d,t.wood);
   for(const y of levels)box(0,y,0,w,.06,d,t.wood);
  };
  switch(f.kind){
   case "bed":
    box(0,.21,0,w,.42,d,t.wood);box(0,.49,0,w-.08,.16,d-.08,t.linen);
    box(0,.59,.25,w-.10,.055,d-.55,t.fabric);box(0,.78,-d/2+.04,w,1.05,.08,t.wood);
    box(0,.63,-d/2+.27,w-.40,.13,.38,t.linen);break;
   case "sofa":
    box(0,.19,0,w-.08,.27,d-.10,t.wood);box(.04,.39,0,w-.26,.26,d-.24,t.fabric);
    box(-w/2+.12,.67,0,.24,.82,d,t.fabric);
    for(const z of [-d/2+.10,d/2-.10])box(.02,.58,z,w-.08,.36,.20,t.fabric);
    for(const z of [-.44,.44])box(.08,.53,z,w-.33,.12,.70,t.linen);break;
   case "table":case "desk":
    {const h=f.kind==="desk"?.76:.50;legs(h-.06);box(0,h-.025,0,w,.075,d,t.wood);
     if(f.kind==="desk"){box(0,h+.24,-d/2+.07,.68,.39,.06,dark);box(0,h+.24,-d/2+.11,.61,.30,.018,[.15,.43,.55]);box(0,h+.05,.06,.43,.035,.15,metal);}
     else{box(0,h+.04,0,.24,.075,.18,t.accent);box(0,h+.105,0,.23,.04,.17,t.linen);}break;}
   case "chair":
    legs(.43);box(0,.47,0,w,.12,d,t.fabric);box(0,.83,-d/2+.06,w,.69,.12,t.fabric);break;
   case "storage":
    box(0,.65,0,w,1.3,d,t.wood);
    for(const y of [.30,.65,1]){box(0,y,d/2+.009,w-.09,.29,.023,t.wall);box(0,y,d/2+.034,.23,.035,.04,t.accent);}break;
   case "wardrobe":{
    casework(2.12,[.08,1.92,2.09]);box(0,1.82,0,w-.14,.045,.045,metal);
    for(let j=0;j<4;j++){const x=-w*.36+j*w*.24,col=[t.fabric,dark,t.wall,[.24,.37,.45]][j];
     box(x,1.30,0,.25,.75,.19,col);box(x-.15,1.43,0,.105,.47,.16,col);box(x+.15,1.43,0,.105,.47,.16,col);
     box(x,1.65,.105,.12,.045,.035,t.linen);box(x,1.48,.109,.043,.25,.022,t.accent);box(x,1.74,0,.035,.14,.035,metal);
     for(const dx of [-.064,.064])box(x+dx,.64,0,.10,.59,.16,col);
    }break;}
   case "shoes":{
    casework(1.62,[.07,.45,.83,1.21,1.59]);
    for(const y of [.45,.83,1.21])for(const x of [-.42,.18])for(const dx of [-.085,.085]){
     box(x+dx,y+.10,.02,.14,.13,.29,dark);box(x+dx,y+.06,.08,.14,.045,.31,t.accent);
    }break;}
   case "accessories":{
    casework(1.88,[.08,.45,.83,1.25,1.85]);
    box(0,1.68,-d/2+.07,w-.14,.035,.035,t.accent);
    for(const x of [-.47,-.15,.17,.49]){
     // Wristwatch: band, case and dial; glasses above; pen below.
     box(x,1.03,.04,.075,.31,.026,t.wood);box(x,1.03,.075,.13,.13,.047,gold);
     box(x,1.03,.103,.094,.094,.014,white);box(x,1.052,.112,.012,.053,.012,dark);
     box(x,.65,.01,.038,.25,.038,metal);box(x,.72,.048,.054,.095,.019,dark);
     for(const s of [-1,1]){box(x+s*.055,1.45,.06,.095,.07,.023,dark);box(x+s*.055,1.45,.078,.06,.041,.009,t.accent);}
     box(x,1.45,.06,.026,.024,.025,dark);
    }break;}
   case "bookcase":{
    casework(1.86,[.07,.50,.94,1.39,1.83]);
    for(const y of [.50,.94,1.39])for(let n=0;n<6;n++)box(-.39+n*.14,y+.16,.0,.105,.30,.29,[t.accent,t.fabric,t.wall,t.linen][n%4]);
    break;}
   case "plant":
    box(0,.16,0,.34,.32,.34,t.wood);box(0,.55,0,.05,.49,.05,green);
    for(const [x,y,z] of [[0,.90,0],[-.14,.68,.04],[.14,.73,-.04],[.05,.59,.16],[-.08,.81,-.13]])box(x,y,z,.24,.14,.16,green);break;
   case "lamp":
    box(0,.045,0,.38,.09,.38,dark);box(0,.75,0,.055,1.45,.055,metal);box(0,1.53,0,.38,.28,.38,t.linen);break;
  }
 }
 return g;
}
export function personalCabinSoup(data,upperY=3.2){
 const g=personalCabinGeometry(data,upperY),a=[];
 for(const i of g.indices){const o=i*3;a.push(...g.positions.slice(o,o+3),...g.normals.slice(o,o+3),...g.colors.slice(o,o+3));}
 return a;
}
