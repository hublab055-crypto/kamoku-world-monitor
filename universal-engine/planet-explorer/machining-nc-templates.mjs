// Parametric XY templates in mm; nominal outlines, not compensated cutter paths.
const check=(v,msg)=>{if(!v)throw Error(msg);},tau=2*Math.PI,rad=Math.PI/180;
const polar=(r,a)=>[r*Math.cos(a),r*Math.sin(a)];
const close=p=>[...p,[...p[0]]];
const circle=(r,x=0,y=0,n=72)=>Array.from({length:n+1},(_,i)=>[x+r*Math.cos(tau*i/n),y+r*Math.sin(tau*i/n)]);
const rect=(x,y,w,h)=>close([[x,y],[x+w,y],[x+w,y+h],[x,y+h]]);
export const TEMPLATE_NAMES={gear:"インボリュート外歯",ring:"インボリュート内歯",rack:"ラック",logo:"Universal Engine（加工用ロゴ案）",hour:"時計短針",minute:"時計長針",second:"時計秒針",dial:"文字盤 1–12",roman:"文字盤 I–XII",number:"単体数字",escape:"脱進車（概念形状）",anchor:"アンクル（概念形状）",thresher:"脱穀機シルエット"};
export function involuteGear({module:m=1,teeth:z=20,pressure:pa=20,bore=0,internal=false,tolerance=.005}={}){
 check(Number.isFinite(m)&&m>=.1&&m<=10&&Number.isInteger(z)&&z>=8&&z<=80&&pa>=14.5&&pa<=30,"モジュール0.1～10、歯数8～80、圧力角14.5～30°");
 check(Number.isFinite(tolerance)&&tolerance>=.001&&tolerance<=.02,"歯形近似許容差0.001～0.02 mm");
 const rp=m*z/2,rb=rp*Math.cos(pa*rad),rt=rp+(internal?-1:1)*m,rr=rp+(internal?1.25:-1.25)*m,lo=Math.max(rb,Math.min(rt,rr)),hi=Math.max(rt,rr);
 check(hi>lo&&rp>0&&rr>0&&rt>0&&hi<=280,"歯車寸法範囲外");
 const inv=r=>{const t=Math.sqrt(Math.max(0,(r/rb)**2-1));return t-Math.atan(t);};
 const half=r=>Math.PI/(2*z)+(internal?1:-1)*(inv(r)-inv(rp));
 const pitch=tau/z,tipHalf=half(rt),rootHalf=half(rr);check(tipHalf>0&&rootHalf>0&&tipHalf<pitch/2&&rootHalf<pitch/2,"歯形が重なります");
 // Involute parameter t: |d²p/dt²|=rb*sqrt(1+t²). Linear
 // interpolation error is bounded by max|p''|*dt²/8. Root transitions
 // below the base circle are still radial approximations, not generated fillets.
 const tOf=r=>Math.sqrt(Math.max(0,(r/rb)**2-1)),a=tOf(lo),b=tOf(hi);
 const n=Math.max(8,Math.ceil((b-a)*Math.sqrt(rb*Math.sqrt(1+b*b)/(8*tolerance))));
 const flank=Array.from({length:n+1},(_,i)=>rb*Math.sqrt(1+(a+(b-a)*i/n)**2));
 flank[0]=lo;flank[n]=hi;
 const radii=(internal?[rr,...flank.slice().reverse(),rt]:[rr,...flank,rt]).filter((r,i,all)=>i===0||Math.abs(r-all[i-1])>1e-9);
 const arcCount=(r,sweep)=>Math.max(4,Math.ceil(Math.abs(sweep)/(2*Math.acos(Math.max(-1,1-tolerance/r)))));
 const nt=arcCount(rt,2*tipHalf),nr=arcCount(rr,pitch-2*rootHalf);
 const points=[];
 for(let i=0;i<z;i++){const c=i*pitch;
  for(const r of radii)points.push(polar(r,c-half(r)));
  for(let j=1;j<=nt;j++)points.push(polar(rt,c-tipHalf+2*tipHalf*j/nt));
  for(const r of radii.slice(0,-1).reverse())points.push(polar(r,c+half(r)));
  for(let j=1;j<nr;j++)points.push(polar(rr,c+rootHalf+(pitch-2*rootHalf)*j/nr));
 }
 const preciseCircle=r=>{const a=circle(r,0,0,Math.max(72,arcCount(r,tau)));a[a.length-1]=[...a[0]];return a;};
 const out=[close(points)];if(internal)out.push(preciseCircle(rr+2*m));else if(bore>0){check(bore/2<rr,"穴径が歯底径以上");out.push(preciseCircle(bore/2));}
 check(out.reduce((s,line)=>s+line.length,0)<=3000,"歯形分割が3000点を超えます。許容差を緩めるか歯数を減らしてください");return out;
}
const digits={
 "0":[[[.15,0],[.85,0],[.85,1],[.15,1],[.15,0]]],"1":[[[.25,.75],[.5,1],[.5,0]],[[.2,0],[.8,0]]],"2":[[[.1,.8],[.25,1],[.75,1],[.9,.75],[.1,0],[.9,0]]],"3":[[[.1,1],[.85,1],[.5,.5],[.85,.5],[.95,.25],[.75,0],[.1,0]]],"4":[[[.7,0],[.7,1],[.1,.35],[.95,.35]]],"5":[[[.9,1],[.15,1],[.15,.55],[.75,.55],[.9,.35],[.9,.15],[.7,0],[.1,0]]],"6":[[[.85,1],[.4,1],[.1,.55],[.1,.15],[.3,0],[.75,0],[.9,.2],[.75,.5],[.1,.5]]],"7":[[[.1,1],[.9,1],[.35,0]]],"8":[[[.25,.5],[.1,.75],[.25,1],[.75,1],[.9,.75],[.75,.5],[.25,.5],[.1,.25],[.25,0],[.75,0],[.9,.25],[.75,.5]]],"9":[[[.9,.5],[.25,.5],[.1,.75],[.25,1],[.75,1],[.9,.85],[.9,.4],[.6,0],[.15,0]]],
 I:[[[.5,0],[.5,1]]],V:[[[.05,1],[.5,0],[.95,1]]],X:[[[.05,0],[.95,1]],[[.05,1],[.95,0]]],
 U:[[[.1,1],[.1,.2],[.3,0],[.7,0],[.9,.2],[.9,1]]],E:[[[.9,1],[.1,1],[.1,0],[.9,0]],[[.1,.5],[.75,.5]]]
};
function textLines(str,x,y,h){const w=h*.55,g=w*.25,total=str.length*w+(str.length-1)*g;return [...str].flatMap((c,i)=>(digits[c]??[]).map(line=>line.map(([u,v])=>[x-total/2+i*(w+g)+u*w,y+(v-.5)*h])));}
export function makeTemplate(o){
 const kind=o.kind,size=o.size??30,teeth=o.teeth??20,m=o.module??1,pressure=o.pressure??20,bore=o.bore??3,x=o.x??0,y=o.y??0,angle=o.angle??0;
 check(Object.hasOwn(TEMPLATE_NAMES,kind)&&[size,m,teeth,pressure,bore,x,y,angle].every(Number.isFinite)&&size>0&&size<=300&&bore>=0,"テンプレート寸法不正");
 let lines;const r=size/2;
 if(kind==="gear"||kind==="ring")lines=involuteGear({module:m,teeth,pressure,bore,internal:kind==="ring",tolerance:o.tolerance??.005});
 else if(kind==="rack"){check(m>=.1&&m<=10&&Number.isInteger(teeth)&&teeth>=2&&teeth<=80&&pressure>=14.5&&pressure<=30,"ラック寸法不正");const pitch=Math.PI*m,half=pitch/4,dx=m*Math.tan(pressure*rad),w=pitch*teeth;check(half>dx&&half+1.25*dx<pitch/2,"ラック歯形不正");const top=[];for(let i=0;i<teeth;i++){const c=-w/2+(i+.5)*pitch;top.push([c-half-1.25*dx,-1.25*m],[c-half+dx,m],[c+half-dx,m],[c+half+1.25*dx,-1.25*m]);}lines=[close([[-w/2,-1.25*m],...top,[w/2,-1.25*m],[w/2,-3*m],[-w/2,-3*m]])];}
 else if(kind==="logo"){lines=[circle(r),circle(r*.78),...textLines("UE",0,0,size*.39),[[-r*.72,-r*.4],[r*.72,r*.4]]];}
 else if(["hour","minute","second"].includes(kind)){const L=size,w=kind==="hour"?L*.15:kind==="minute"?L*.085:L*.045,h=Math.max(w,bore/2+L*.025);check(bore<2*h&&h<L*.45,"時計針寸法不正");lines=[close([[-h,-h],[-h,h],[-w*.5,L*.75],[0,L],[w*.5,L*.75],[h,h],[h,-h]])];if(bore>0)lines.push(circle(bore/2));}
 else if(kind==="dial"||kind==="roman"){const labels=kind==="dial"?Array.from({length:12},(_,i)=>String(i+1)):["I","II","III","IV","V","VI","VII","VIII","IX","X","XI","XII"];const h=size*.095;lines=[circle(r),...labels.flatMap((label,i)=>{const a=(i+1)*tau/12;return textLines(label,r*.77*Math.sin(a),r*.77*Math.cos(a),h);}),...Array.from({length:60},(_,i)=>{const a=i*tau/60;return [polar(r*(i%5===0?.91:.96),a),polar(r*.99,a)];})];}
 else if(kind==="number"){const t=String(o.label??"12");check(/^\d{1,3}$/.test(t),"数字は1～3桁");lines=textLines(t,0,0,size);}
 else if(kind==="escape"){check(Number.isInteger(teeth)&&teeth>=8&&teeth<=40&&bore<size*.55,"脱進車寸法不正");const ps=[];for(let i=0;i<teeth;i++){const a=i*tau/teeth,p=tau/teeth;ps.push(polar(r*.72,a),polar(r,a+p*.62),polar(r*.91,a+p*.75),polar(r*.72,a+p*.93));}lines=[close(ps)];if(bore>0)lines.push(circle(bore/2));}
 else if(kind==="anchor"){lines=[close([[-r,-r*.2],[-r*.85,-r*.48],[-r*.22,-r*.06],[0,r*.5],[r*.22,-r*.06],[r*.85,-r*.48],[r,-r*.2],[r*.25,r*.22],[0,r*.8],[-r*.25,r*.22]])];if(bore>0){check(bore<size*.2,"アンクル穴径過大");lines.push(circle(bore/2,0,r*.45));}}
 else {lines=[rect(-r*.8,-r*.3,r*1.6,r*.65),close([[-r*.6,r*.35],[-r*.9,r*.8],[r*.1,r*.8],[r*.3,r*.35]]),circle(r*.18,-r*.5,-r*.5),circle(r*.18,r*.5,-r*.5),circle(r*.23,0,0),[[-r*.8,-r*.3],[-r*.8,-r*.7]],[[r*.8,-r*.3],[r*.8,-r*.7]]];}
 const c=Math.cos(angle*rad),s=Math.sin(angle*rad);return lines.map(line=>line.map(([u,v])=>{const p=[x+u*c-v*s,y+u*s+v*c];check(p.every(n=>Math.abs(n)<=300),"配置が作図範囲外");return p;}));
}
