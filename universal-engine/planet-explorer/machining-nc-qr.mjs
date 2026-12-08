// ISO QR Model 2, byte mode, versions 1–4, error correction L, mask 0.
const check=(ok,m)=>{if(!ok)throw Error(m);};
const specs=[[19,7],[34,10],[55,15],[80,20]];
function mul(x,y){let z=0;for(let i=7;i>=0;i--){z=(z<<1)^((z>>>7)*0x11d);if((y>>>i)&1)z^=x;}return z;}
function ecc(data,n){const gen=new Uint8Array(n);gen[n-1]=1;let root=1;for(let i=0;i<n;i++){for(let j=0;j<n;j++){gen[j]=mul(gen[j],root);if(j+1<n)gen[j]^=gen[j+1];}root=mul(root,2);}const rem=new Uint8Array(n);for(const v of data){const k=v^rem[0];rem.copyWithin(0,1);rem[n-1]=0;for(let j=0;j<n;j++)rem[j]^=mul(gen[j],k);}return [...rem];}
export function qrMatrix(text){
 check(typeof text==="string"&&text.length>0,"QR文字列を入力");
 const bytes=[...new TextEncoder().encode(text)],eci=bytes.some(v=>v>=128),v=specs.findIndex(([n])=>bytes.length*8+12+(eci?12:0)<=n*8)+1;
 check(v>0,"QRはUTF-8 78バイト以下（非ASCIIは77バイト以下）");
 const [cap,ec]=specs[v-1],bits=[],push=(n,k)=>{for(let i=k-1;i>=0;i--)bits.push((n>>>i)&1);};
 if(eci){push(7,4);push(26,8);}push(4,4);push(bytes.length,8);for(const b of bytes)push(b,8);push(0,Math.min(4,cap*8-bits.length));while(bits.length%8)bits.push(0);
 const data=[];for(let i=0;i<bits.length;i+=8)data.push(bits.slice(i,i+8).reduce((a,b)=>a*2+b,0));for(let i=0;data.length<cap;i++)data.push(i%2?0x11:0xec);
 const all=[...data,...ecc(data,ec)],n=17+4*v,A=Array.from({length:n},()=>Array(n).fill(null)),set=(x,y,b)=>{if(x>=0&&x<n&&y>=0&&y<n)A[y][x]=!!b;};
 const finder=(cx,cy)=>{for(let dy=-4;dy<=4;dy++)for(let dx=-4;dx<=4;dx++){const d=Math.max(Math.abs(dx),Math.abs(dy));set(cx+dx,cy+dy,d!==2&&d!==4);}};
 for(let i=0;i<n;i++){set(6,i,i%2===0);set(i,6,i%2===0);}finder(3,3);finder(n-4,3);finder(3,n-4);
 if(v>1){const c=n-7;for(let dy=-2;dy<=2;dy++)for(let dx=-2;dx<=2;dx++)set(c+dx,c+dy,Math.max(Math.abs(dx),Math.abs(dy))!==1);}
 const fmt=0x77c4,bit=i=>(fmt>>>i)&1;
 for(let i=0;i<=5;i++)set(8,i,bit(i));set(8,7,bit(6));set(8,8,bit(7));set(7,8,bit(8));for(let i=9;i<15;i++)set(14-i,8,bit(i));
 for(let i=0;i<8;i++)set(n-1-i,8,bit(i));for(let i=8;i<15;i++)set(8,n-15+i,bit(i));set(8,n-8,true);
 let idx=0,up=true;for(let right=n-1;right>=1;right-=2){if(right===6)right--;for(let k=0;k<n;k++){const y=up?n-1-k:k;for(let j=0;j<2;j++){const x=right-j;if(A[y][x]!==null)continue;const b=idx<all.length*8?((all[idx>>>3]>>>(7-(idx&7)))&1):0;set(x,y,b^((x+y)%2===0));idx++;}}up=!up;}
 return A;
}
// Mill only black runs. Four-module quiet zone stays uncut. Round corner
// residue is expected; use a small cutter relative to the module pitch.
export function qrPaths(o,r){
 const matrix=qrMatrix(o.payload),n=matrix.length,size=o.size,step=o.stepover,x=o.x??0,y=o.y??0;
 check([size,step,x,y,r].every(Number.isFinite)&&size>0&&size<=300&&step>0&&step<=r,"QR寸法・切込み不正");
 const cell=size/(n+8);check(2*r<=cell*.65,"QR工具径は1セル幅の65%以下にしてください");
 const left=x-n*cell/2,top=y+n*cell/2,paths=[],nominalPaths=[];
 for(let row=0;row<n;row++)for(let j=0;j<n;){if(!matrix[row][j]){j++;continue;}const start=j;while(j<n&&matrix[row][j])j++;const a=left+start*cell,b=left+j*cell,t=top-row*cell,bottom=t-cell;
  nominalPaths.push([[a,t],[b,t],[b,bottom],[a,bottom],[a,t]]);
  const count=Math.max(1,Math.ceil((cell-2*r)/step));
  for(let i=0;i<=count;i++){const yy=t-r-(cell-2*r)*i/count;paths.push(i%2?[[b-r,yy],[a+r,yy]]:[[a+r,yy],[b-r,yy]]);check(paths.length<=4000,"QR経路上限：径方向切込みを調整してください");}
 }
 check(Math.abs(x)+size/2<=300&&Math.abs(y)+size/2<=300,"QR配置範囲外");return {paths,nominalPaths,matrix,cell};
}
