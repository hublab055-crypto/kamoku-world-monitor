const project=()=>p, clips=[null,null], fingers=new Map(), keyButtons=[], pitch=[0,2,4,5,7,9,11,12]
let octave=4,mode='',pending=[],begin=0,deadline,monitor,stream,recorder,solo,recordTime,kind=0
function shiftKeys(add){
let b=4*bar
p.keys=(p.keys||[]).flatMap(([t,d,m])=>t<b?[[t,d,m]]:t>=b+4?[[t+(add?4:-4),d,m]]:add?[[t,d,m],[t+4,d,m]]:[])
if(!validPiano(p))p.keys=JSON.parse(hist.at(-1)).keys||[]
}
function syncRecord(){
$('pCount').textContent=(p.keys||[]).length+' 音 · '+duration().toFixed(1)+'秒'
$('keyVol').value=p.keyVol??75
showClips()
}
function lock(m){
mode=m
for(const el of document.querySelectorAll('header,footer,.hero,.layout,.recHead,#clips,#fileBtn,#kind,#back,#keyVol,#keyClear'))el.inert=!!mode
$('keyRec').classList.toggle('running',!!m)
$('keyRec').textContent=m?'■ 記録終了':'● 演奏を記録'
$('mic').classList.toggle('running',m==='mic')
$('mic').textContent=m==='mic'?'■ 録音停止':'● 録音開始'
$('mic').disabled=!!m&&m!=='mic'
if(!m){$('state').textContent='';clearTimeout(deadline);clearInterval(monitor)}
}
function endSolo(){if(solo){solo.onended=null;solo.stop();solo=null;showClips()}}
function panel(m){endSolo();$('pPanel').hidden=m;$('mPanel').hidden=!m;$('pTab').classList.toggle('chosen',!m);$('mTab').classList.toggle('chosen',m)}
$('pTab').onclick=()=>panel(false)
$('mTab').onclick=()=>panel(true)
function changeOct(v){octave=Math.max(2,Math.min(6,octave+v));$('oct').textContent='C'+octave;keyButtons.forEach((e,i)=>e.setAttribute('aria-label',['C','C#','D','D#','E','F','F#','G','G#','A','A#','B','C'][i]+(octave+(i===12))))}
$('octDown').onclick=()=>changeOct(-1)
$('octUp').onclick=()=>changeOct(1)
$('keyVol').onchange=()=>{mark();p.keyVol=+$('keyVol').value;save();refresh();$('undo').disabled=false}
$('keyClear').onclick=()=>{mark();p.keys=[];draw();refresh()}
function startTake(){
play(0);src.loop=false;begin=start;lock('keys')
monitor=setInterval(()=>{$('state').textContent='● '+Math.max(0,duration()-ctx.currentTime+begin).toFixed(1)+' 秒'},80)
deadline=setTimeout(endTake,duration()*1000)
}
function down(id,i){
if(fingers.has(id)||!['','armed','keys'].includes(mode))return
setup()
if(mode==='armed')startTake()
let midi=(octave+1)*12+i,t=ctx.currentTime,g=ctx.createGain()
g.connect(ctx.destination)
let os=[1,2].map(h=>{let o=ctx.createOscillator(),a=ctx.createGain();a.gain.value=h===1?1:.24;o.frequency.value=h*440*2**((midi-69)/12);o.connect(a);a.connect(g);o.start();return o})
let amp=+$('keyVol').value*.0028
g.gain.setValueAtTime(0,t);g.gain.linearRampToValueAtTime(amp,t+.009);g.gain.setTargetAtTime(0,t+.009,1/1.15)
keyButtons[i].classList.add('down');fingers.set(id,{t,midi,g,os,i,amp,record:mode==='keys'})
}
function up(id){
let f=fingers.get(id);if(!f)return
let t=ctx.currentTime,d=t-f.t
f.g.gain.cancelScheduledValues(t);f.g.gain.setValueAtTime(f.amp*Math.exp(-1.15*d),t);f.g.gain.linearRampToValueAtTime(0,t+.09)
f.os.forEach(o=>o.stop(t+.1));fingers.delete(id)
if(![...fingers.values()].some(x=>x.i===f.i))keyButtons[f.i].classList.remove('down')
if(f.record){let b=(f.t-begin)*p.bpm/60;if(b>=0&&b<p.bars.length*4)pending.push([b,Math.min(Math.max(.04,d)*p.bpm/60,p.bars.length*4-b),f.midi])}
}
function release(){for(let id of [...fingers.keys()])up(id)}
function endTake(){
release();stop();lock('')
if(pending.length){mark();p.keys??=[];let count=0
for(let n of pending){p.keys.push(n);if(!validPiano(p)){p.keys.pop();break}count++}
draw();toast(count===pending.length?count+' 音を記録しました':'記録上限に達しました。追加 '+count+' 音')}
pending=[]
}
$('keyRec').onclick=()=>{if(mode)return endTake();setup();release();stop();lock('armed');$('state').textContent='最初の音を待っています'}
for(let i=0;i<=12;i++){
let j=pitch.indexOf(i),e=button('piano',j<0?'':['ド','レ','ミ','ファ','ソ','ラ','シ','ド'][j],()=>{},j<0?'black':'')
e.style.left=(j<0?pitch.findIndex(x=>x>i)*12.5-3.7:j*12.5)+'%'
keyButtons.push(e)
e.onpointerdown=v=>{v.preventDefault();e.setPointerCapture(v.pointerId);down(v.pointerId,i)}
e.onpointerup=e.onpointercancel=e.onlostpointercapture=v=>up(v.pointerId)
e.oncontextmenu=v=>v.preventDefault()
}
changeOct(0)
const letters='awsedftgyhujk'
window.addEventListener('keydown',e=>{let i=letters.indexOf(e.key.toLowerCase());if(i>=0&&!e.repeat&&!e.metaKey&&!e.ctrlKey&&!e.altKey&&!$('pPanel').hidden&&!$('modal').open&&!e.target.matches('input,textarea,select'))down(e.code,i)})
window.addEventListener('keyup',e=>up(e.code))
window.addEventListener('blur',release)
const labels=['声','環境音']
function showClips(){
$('liveMix').textContent=labels.filter((_,k)=>clips[k]).join('＋')

$('clips').innerHTML=''
clips.forEach((c,k)=>{
if(!c)return
let e=document.createElement('div');e.id='clip'+k;e.className='row clip';$('clips').append(e)
e.innerHTML='<strong>'+labels[k]+'</strong><small>'+(c.samples.length/R).toFixed(1)+' 秒</small><label class="row">音量<input type="range" max="200" value="'+c.volume+'"></label>'
let input=e.querySelector('input');input.oninput=()=>{c.volume=+input.value;if(solo?.clip===c)solo.g.gain.value=c.volume/100};input.onchange=refresh
button(e.id,solo?.clip===c?'停止':'単独再生',()=>{
let same=solo?.clip===c;endSolo();if(same)return
stop();setup();let b=ctx.createBuffer(1,c.samples.length,R);b.copyToChannel(c.samples,0)
let s=ctx.createBufferSource(),g=ctx.createGain();s.buffer=b;s.clip=c;s.g=g;g.gain.value=c.volume/100;s.connect(g);g.connect(ctx.destination);solo=s;s.onended=()=>{if(solo===s){solo=null;showClips()}};s.start();showClips()
})
button(e.id,'単体WAV',()=>downloadWave(c.samples,(p.title||'Orbit')+'-'+labels[k]))
button(e.id,'削除',()=>{if(confirm(labels[k]+'を削除しますか？')){endSolo();clips[k]=null;refresh();showClips();$('notice').textContent=''}})
if(c.samples.length>Math.round(duration()*R))e.insertAdjacentHTML('beforeend','<small>曲に重ねるのは先頭から '+duration().toFixed(1)+' 秒まで。単体WAVには全体を保存します。</small>')
})
}
function prepare(){
kind=$('kind').selectedIndex
if(clips[kind]&&!confirm(labels[kind]+'の録音を新しい音声に置き換えますか？'))return false
endSolo();stop();setup();$('notice').textContent='';$('progress').value=0;return true
}
async function importAudio(blob){
lock('decode');$('state').textContent='音声を処理中'
try{
if(!blob.size||blob.size>50000000)throw Error()
let b=await ctx.decodeAudioData(await blob.arrayBuffer())
let n=Math.min(60*R,Math.round(b.duration*R)),offline=new OfflineAudioContext(1,n,R),s=offline.createBufferSource()
s.buffer=b;s.connect(offline.destination);s.start()
let samples=(await offline.startRendering()).getChannelData(0)
if(!samples.some(x=>Math.abs(x)>.00001)){$('notice').textContent='音を検出できませんでした。マイクを確認してください。';return}
clips[kind]={samples,volume:100};showClips()
$('notice').textContent=labels[kind]+'を曲の先頭に重ねました。'+(b.duration>60?'先頭60秒のみ取り込みました。':'')+'上の再生ボタンで確認できます。'
}catch{$('notice').textContent='音声を読み込めませんでした。少し長めに録音するか、50MB以下のWAV等を選んでください。'}
finally{lock('');$('progress').value=0}
}
$('fileBtn').onclick=()=>$('file').click()
$('file').onchange=()=>{let f=$('file').files[0];$('file').value='';if(f&&prepare())importAudio(f)}
function closeMic(){stream?.getTracks().forEach(t=>t.stop());stream=null;clearInterval(monitor);clearTimeout(deadline);stop()}
function finishMic(){
if(mode!=='mic')return
lock('decode');if(recorder.state!=='inactive')recorder.stop();closeMic()
}
$('mic').onclick=async()=>{
if(mode==='mic')return finishMic()
if(!navigator.mediaDevices?.getUserMedia||!window.MediaRecorder){$('notice').textContent='この環境では直接録音できません。端末の録音アプリで録り「音声を選ぶ」から追加してください。';return}
if(!prepare())return
lock('ask');$('state').textContent='マイク許可待ち'
try{
stream=await navigator.mediaDevices.getUserMedia({audio:kind===1?{echoCancellation:false,noiseSuppression:false,autoGainControl:false}:true})
if(document.hidden||(window.frameElement&&!window.frameElement.closest('dialog[open]')))throw Error()
let chunks=[],bad=false,r=recorder=new MediaRecorder(stream)
r.ondataavailable=e=>{if(e.data.size)chunks.push(e.data)}
r.onerror=()=>{bad=true;closeMic()}
r.onstop=()=>{closeMic();if(bad){lock('');$('notice').textContent='録音が中断されました。もう一度お試しください。'}else importAudio(new Blob(chunks,{type:r.mimeType}))}
if($('back').checked){play(0);src.loop=false}
r.start();lock('mic');recordTime=performance.now()
function update(){let t=(performance.now()-recordTime)/1000;$('state').textContent='● 録音中 '+t.toFixed(1)+' 秒';$('progress').value=t}
update();monitor=setInterval(update,100);deadline=setTimeout(finishMic,60000)
}catch(err){closeMic();lock('');$('notice').textContent=err.name==='NotAllowedError'?'マイクを許可するか「音声を選ぶ」で録音済みファイルを追加してください。':'マイクを開始できません。端末の録音アプリで録った音声も追加できます。'}
}
document.addEventListener('visibilitychange',()=>{if(document.hidden){if(mode==='mic')finishMic();if(mode==='keys'||mode==='armed')endTake();release()}})
window.addEventListener('pagehide',()=>{if(stream)closeMic()})
$('play').addEventListener('click',endSolo,true)
$('tempo').addEventListener('change',syncRecord)
draw()

// Called by the same-origin cabin dialog before hiding it.
window.suspendStudio=()=>{
 if(mode==='keys'||mode==='armed')endTake()
 if(mode==='mic')finishMic()
 endSolo();release();stop()
}
if(window.parent!==window)window.addEventListener('keydown',e=>{
 if(e.key==='Escape'&&!$('modal').open){
  const d=window.frameElement?.closest('dialog')
  if(d?.open){e.preventDefault();d.dispatchEvent(new Event('cancel',{cancelable:true}))}
 }
})
