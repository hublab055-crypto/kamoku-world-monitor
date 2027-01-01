// UE-BGM/1 export. The renderer wraps note tails into the next bar.
export const song = {"format":"UE-BGM/1","title":"星の旅路","scene":"交戦","bpm":104,"loop":true,"volume":[20,44,100,46],"mute":[false,false,false,false],"bars":[[[0,64,40,0,0,0,8,32,0,8,0,64,16,0,0,8],[82,0,0,64,34,16,0,8,82,0,0,32,12,0,3,0],[16,0,16,0,18,0,16,136,16,0,16,0,2,0,16,0],[0,0,0,8,35,24,132,8,64,1,18,100,128,0,0,0]]]};

function render(p){
 const R=44100,step=15/p.bpm,N=Math.round(R*step*16*p.bars.length),out=new Float32Array(N),sin=Math.sin
 let seed=77
 p.bars.forEach((b,m)=>b.forEach((a,k)=>{
  if(p.mute[k])return
  a.forEach((mask,i)=>{
   for(let j=0;j<8;j++)if(mask&(1<<j)){
    let at=Math.round((m*16+i)*step*R),freq=261.625565*2**([0,2,4,5,7,9,11,12][j]/12)/(k===2?4:k===1?2:1),
        len=k===3?[.3,.18,.07,.32,.31,.16,.08,.39][j]:step*[2.8,8,3,1][k],gain=p.volume[k]*[.0032,.0022,.004,.004][k]
    for(let l=0;l<len*R;l++){
     let t=l/R,u=t/len,x=t*freq*6.28318530718,y
     if(k===0)y=(sin(x+.37*sin(2*x))+ .21*sin(3*x))*Math.exp(-3*u)
     if(k===1)y=(sin(x)+sin(1.005*x)*.6)*Math.sin(Math.PI*u)
     if(k===2)y=(sin(x)+.22*sin(x*2))*(1-u)
     if(k===3){
      let noise=(seed=seed*16807%2147483647)/1073741824-1
      y=(j===0?sin(310*t+13*(1-Math.exp(-38*t))):j===1?noise+.42*sin(t*1100):j===4?sin(680*t+9*(1-Math.exp(-25*t))):j===5?noise*(.7+.3*sin(240*t)):j===6?sin(5300*t):j===7?sin(7900*t)+.4*sin(11100*t):noise*.38)*Math.exp(-5*u)
     }
     if(at+l<N||p.loop)out[(at+l)%N]+=gain*y*Math.min(1,t/(k===3?.001:.008),(len-t)*100)
    }
   }
  })
 }))
 for(let i=0;i<N;i++)out[i]=Math.tanh(out[i])* .94*(p.loop?1:Math.min(1,(N-i)/900))
 return out
}

export function combatBuffer(ctx){
 const pcm=render(song);
 const buffer=ctx.createBuffer(1,pcm.length,44100);
 buffer.getChannelData(0).set(pcm);
 return buffer;
}
