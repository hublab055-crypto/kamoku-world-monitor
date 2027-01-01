// Shared 512 px instrument face. The source clock owns time zones and pauses.
export function paintDial(canvas,d){
 const c=canvas.getContext("2d");if(!c)return;
 c.save();c.setTransform(canvas.width/512,0,0,canvas.height/512,canvas.width/2,canvas.height/2);
 const tau=Math.PI*2,ice="#cefff3",gold="#ffae53",white="#f0f6fa";
 function ring(r,w,color,x=0,y=0){
  c.beginPath();c.arc(x,y,r,0,tau);c.lineWidth=w;c.strokeStyle=color;c.stroke();
 }
 function mark(angle,start,end,width,color){
  c.save();c.rotate(angle);c.fillStyle=color;c.fillRect(-width/2,-end,width,end-start);c.restore();
 }
 function label(s,y,size,color,weight=600,x=0){
  c.fillStyle=color;c.font=weight+" "+size+"px monospace";c.textAlign="center";c.textBaseline="middle";c.fillText(s,x,y);
 }
 const bg=c.createRadialGradient(-75,-110,2,0,0,265);
 bg.addColorStop(0,"#233e4a");bg.addColorStop(1,"#050e16");c.fillStyle=bg;c.fillRect(-256,-256,512,512);
 for(let i=0;i<360;i++)mark(i*tau/360,22,214,1,"#94e7ef09");
 for(let r=27;r<155;r+=3)ring(r,.75,"#a5d4df12");
 ring(158,1,"#75909b77");ring(161,2,"#02121a");
 for(let i=0;i<300;i++)if(i%5)mark(i*tau/300,230,235,.8,"#879ca5");
 for(let i=0;i<12;i++)mark(i*tau/12,208,236,12,"#82959d");
 ring(248,10,"#657785");ring(239,3,"#10181f");ring(214,1,"#73828b");
 for(let i=0;i<60;i++)mark(i*tau/60,i%5?222:211,234,i%5?2:7,i%5?"#869ba7":ice);
 if(d.style==="mechanical"){
  for(let i=1;i<=12;i++){
   const a=i*tau/12;
   label(String(i),-184*Math.cos(a),31,white,600,184*Math.sin(a));
  }
  label("UE / ORBIT",-106,18,white);label("LOCAL",-81,12,ice);
  c.fillStyle="#758c99";c.fillRect(86,-18,62,36);c.fillStyle="#06101a";c.fillRect(88,-16,58,32);
  label("SOL",-28,11,ice,600,117);
  label(String(d.worldDay),0,String(d.worldDay).length>3?12:18,white,600,117);
  // Recessed secondary dial for real-world time.
  c.save();c.translate(0,91);c.fillStyle="#07151f";c.beginPath();c.arc(0,0,58,0,tau);c.fill();for(let r=5;r<53;r+=3)ring(r,1,"#accad82a");ring(58,4,"#708596");ring(53,2,"#07141f");
  for(let i=0;i<60;i++)mark(i*tau/60,i%5?47:42,50,i%5?1:3,"#9aaebb");
  label("REAL",22,12,gold);hands(d.realHands,.27,gold);c.restore();
  hands(d.gameHands,1,ice);
 }else{
  label("U E   /   O R B I T",-144,16,white);
  label("LOCAL    SOL "+d.worldDay,-91,21,ice);
  label(d.local,-35,65,ice);c.fillStyle="#79939d";c.fillRect(-164,12,328,2);
  label("REAL",49,18,gold);label(d.real,94,45,white);
  label(d.paused?"PAUSED":String(d.scale)+" ×",155,18,gold);
  for(let i=0;i<=Number(d.local?.slice(-2));i++)mark(i*tau/60,200,207,5,ice);
 }
 function hands(data,scale,col){
  if(!data)return;
  c.save();c.scale(scale,scale);
  for(const [name,len,width] of [["hour",116,20],["minute",168,12]]){
   const a=data[name]*Math.PI/180;
   c.save();c.rotate(a);
   const bevel=c.createLinearGradient(-width/2,0,width/2,0);
   ["#536c7c","#e3f2f7","#708798","#334854"].forEach((v,i)=>bevel.addColorStop([0,.49,.5,1][i],v));
   c.beginPath();c.moveTo(-width/2,19);c.lineTo(-width/2,-len+13);c.lineTo(0,-len);c.lineTo(width/2,-len+13);c.lineTo(width/2,19);c.closePath();
   c.strokeStyle="#030d16";c.lineWidth=4;c.stroke();c.fillStyle=bevel;c.fill();
   mark(0,31,len-17,width*.53,col);c.restore();
  }
  c.save();c.rotate(data.second*Math.PI/180);mark(0,-35,207,3,gold);ring(8,3,gold,0,43);c.restore();
  ring(9,9,gold);ring(3,6,"#10212b");c.restore();
 }
 const gloss=c.createLinearGradient(-60,-240,80,170);
 gloss.addColorStop(0,"#e4faff24");gloss.addColorStop(.43,"#c4eaff08");gloss.addColorStop(.435,"#ffffff00");
 c.fillStyle=gloss;c.fillRect(-256,-256,512,512);c.restore();
}
export function dialTexture(gl,owner,display){
 if(!display||typeof document==="undefined")return null;
 if(!owner.dial){
  const canvas=document.createElement("canvas");canvas.width=canvas.height=512;
  const tex=gl.createTexture();gl.activeTexture(gl.TEXTURE1);gl.bindTexture(gl.TEXTURE_2D,tex);
  gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MIN_FILTER,gl.LINEAR_MIPMAP_LINEAR);
  gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MAG_FILTER,gl.LINEAR);
  owner.dial={canvas,tex};
 }
 const d=owner.dial,key=[display.style,display.local,display.real,display.worldDay,display.paused,display.scale].join("/");
 if(d.key!==key){
  paintDial(d.canvas,display);
  gl.activeTexture(gl.TEXTURE1);gl.bindTexture(gl.TEXTURE_2D,d.tex);
  const flip=gl.getParameter(gl.UNPACK_FLIP_Y_WEBGL);
  gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL,false);
  gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA,gl.RGBA,gl.UNSIGNED_BYTE,d.canvas);
  gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL,flip);
  gl.generateMipmap(gl.TEXTURE_2D);d.key=key;d.ready=true;
 }
 return d;
}
