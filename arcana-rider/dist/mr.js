import * as T from './three.module.min.js'
import {gesture} from './gesture.js'
let side='right',finger='index-finger',drop=48,reach=20
$('#xr').onclick=()=>{
 if(busy)return
 popup('MRで変身',`<p>周りを空けて、その場で遊んでね。Questでハンドトラッキングをオンにして、コントローラーを置こう。</p>
 <label>指輪をつける手　<select id="side"><option value="right">右手</option><option value="left">左手</option></select>
 <select id="finger"><option value="index-finger">人差し指</option><option value="middle-finger">中指</option><option value="ring-finger">薬指</option></select></label>
 <label>目からベルトまでの高さ　<output id="height"></output><input id="drop" type="range" min="30" max="75"></label>
 <label>ベルトの前後位置　<output id="depth"></output><input id="reach" type="range" min="12" max="36"></label>
 ① 胸の前で指を伸ばして指輪をつける<br>② 腰の宝石にかざして変身<br>③ 手を離し、前に出して魔法を放つ
 <button id="start">MRをはじめる</button>`)
 $('#side').value=side;$('#finger').value=finger;$('#drop').value=drop;$('#reach').value=reach
 function update(){side=$('#side').value;finger=$('#finger').value;drop=+$('#drop').value;reach=+$('#reach').value;$('#height').value=drop+' cm';$('#depth').value=reach+' cm'}
 for(const el of document.querySelectorAll('dialog input,dialog select'))el.oninput=update
 update();$('#start').onclick=()=>{$('dialog').close();launch()}
}
const V=(...a)=>new T.Vector3(...a)
async function launch(){
 let session,r,scene
 try{
 session=await navigator.xr.requestSession('immersive-ar',{requiredFeatures:['hand-tracking']})
 mrActive=true;select(n);sound(0)
 session.addEventListener('end',()=>{
 mrActive=false;r?.setAnimationLoop(null)
 scene?.traverse(o=>{o.geometry?.dispose();o.material?.map?.dispose();o.material?.dispose()})
 r?.dispose()
 },{once:true})
 r=new T.WebGLRenderer({alpha:true,antialias:true});r.xr.enabled=true;r.xr.setReferenceSpaceType('local')
 await r.xr.setSession(session)
 scene=new T.Scene()
 const camera=new T.PerspectiveCamera(65,1,.025,30),space=r.xr.getReferenceSpace()
 const sun=new T.DirectionalLight(0xffebcd,3);sun.position.set(2,4,3);scene.add(sun,new T.HemisphereLight(0xfff8ea,0x9477ac,1.7))
 const gold=new T.MeshStandardMaterial({color:0xffbd58,metalness:.46,roughness:.27}),dark=new T.MeshStandardMaterial({color:0x27182a}),light=new T.MeshBasicMaterial({color:forms[n][1]}),ruby=new T.MeshStandardMaterial({color:forms[n][1],emissive:forms[n][1],emissiveIntensity:.4,flatShading:true})
 function add(p,g,m,x=0,y=0,z=0){const o=new T.Mesh(g,m);o.position.set(x,y,z);p.add(o);return o}
 const hoop=(p,a,b,m,z=0)=>add(p,new T.TorusGeometry(a,b,10,56),m,0,0,z)
 const belt=new T.Group(),ring=new T.Group(),seal=new T.Group()
 scene.add(belt,ring,seal)
 for(const sign of [-1,1]){
 const strap=new T.Group();belt.add(strap);strap.position.set(sign*.112,0,-.035);strap.rotation.y=sign*.52
 add(strap,new T.BoxGeometry(.16,.069,.021),dark)
 for(let j of [-1,1])add(strap,new T.BoxGeometry(.162,.006,.023),gold,0,j*.031,0)
 for(let j=0;j<4;j++)add(strap,new T.BoxGeometry(.009,.042,.007),j%2?gold:light,sign*j*.018,0,.013).rotation.z=sign*.35
 }
 add(belt,new T.CylinderGeometry(.077,.077,.03,12),dark).rotation.x=Math.PI/2
 hoop(belt,.073,.006,gold,.016);hoop(belt,.054,.004,light,.02)
 const gem=add(belt,new T.IcosahedronGeometry(.046,0),ruby,0,0,.024)
 for(let j=0;j<12;j++){let a=j*Math.PI/6;add(belt,new T.OctahedronGeometry(.007),gold,.063*Math.cos(a),.063*Math.sin(a),.022)}
 hoop(ring,.011,.0024,gold);add(ring,new T.OctahedronGeometry(.012),ruby,0,.015,0)
 hoop(ring,.0105,.0017,gold).position.y=.014;ring.children[2].rotation.x=Math.PI/2
 hoop(seal,.45,.005,light);hoop(seal,.39,.003,gold)
 for(let i=0;i<2;i++)add(seal,new T.RingGeometry(.366,.38,3),light).rotation.z=i*Math.PI
 for(let i=0;i<24;i++){let a=i*Math.PI/12;add(seal,new T.OctahedronGeometry(.016),light,.42*Math.sin(a),.42*Math.cos(a),0)}
 const canvas=document.createElement('canvas');canvas.width=1024;canvas.height=144
 const c=canvas.getContext('2d'),map=new T.CanvasTexture(canvas);map.colorSpace=T.SRGBColorSpace
 const label=add(scene,new T.PlaneGeometry(.48,.0675),new T.MeshBasicMaterial({map,transparent:true,depthTest:false}));label.renderOrder=5
 let last='',yaw=null,fx=-9999,shot=false
 const tick=gesture(),forward=V(),head=V(),q=new T.Quaternion(),up=V(0,1,0)
 function caption(msg,progress){
 const key=msg+Math.floor(progress*30);if(key===last)return;last=key
 c.clearRect(0,0,1024,144);c.fillStyle='#170e20dc';c.fillRect(0,0,1024,144);c.font='bold 49px sans-serif';c.textAlign='center';c.fillStyle='#fff';c.fillText(msg,512,86,990);c.fillStyle=forms[n][1];c.fillRect(0,129,1024*progress,12);map.needsUpdate=true
 }
 r.setAnimationLoop((time,frame)=>{
 if(!frame)return
 const pose=frame.getViewerPose(space);if(!pose)return
 head.copy(pose.transform.position);q.copy(pose.transform.orientation)
 const gaze=V(0,0,-1).applyQuaternion(q)
 if(yaw===null||Math.abs(gaze.y)<.65){
 const angle=Math.atan2(-gaze.x,-gaze.z)
 yaw=yaw===null?angle:yaw+.1*Math.atan2(Math.sin(angle-yaw),Math.cos(angle-yaw))
 }
 forward.set(-Math.sin(yaw),0,-Math.cos(yaw))
 belt.position.copy(head).addScaledVector(forward,reach/100);belt.position.y-=drop/100
 belt.rotation.set(-.87,yaw,0,'YXZ')
 label.position.set(0,.158,-.63).applyQuaternion(q).add(head);label.quaternion.copy(q)
 const src=Array.from(session.inputSources).find(x=>x.handedness===side&&x.hand)
 function joint(id){let j=src?.hand.get(id);return j&&frame.getJointPose(j,space)}
 const base=joint(finger+'-phalanx-proximal'),mid=joint(finger+'-phalanx-intermediate'),tip=joint(finger+'-tip')
 let data=null
 if(base&&mid){
 const a=V().copy(base.transform.position),b=V().copy(mid.transform.position)
 ring.position.lerpVectors(a,b,.42);ring.quaternion.copy(base.transform.orientation)
 ring.scale.setScalar(Math.min(1.5,Math.max(.8,(base.radius||.009)/.009)))
 const d=ring.position.clone().sub(head)
 data={front:d.dot(forward),raised:d.y>-.34,open:tip&&V().copy(tip.transform.position).distanceTo(a)>a.distanceTo(b)*1.52,distance:ring.position.distanceTo(belt.position),busy}
 }
 const {stage,progress,action}=tick(time,data)
 ring.visible=!!data&&stage!=='equip'
 if(action==='scan')sound(0)
 if(action==='release'||action==='reset'){fx=time;shot=action==='reset';cast()}
 const age=(time-fx)/1000
 seal.visible=age<1.65
 if(seal.visible){
 seal.position.copy(head).addScaledVector(forward,shot?.45+age*2:.8);seal.position.y-=.22
 seal.rotation.set(0,yaw,age*3,'YXZ');seal.scale.setScalar(.25+age)
 }
 const msg={equip:'胸の前で指を伸ばそう',scan:'指輪を腰の宝石にかざそう',release:busy?'変身！':'ベルトから手を離そう',spell:'手を前に出して魔法を放とう',reset:busy?forms[n][3]:'手を戻してもう一度'}[stage]
 caption(!data&&!busy?(side==='right'?'右手':'左手')+'をカメラに見せよう':msg,progress)
 gem.rotation.y=time*.001;gem.scale.setScalar(1+progress*.35);ruby.emissiveIntensity=.4+progress+Number(busy)
 r.render(scene,camera)
 })
 }catch(e){if(session)await session.end().catch(()=>{});mrActive=false;popup('MRを開始できません','Questのブラウザで開き、ハンドトラッキングと空間の利用を許可してください。スマホでは画面のベルトをタップして遊べます。')}
}
