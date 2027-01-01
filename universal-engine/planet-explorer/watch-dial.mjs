// Shared 512 px instrument face. The source clock owns time zones and pauses.
export function paintDial(canvas,d){
 const c=canvas.getContext("2d");if(!c)return;
 c.save();c.setTransform(canvas.width/512,0,0,canvas.height/512,256,256);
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
 for(let i=0;i<240;i++)mark(i*tau/240,0,229,1,"#94e7ef08");
 ring(248,10,"#657785");ring(239,3,"#10181f");ring(214,1,"#73828b");
 for(let i=0;i<60;i++)mark(i*tau/60,i%5?222:211,234,i%5?2:7,i%5?"#869ba7":ice);
 if(d.style==="mechanical"){
  for(let i=1;i<=12;i++){
   const a=i*tau/12;
   label(String(i),-184*Math.cos(a),31,white,600,184*Math.sin(a));
  }
  label("U E", -111,25,white);label("LOCAL",-78,14,ice);
  // Recessed secondary dial for real-world time.
  c.save();c.translate(0,91);ring(58,4,"#708596");ring(53,2,"#07141f");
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
   mark(a,-20,len,width+5,"#081117");mark(a,-18,len,width,"#9aafba");mark(a,30,len-8,width*.58,col);
  }
  mark(data.second*Math.PI/180,-40,207,4,gold);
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
 const d=owner.dial,key=[display.style,display.local,display.real,display.worldDay,display.scale].join("/");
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
