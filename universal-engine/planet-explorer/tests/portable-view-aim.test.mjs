import test from 'node:test';
import assert from 'node:assert/strict';
import {portableViewContact,portableAvatarView} from '../portable-view-aim.mjs';
import {SecurityArmory,SurfaceEncounter,PORTABLE_GEAR} from '../surface-security.mjs';
const contact=(id,extra={})=>({id,compatible:true,hp:10,faction:'hostile',...extra});
const p=(id,u,v,extra={})=>({id,u,v,onScreen:true,...extra});
test('view mode selects only a nearby, visible and compatible fictional game contact',()=>{
 const targets=[contact('near'),contact('far'),contact('wrong',{compatible:false}),contact('friendly',{faction:'friendly'}),contact('gone',{hp:0})];
 assert.equal(portableViewContact([p('near',.53,.5),p('far',.70,.50),p('wrong',.5,.5),p('friendly',.5,.5),p('gone',.5,.5)],targets,400,300),'near');
 assert.equal(portableViewContact([p('far',.70,.50),p('near',.5,.5,{onScreen:false})],targets,400,300),null);
 assert.equal(portableViewContact([p('near',.5,.5)],[],400,300),null);
 assert.equal(portableViewContact([p('near',.5,.5)],targets,0,300),null);
});
test('center selection updates with screen view; no automatic shot or state mutation',()=>{
 const targets=[contact('a'),contact('b')],a=new SecurityArmory(),before=a.snapshot();
 assert.equal(portableViewContact([p('a',.51,.5),p('b',.53,.5)],targets,400,300),'a');
 assert.equal(portableViewContact([p('a',.32,.5),p('b',.51,.5)],targets,400,300),'b');
 assert.deepEqual(a.snapshot(),before);
});
test('deliberate no-contact game shot spends one charge and shows feedback without damaging contacts',()=>{
 const a=new SecurityArmory();a.playerEquip('smg',{atRack:true});
 assert.equal(a.playerFireEmpty({combat:true}).ok,false);
 a.playerReady(true,{combat:true});
 assert.equal(a.playerFireEmpty().ok,false);
 const e=new SurfaceEncounter();e.start();const hp=e.living.map(u=>u.hp),before=a.player.ammo;
 assert.equal(a.playerFireEmpty({combat:true}).ok,true);
 assert.equal(a.player.ammo,before-1);assert.ok(a.player.flash>0);
 assert.deepEqual(e.living.map(u=>u.hp),hp);
 assert.equal(a.playerFireEmpty({combat:true}).ok,false);
 for(let i=0;i<30;i++)a.playerTick(.1,{combat:true});
 assert.equal(a.playerFire(undefined,{combat:true}).ok,false); // existing list action stays strict
 e.units[0].faction='hostile';
 assert.equal(a.playerFire(e.units[0],{combat:true,damage:(u,n)=>e.damage(u,n)}).ok,true);
 assert.equal(a.player.ammo,before-2);
 a.playerReady(false);assert.equal(a.playerFireEmpty({combat:true}).ok,false);
});
test('temporary first-person view originates near game avatar eye and does not alter actor position',()=>{
 const params={px:12,pz:-3,feet:4,yaw:0,pitch:0},before={...params};
 const view=portableAvatarView(params);
 assert.deepEqual(view.eye,[12,5.62,-3]);assert.deepEqual(view.target,[12,5.62,-2]);assert.deepEqual(params,before);
 const turned=portableAvatarView({...params,yaw:Math.PI/2,pitch:.3});
 assert.ok(turned.target[0]>turned.eye[0]&&turned.target[1]>turned.eye[1]);
});
