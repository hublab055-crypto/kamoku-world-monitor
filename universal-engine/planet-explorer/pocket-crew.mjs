// Small, untextured shipmates. Each rigid group is one indexed mesh.
const ink=[.17,.13,.18],cream=[1,.95,.82],pink=[1,.56,.54],navy=[.16,.24,.37],gold=[1,.78,.29];
const styles=[
 ["bear",[.95,.65,.37],[.18,.65,.66]],
 ["hare",[1,.88,.76],[.86,.38,.38]],
 ["cat",[.62,.76,.89],[.35,.47,.83]],
 ["pup",[.87,.57,.4],[.95,.58,.19]],
 ["bear",[.74,.62,.87],[.56,.4,.75]],
 ["cat",[.95,.78,.56],[.24,.63,.52]]
];
const posts=["navigator","communications","helmsman","engineer","companion","bridge-engineer"];
export function crewStyle(id){
 const n=posts.indexOf(id);
 return n>=0?n:id.startsWith("security")?(Number(id.split("-")[1])||1)%styles.length:
  id==="engineer-maintenance"?0:5;
}
function group(){
 const positions=[],colors=[],normals=[],indices=[];
 function ball(color,x,y,z,w,h,d,angle=0,count=10){
  const offset=positions.length/3,c=Math.cos(angle),s=Math.sin(angle),rows=Math.ceil(count*.65);
  for(let j=0;j<=rows;j++){
   const b=Math.PI*(j/rows-.5);
   for(let i=0;i<count;i++){
    const a=i*2*Math.PI/count,X=Math.cos(b)*Math.cos(a),Y=Math.sin(b),Z=Math.cos(b)*Math.sin(a);
    positions.push(x+c*w*X-s*h*Y,y+s*w*X+c*h*Y,z+d*Z);
    const m=Math.hypot(X/w,Y/h,Z/d);
    normals.push((c*X/w-s*Y/h)/m,(s*X/w+c*Y/h)/m,Z/d/m);
    colors.push(...color);
    if(j<rows){
     const k=offset+j*count+i,l=offset+j*count+(i+1)%count;
     indices.push(k,k+count,l,l,k+count,l+count);
    }
   }
  }
 }
 return {ball,mesh:{positions,colors,normals,indices}};
}
export function pocketMeshes(style){
 const [animal,fur,suit]=styles[style],parts={};
 const part=name=>{const g=group();parts[name]=g.mesh;return g.ball;};
 const head=part("head"),open=part("eyes"),closed=part("blink"),talk=part("talk"),smile=part("smile");
 head(fur,0,0,0,.356,.313,.305,0,24);
 head(cream,0,-.093,.238,.182,.116,.069,0,16);
 head(ink,0,-.057,.305,.033,.021,.014);
 for(const side of [-1,1]){
  const x=side*.144;
  if(animal==="cat"){
   for(let j=0;j<4;j++)head(fur,side*(.225+j*.015),.202+j*.04,-.026,.117-j*.023,.107-j*.013,.09-j*.014);
   head(pink,side*.249,.265,.045,.043,.069,.024,-side*.26);
  }else{
   const long=animal==="hare",drop=animal==="pup";
   const ex=side*(long?.147:drop?.319:.245),ey=long?.333:drop?.03:.234;
   const h=long?.207:drop?.196:.11;
   head(drop?[.48,.27,.21]:fur,ex,ey,-.046,.104,h,.083,side*(drop?.2:-.25),14);
   if(!drop)head(pink,ex,ey+.018,.012,.058,h*.69,.03,-side*.25);
  }
  head(pink,side*.219,-.068,.233,.052,.028,.019,side*.08);
  open(ink,x,.013,.274,.032,.048,.024,0,14);
  open([1,1,1],x-.008,.031,.296,.010,.012,.006);
  closed(ink,x,.011,.281,.039,.006,.008,side*.10);
  smile(ink,side*.031,-.119,.306,.034,.006,.006,side*.32);
 }
 talk(ink,0,-.12,.305,.038,.026,.009);
 talk(pink,0,-.132,.312,.024,.009,.005);
 // Radio earpiece, star-coloured status lamp and swept forelock.
 head(navy,-.341,-.003,0,.054,.095,.095);
 head(gold,-.382,-.003,0,.017,.055,.055);
 head(fur,.02,.28,.096,.059,.093,.058,-.68);
 const body=part("body");
 body(suit,0,.03,0,.239,.312,.19,0,16);
 body(navy,0,-.148,0,.232,.135,.19);
 body(cream,0,.078,.136,.158,.168,.055);
 body(suit,0,.081,.18,.114,.087,.023);
 body(navy,0,.084,.198,.09,.058,.011);
 for(const i of [-1,0,1])body(i===1?gold:cream,.042*i,.083,.209,.011,.011,.008);
 body(gold,0,.238,0,.239,.067,.203);
 body(gold,.159,.173,.136,.052,.115,.043,.48);
 body(navy,0,.082,-.168,.188,.201,.101);
 const arm=part("arm"),leg=part("leg");
 arm(suit,0,-.128,0,.096,.186,.097);
 arm(navy,0,-.248,0,.09,.055,.095);
 arm(cream,0,-.315,.018,.09,.096,.102);
 leg(navy,0,-.115,0,.106,.171,.11);
 leg(suit,0,-.231,0,.108,.068,.112);
 leg(navy,0,-.308,.042,.116,.09,.161);
 leg(cream,0,-.361,.045,.114,.041,.158);
 return parts;
}
