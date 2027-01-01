const $=id=>document.getElementById(id), paths={play:'M6 4L20 12L6 20Z',pause:'M6 4h4v16H6zM14 4h4v16h-4z',stop:'M5 5H19V19H5Z',repeat:'M3 11V8Q3 5 6 5H20L17 2M21 13V16Q21 19 18 19H4L7 22',download:'M12 3v12m-5-5 5 5 5-5M4 15v6h16v-6',copy:'M9 9H21V21H9ZM5 15H3V3H15V5',undo:'M9 4 3 10l6 6M3 10h11q7 0 7 9',trash:'M3 6h18M9 6V3h6v3M6 6l1 15h10l1-15M10 10v7m4-7v7',shuffle:'M3 6h3c5 0 7 12 12 12h3l-3-3m3 3-3 3M3 18h3q2 0 4-3m4-6q2-3 4-3h3l-3-3m3 3-3 3',sound:'M3 9h4l5-4v14l-5-4H3ZM16 8q4 4 0 8m3-11q6 7 0 14',mute:'M3 9h4l5-4v14l-5-4H3ZM16 9l6 6m0-6-6 6'}
function icon(k){return '<svg viewBox="0 0 24 24"><path d="'+paths[k]+'"/></svg>'}
document.querySelectorAll('[data-i]').forEach(e=>e.innerHTML=icon(e.dataset.i)+e.innerHTML)
function art(){
let a=$('art'),w=a.width=Math.round(a.clientWidth/2),h=a.height=96,c=a.getContext('2d'),seed=89,r=()=> (seed=seed*16807%2147483647)/2147483647
let g=c.createLinearGradient(0,0,0,80);['#252758','#584e9d','#a673cd','#fc9a98','#ffc489'].forEach((v,i)=>g.addColorStop(i/4,v));c.fillStyle=g;c.fillRect(0,0,w,h)
for(let i=0;i<w/2;i++){let x=r()*w,y=r()*54;c.fillStyle='#ffffff99';c.fillRect(x|0,y|0,1,1);if(i%26==0){c.fillRect(x-1|0,y|0,3,1);c.fillRect(x|0,y-1|0,1,3)}}
let x=w*.774;for(let j=-20;j<=20;j++){let d=Math.round(Math.sqrt(400-j*j));c.fillStyle=j<1?'#fff1ba':'#ffcb95';if(j<3||j%4)c.fillRect(Math.round(x)-d,45+j,d*2,1)}
for(let i=0;i<42;i++){c.fillStyle='#ffbfbd55';c.fillRect(r()*w|0,30+r()*31|0,4+r()*32|0,1)}
for(let [k,col] of ['#9861a4','#684d94','#403674','#272653','#171937'].entries()){
let v=0;c.fillStyle=col
for(let i=0;i<w;i++){v=v*.86+r()*3-1.5;let z=i-x,y=Math.floor(65+8*k- Math.min(1,Math.abs(z)/80)*(18+11*Math.sin(i*.041+k*3)+6*Math.sin(i*.107+k)+4*Math.cos(i*.19))+v)
c.fillRect(i,y,1,h);if(k>2&&r()<.29){let t=4+Math.floor(r()*r()*18);for(let j=0;j<t;j++){let b=Math.floor(j*.2*(.65+(j%4)*.15));c.fillRect(i-b,y-t+j,2*b+1,1)}}}}
}
art();window.onresize=art
const names=['メロディ','コード','ベース','ドラム'],colors=['#c0fb74','#ae98ff','#68d5ff','#ffa784'],notes=['C','D','E','F','G','A','B','C'],drums=['キック','スネア','ハット','オープン','タム','クラップ','リム','ベル'],R=44100
let p={format:'UE-BGM/1',title:'星の旅路',scene:'惑星探索',bpm:104,loop:true,volume:[76,44,62,46],mute:[false,false,false,false],bars:[]},track=0,bar=0,hist=[],ctx,src,start=0,offset=0,timer,dirty=false
function generate(){
let s=$('scene').selectedIndex,rand=n=>Math.floor(Math.random()*n),roots=[0,rand(2)?3:5,rand(2)?2:4,4],prev=rand(4)
p.bars=roots.map((root,b)=>{
let a=names.map(()=>Array(16).fill(0))
for(let i=0;i<16;i++){
if(i%8===0)a[1][i]=(1<<root)|(1<<((root+2)%7))|(1<<((root+4)%7))
if(i%(s===2?2:s===1?8:4)===0)a[2][i]=1<<(i===12?(root+4)%7:root)
if(i%4===0||i%2===0&&rand(4)>=(s===3?3:1)||s===2&&rand(3)===0){
prev=i%4===0?(root+2*rand(3))%7:Math.min(7,Math.max(0,prev+rand(5)-2));a[0][i]=1<<prev}
if(s!==1&&s!==3)a[3][i]=(i%8===0||s===2&&i%4===0?1:i%8===4?2:0)|(i%2===0?4:0)
else if(i%8===2)a[3][i]=4
}return a});bar=0
}
const valid=n=>Number.isInteger(n)&&n>=0&&n<=255
function validPiano(o){
return (o?.keys===undefined||(Array.isArray(o.keys)&&o.keys.length<=1000&&o.keys.every(n=>Array.isArray(n)&&n.length===3&&n.every(Number.isFinite)&&n[0]>=0&&n[0]<64&&n[1]>0&&n[1]<=64&&Number.isInteger(n[2])&&n[2]>=36&&n[2]<=96)&&o.keys.reduce((t,n)=>t+n[1],0)<=512))&&(o?.keyVol===undefined||valid(o.keyVol)&&o.keyVol<=100)
}
function check(o){return validPiano(o)&&o?.format==='UE-BGM/1'&&typeof o.title==='string'&&o.title.length<=50&&Array.from($('scene').options).some(e=>e.value===o.scene)&&valid(o.bpm)&&o.bpm>=55&&o.bpm<=180&&typeof o.loop==='boolean'&&[o.volume,o.mute].every(a=>Array.isArray(a)&&a.length===4)&&o.volume.every(n=>valid(n)&&n<=100)&&o.mute.every(n=>typeof n==='boolean')&&Array.isArray(o.bars)&&o.bars.length>0&&o.bars.length<=16&&o.bars.every(b=>Array.isArray(b)&&b.length===4&&b.every(a=>Array.isArray(a)&&a.length===16&&a.every(valid)))}
try{let q=JSON.parse(localStorage.orbit1);if(!check(q))throw 0;p=q}catch{generate()}
function save(){try{localStorage.orbit1=JSON.stringify(p);$('save').textContent='保存済み'}catch{$('save').textContent='保存不可'}}
function mark(){hist.push(JSON.stringify(p));if(hist.length>40)hist.shift();$('undo').disabled=false}
function toast(t){clearTimeout(timer);$('msg').hidden=false;$('msg').textContent=t;timer=setTimeout(()=>$('msg').hidden=true,2400)}
function button(id,label,fn,cls='',color=''){let e=document.createElement('button');e.textContent=label;e.onclick=fn;e.className=cls;e.style.setProperty('--c',color);$(id).append(e);return e}
function grid(){
let g=$('grid');g.innerHTML='<span></span>'+Array.from({length:16},(_,i)=>'<span>'+(i%4?'·':1+i/4)+'</span>').join('')
for(let j=7;j>=0;j--){
let n=track===3?drums[j]:notes[j]+((track===2?2:track===1?3:4)+(j===7?1:0))
g.insertAdjacentHTML('beforeend','<span>'+n+'</span>')
for(let i=0;i<16;i++){
let e=button('grid','',()=>{mark();let a=p.bars[bar][track];a[i]^=1<<j;e.classList.toggle('on');e.setAttribute('aria-pressed',!!(a[i]&1<<j));save();if(src)refresh();else if(a[i]&1<<j)audition(track,j)},(i%8<4?'odd ':'')+(p.bars[bar][track][i]&1<<j?'on':''),colors[track]);e.dataset.i=i;e.setAttribute('aria-label',n+' '+(i+1));e.setAttribute('aria-pressed',e.classList.contains('on'))
}}
$('bars').innerHTML='';$('bars').style.flexWrap='wrap';$('bars').style.maxWidth='100%'
p.bars.forEach((_,i)=>button('bars',i+1,()=>{bar=i;grid();if(src)play(bar*duration()/p.bars.length)},bar===i?'chosen':''))
$('remove').disabled=p.bars.length===1;$('add').disabled=p.bars.length>=16
}
function draw(){
$('title').value=p.title;$('scene').value=p.scene;$('tempo').value=p.bpm;$('speed').textContent=p.bpm+' BPM';$('loop').classList.toggle('lit',p.loop);$('loop').setAttribute('aria-pressed',p.loop);$('undo').disabled=!hist.length
$('tabs').innerHTML=$('mix').innerHTML=''
names.forEach((n,k)=>{
button('tabs',n,()=>{track=k;draw()},k===track?'active':'',colors[k])
let d=document.createElement('div');d.className='row mix';d.innerHTML='<button class="icon" aria-label="'+n+' 消音切替">'+icon(p.mute[k]?'mute':'sound')+'</button><span>'+n+'</span><input type="range" aria-label="'+n+' 音量" value="'+p.volume[k]+'" style="accent-color:'+colors[k]+'"><small>'+p.volume[k]+'</small>';$('mix').append(d)
d.firstChild.onclick=()=>{mark();p.mute[k]=!p.mute[k];draw();refresh()}
let f=d.querySelector('input');f.oninput=()=>{if(!dirty)mark();dirty=true;d.lastChild.textContent=p.volume[k]=+f.value;save()};f.onchange=()=>{dirty=false;refresh()}
});grid();save();display();syncRecord()
}
function reset(){stop();bar=Math.min(bar,p.bars.length-1);draw()}
$('gen').onclick=()=>{mark();generate();p.keys=(p.keys||[]).filter(n=>n[0]<16);reset();toast('新しい曲を作りました')}
$('scene').onchange=e=>{mark();p.scene=e.target.value;save()}
$('title').oninput=e=>{p.title=e.target.value;save()}
$('tempo').oninput=e=>{if(!dirty)mark();dirty=true;p.bpm=+e.target.value;$('speed').textContent=p.bpm+' BPM';save();display()}
$('tempo').onchange=()=>{dirty=false;refresh()}
$('undo').onclick=()=>{if(hist.length){p=JSON.parse(hist.pop());reset()}}
$('clear').onclick=()=>{mark();p.bars[bar][track].fill(0);draw();refresh()}
$('add').onclick=()=>{mark();shiftKeys(true);p.bars.splice(bar+1,0,p.bars[bar].map(a=>a.slice()));bar++;reset()}
$('remove').onclick=()=>{mark();shiftKeys(false);p.bars.splice(bar,1);reset()}
$('loop').onclick=()=>{p.loop=!p.loop;if(src)refresh();draw();toast(p.loop?'ループ ON':'ループ OFF')}
function render(p,clips=[]){
const R=44100,step=15/p.bpm,N=Math.round(R*step*16*p.bars.length),out=new Float32Array(N),sin=Math.sin
let seed=77
p.bars.forEach((b,m)=>b.forEach((a,k)=>{
if(p.mute[k])return
a.forEach((mask,i)=>{
for(let j=0;j<8;j++)if(mask&(1<<j)){
let at=Math.round((m*16+i)*step*R),freq=261.625565*2**([0,2,4,5,7,9,11,12][j]/12)/(k===2?4:k===1?2:1),len=k===3?[.3,.18,.07,.32,.31,.16,.08,.39][j]:step*[2.8,8,3,1][k],gain=p.volume[k]*[.0032,.0022,.004,.004][k]
for(let l=0;l<len*R;l++){
let t=l/R,u=t/len,x=t*freq*6.28318530718,y
if(k===0)y=(sin(x+.37*sin(2*x))+ .21*sin(3*x))*Math.exp(-3*u)
if(k===1)y=(sin(x)+sin(1.005*x)*.6)*Math.sin(Math.PI*u)
if(k===2)y=(sin(x)+.22*sin(x*2))*(1-u)
if(k===3){let noise=(seed=seed*16807%2147483647)/1073741824-1
y=(j===0?sin(310*t+13*(1-Math.exp(-38*t))):j===1?noise+.42*sin(t*1100):j===4?sin(680*t+9*(1-Math.exp(-25*t))):j===5?noise*(.7+.3*sin(240*t)):j===6?sin(5300*t):j===7?sin(7900*t)+.4*sin(11100*t):noise*.38)*Math.exp(-5*u)}
if(at+l<N||p.loop)out[(at+l)%N]+=gain*y*Math.min(1,t/(k===3?.001:.008),(len-t)*100)
}
}
})}))
for(const [beat,hold,midi] of p.keys||[]){
const at=Math.round(beat*step*4*R),f=440*2**((midi-69)/12),sec=hold*step*4
for(let l=0;l<(sec+.09)*R&&at+l<N;l++){
const t=l/R,x=t*f*2*Math.PI
out[at+l]+=(p.keyVol??75)*.0028*(sin(x)+.24*sin(2*x))*Math.min(1,t/.009)*Math.exp(-1.15*t)*Math.max(0,1-Math.max(0,t-sec)/.09)
}}
for(const clip of clips)if(clip){
const n=Math.min(N,clip.samples.length)
for(let i=0;i<n;i++)out[i]+=clip.samples[i]*clip.volume*.01*Math.min(1,i/180,(n-i)/300)
}
for(let i=0;i<N;i++)out[i]=Math.tanh(out[i])* .94*(p.loop?1:Math.min(1,(N-i)/900))
return out
}
function duration(){return p.bars.length*240/p.bpm}
function setup(){ctx??=new AudioContext();ctx.resume()}
function audio(p){let a=render(p,p===project()?clips:[]),b=ctx.createBuffer(1,a.length,R);b.copyToChannel(a,0);let s=ctx.createBufferSource();s.buffer=b;s.connect(ctx.destination);return s}
function audition(k,j){if(p.mute[k])return;setup();let b=names.map(()=>Array(16).fill(0));b[k][0]=1<<j;audio({...p,keys:[],bars:[b],loop:false}).start()}
function position(){return src?(ctx.currentTime-start+offset)%src.buffer.duration:offset}
function halt(){if(src){src.onended=null;src.stop();src.disconnect();src=null}}
function stop(){halt();offset=0;display()}
function refresh(){if(src)play(position()%duration())}
function play(pos=0){setup();let s=audio(p);halt();offset=pos;src=s;s.loop=p.loop;s.onended=()=>{if(src===s){src=null;offset=0;display()}};start=ctx.currentTime;s.start(0,pos);display()}
$('play').onclick=()=>{if(src){offset=position();halt();display()}else play(offset%duration())}
$('stop').onclick=()=>{stop();bar=0;grid()}
function clock(t){return [Math.floor(t/60),Math.floor(t%60)].map(v=>String(v).padStart(2,'0')).join(':')}
function display(){$('play').innerHTML=icon(src?'pause':'play');$('play').setAttribute('aria-label',src?'一時停止':'再生');tick()}
function tick(){let t=position(),i=Math.floor(t*p.bpm/15),b=Math.floor(i/16);$('time').textContent=clock(t)+' / '+clock(duration());if(src&&bar!==b&&b<p.bars.length){bar=b;grid()}
document.querySelectorAll('.now').forEach(e=>e.classList.remove('now'));if(src)document.querySelectorAll('#grid [data-i="'+i%16+'"]').forEach(e=>e.classList.add('now'))}
setInterval(()=>{if(src)tick()},50)
$('wav').onclick=()=>{
let a=render(p,clips);if(!a.some(Boolean))return toast('音がありません。音量とマスを確認してください')
downloadWave(a,p.title.trim()||'Orbit')
}
function downloadWave(a,name){
let v=new DataView(new ArrayBuffer(44+a.length*2))
for(let [i,s] of [[0,'RIFF'],[8,'WAVEfmt '],[36,'data']])for(let c of s)v.setUint8(i++,c.charCodeAt(0))
for(let [i,n] of [[4,36+a.length*2],[16,16],[24,R],[28,2*R],[40,a.length*2]])v.setUint32(i,n,true)
for(let [i,n] of [[20,1],[22,1],[32,2],[34,16]])v.setUint16(i,n,true)
a.forEach((n,i)=>v.setInt16(44+2*i,Math.round(n*32767),true))
let link=document.createElement('a');link.href=URL.createObjectURL(new Blob([v.buffer],{type:'audio/wav'}));link.download=name+'.wav';link.click();setTimeout(()=>URL.revokeObjectURL(link.href),60000)
}
function modal(read){
$('heading').textContent=read?'曲を読み込む':'チャット用テキスト';$('hint').textContent=read?'コピーしたテキストを貼り付けてください。現在の曲と入れ替わります。':'下のテキストをすべてコピーしてチャットに貼り付けてください。';$('status').textContent='';$('apply').hidden=!read;$('apply').style.display=read?'flex':'none';$('data').readOnly=!read;$('modal').showModal();$('data').focus()
}
function chatText(){
let t=(clips.some(Boolean)?'録音は別添WAVを確認してください。以下は録音を除く楽曲です。\n':'')+'Universal Engine の「'+p.scene+'」にこのBGMを実装してください。loop は繰り返し設定です。次の1行が曲データです。\n'+JSON.stringify(p)+'\nrender(曲データ) は 44100 Hz モノラル Float32Array を返します。\n'+render.toString()
return t
}
$('manual').onclick=()=>{modal(false);$('data').value=chatText();$('data').select()}
$('copy').onclick=async()=>{
let t=chatText()
try{await navigator.clipboard.writeText(t);toast(clips.some(Boolean)?'演奏をコピーしました。録音はWAVで添付してください':'コピーしました。チャットに貼り付けてください')}catch{modal(false);$('data').value=t;$('data').select()}
}
$('load').onclick=()=>{$('data').value='';modal(true)}
$('close').onclick=()=>$('modal').close()
$('apply').onclick=()=>{try{
let t=$('data').value.trim(),o=JSON.parse(t.split('\n').find(l=>l.trim().startsWith('{"format":"UE-BGM/1"'))||t)
if(!check(o))throw 0;if(clips.some(Boolean)&&!confirm("現在の録音を外して曲を読み込みます。必要な音声は先にWAV保存してください。"))return;mark();clips.fill(null);p=Object.fromEntries(['format','title','scene','bpm','loop','volume','mute','bars','keys','keyVol'].map(k=>[k,o[k]]));bar=0;reset();$('modal').close();toast('読み込みました')
}catch{$('status').textContent='曲データを確認できません。コピーした全文を貼り付けてください。'}}
