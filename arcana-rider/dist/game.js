const $=s=>document.querySelector(s),forms=[
['フレイム','#ff614c',0,'炎のドラゴン','M15 1Q28 10 25 17L29 13Q32 28 18 31Q24 24 15 18Q16 24 11 25L12 31Q0 26 5 14L9 19Q8 12 15 1'],
['アクア','#57caff',205,'水のトルネード','M16 1Q4 15 5 21A11 11 0 0 0 27 21Q28 15 16 1M9 19Q11 27 19 27Q9 31 9 19'],
['ゲイル','#59f3ac',150,'風のブレード','M1 12H19Q26 6 17 7Q25-2 26 9Q26 15 20 15H1ZM3 17H26Q31 17 31 10Q35 21 25 21H3ZM7 23H19Q27 27 19 32Q22 26 15 26Z'],
['アース','#ffd45d',48,'大地のタイタン','M1 25L12 6L17 14L21 8L32 25H24L12 12L9 21L13 17L21 25ZM5 27H28V30H5Z']]
let n=0,phase=0,busy=false,muted=false,ctx,custom='',mrActive=false
const row=$('.row'),main=$('main'),go=$('#go span'),burst=$('#burst')
function sound(type){
 if(muted)return
 try{
 ctx??=new (window.AudioContext||window.webkitAudioContext)();ctx.resume()
 for(let j=0;j<[2,10,6][type];j++){
 let o=ctx.createOscillator(),g=ctx.createGain(),t=ctx.currentTime+j*(type===1?.105:.07),f=type===2?650-j*70:280+n*75+j*87
 o.type=type===2?'triangle':'sine';o.frequency.setValueAtTime(f,t);o.frequency.exponentialRampToValueAtTime(type===2?36:f*1.6,t+.32);g.gain.setValueAtTime(.001,t);g.gain.linearRampToValueAtTime(.13,t+.025);g.gain.exponentialRampToValueAtTime(.001,t+.48);o.connect(g).connect(ctx.destination);o.start(t);o.stop(t+.5)
 }
 if(type&&window.speechSynthesis){speechSynthesis.cancel();let v=new SpeechSynthesisUtterance(type===1?(custom||'変身！')+' '+forms[n][0]+'！':forms[n][3]+'！');v.lang='ja-JP';speechSynthesis.speak(v)}
 }catch{}
}
forms.forEach(([name,c,h,spell,path],i)=>{
 let b=document.createElement('button');b.style.setProperty('--a',c)
 b.innerHTML='<svg viewBox="0 0 48 48"><circle cx="24" cy="24" r="22" fill="#110a12" stroke="#eec07d" stroke-width="2"/><circle cx="24" cy="24" r="18" fill="none" stroke="currentColor"/><path transform="translate(11 11) scale(.81)" d="'+path+'"/></svg>'+name
 b.onclick=()=>{if(!busy){select(i);sound(0)}};row.append(b)
})
function select(i){
 n=i;phase=0;main.classList.remove('active');let [name,c,h,spell,path]=forms[i]
 document.body.style.setProperty('--c',c);document.body.style.setProperty('--h',h+'deg')
 $('#symbol').setAttribute('d',path);$('#form').textContent=name+'リング';$('#status').textContent='RING 0'+(i+1)
 go.textContent='へんしん！';[...row.children].forEach((b,k)=>b.setAttribute('aria-pressed',i===k))
}
select(0)
let star=''
for(let i=0;i<24;i++)star+='<path transform="rotate('+i*15+')" d="M0-146L5-134 0-128-5-134Z"/>'
let seal=document.createElement('div');seal.style='position:absolute;left:50%;top:35%;translate:-50% -50%;width:min(92vw,65svh);aspect-ratio:1;pointer-events:none;color:var(--c);filter:drop-shadow(0 0 8px currentColor);opacity:0'
seal.innerHTML='<svg style="width:100%;height:100%" viewBox="-151 -151 302 302">'+star+'<g fill="none" stroke="currentColor" stroke-width="2"><circle r="148"/><circle r="126"/><circle r="115" stroke-dasharray="2 4" stroke-width="12"/><path d="M0-108L94 54H-94ZM0 108L94-54H-94Z"/><circle r="54"/></g></svg>';main.append(seal)
const delay=t=>new Promise(r=>setTimeout(r,t))
async function cast(){
 if(busy)return
 busy=true;let attack=phase===1;phase=attack?2:1
 sound(phase);let reduced=matchMedia('(prefers-reduced-motion: reduce)').matches
 go.textContent=attack?'まほう発動中':'変身中…'
 if(!attack&&!mrActive&&!reduced){
 let a=row.children[n].firstChild,b=$('#symbol'),r=a.getBoundingClientRect(),s=b.getBoundingClientRect()
 let ghost=a.cloneNode(true);ghost.style='position:fixed;width:'+r.width+'px;height:'+r.height+'px;left:'+r.left+'px;top:'+r.top+'px;color:var(--c);pointer-events:none';main.append(ghost)
 ghost.animate([{},{transform:'translate('+(s.x+s.width/2-r.x-r.width/2)+'px,'+(s.y+s.height/2-r.y-r.height/2)+'px) scale(2.5)'}],{duration:480,fill:'forwards'});await delay(480);ghost.remove()
 }
 if(attack&&!reduced)particles()
 burst.textContent=attack?forms[n][3]+'！':'変身！'
 seal.animate([{opacity:0,transform:'scale(.35)'},{opacity:1,offset:.35},{opacity:0,transform:reduced?'none':'rotate('+(attack?-210:210)+'deg) scale('+(attack?3:1.3)+')'}],1600)
 burst.animate([{opacity:0},{opacity:1,offset:.2},{opacity:1,offset:.76},{opacity:0}],1600)
 if(!reduced)$('#art').animate([{transform:'scale(1)'},{transform:'scale(1.12)'},{transform:'scale(1)'}],1600)
 main.classList.add('active');await delay(1600);burst.textContent=''
 if(attack)select(n);else{$('#status').textContent='変身完了';$('#form').textContent=forms[n][0]+'フォーム';go.textContent='ひっさつ魔法！'}
 busy=false
}
$('#driver').onclick=$('#go').onclick=cast
$('#sound').onclick=()=>{muted=!muted;$('#waves').setAttribute('d',muted?'M16 9l6 6m0-6-6 6':'M16 8q4 4 0 8m3-11q7 7 0 14');if(muted)window.speechSynthesis?.cancel();else sound(0)}
function popup(title,html){$('h2').textContent=title;$('#info').innerHTML=html;$('dialog').showModal()}
$('#help').onclick=()=>{
popup('あそびかた','<p>① 好きな指輪をタップ。<br>② ベルトを押して変身！<br>③ もう一度押すと、ひっさつ魔法が出るよ。</p><label>変身のかけ声（音声読み上げ）<input maxlength="24" style="display:block;width:100%;font-size:18px;padding:10px" placeholder="へんしん！"></label><p>MRでは指を伸ばして指輪を装着。腰の宝石にかざして変身し、手を前に出して魔法発動！</p>')
$('input').value=custom;$('input').oninput=e=>custom=e.target.value.trim()
}
function particles(){
 for(let i=0;i<48;i++){
 const el=document.createElement('div'),a=i*2.4,r=15+Math.random()*55
 el.style='position:absolute;left:50%;top:44%;background:linear-gradient(white,var(--c));box-shadow:0 0 14px var(--c);pointer-events:none;width:'+ [9,13,70,24][n]+'px;height:'+ [35,17,4,24][n]+'px;border-radius:'+['80% 0','50%','100% 0','2px'][n]
 main.append(el)
 const path=Array.from({length:24},(_,j)=>{
 const t=j/23,b=a+t*10
 const [x,y]=[[Math.sin(a)*t*r,18-t*r*1.4],[Math.cos(b)*t*45,22-t*70],[Math.cos(b)*r*t,Math.sin(b)*r*t],[Math.cos(a)*r*t,22-160*t*(1-t)*r/55]][n]
 return {transform:'translate('+x+'vw,'+y+'vh) rotate('+(b*57)+'deg) scale('+Math.sin(t*Math.PI)+')'}
 })
 el.animate(path,{duration:1100,delay:i*9,fill:'both'}).onfinish=()=>el.remove()
 }
}
$('#qr').onclick=()=>popup('別のスマホで遊ぶ','<img alt="ARCANAを開くQRコード" src="arcana-qr.png" style="display:block;width:min(100%,300px);margin:15px auto;image-rendering:pixelated">スマホのカメラで読み取り、同じChatGPTアカウントでログインしてください。')
