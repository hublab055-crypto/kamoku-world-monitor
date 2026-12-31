import test from 'node:test';
import assert from 'node:assert/strict';
import {ShipJourney} from '../ship-journey.mjs';
import {SHIP_CREW} from '../ship-interior.mjs';
import {SpaceCombat} from '../space-combat.mjs';
import {SECURITY_IDS} from '../ship-security.mjs';
import {DECK_TRAINING_POINTS,deckTrainingPose,trainingPartner} from '../deck-training.mjs';
import {roofFixtureBlocked} from '../ship-deck-operations.mjs';
test('two training pairs have distinct fixture-free points and three alternating fictional routines',()=>{
 for(const id of SECURITY_IDS){const p=DECK_TRAINING_POINTS[id];assert.ok(p);assert.equal(roofFixtureBlocked(null,p.x,p.z),false);assert.equal(trainingPartner(trainingPartner(id)),id);}
 const p=[0,9,17].map(t=>deckTrainingPose('security',t));
 assert.deepEqual(p.map(x=>x.kind),['shield','blade','forms']);
 assert.notEqual(deckTrainingPose('security',.2).active,deckTrainingPose('security-3',.2).active);
});
test('actual crew use airlock, train in pairs, interrupt for alert and recall safely',()=>{
 const v=new ShipJourney({originId:'terra',status:'landed',seated:true}),c=new SpaceCombat(),s=v.interior.security;
 const crew=v.interior.crew.filter(m=>SECURITY_IDS.includes(m.id));
 const step=opt=>{v.tickAirlock(.08);s.advance(.08,v,c,SHIP_CREW,opt);};
 const until=(predicate,opt)=>{for(let i=0;i<5000&&!predicate();i++)step(opt);assert.ok(predicate(),JSON.stringify({status:s.status,active:s.activeId,phase:s.phase,crew:crew.map(m=>[m.id,m.deck,m.x,m.z,m.securityStatus])}));};
 until(()=>crew.every(m=>m.training),{training:true});assert.equal(s.occupied(v,c.turrets).size,0);
 assert.ok(crew.every(m=>m.suitOn&&m.deck==='roof'));
 const states=v.interior.greetings.actors(v.interior).filter(m=>SECURITY_IDS.includes(m.id));assert.ok(states.every(m=>m.training&&m.motion));
 step({training:true,alert:true});assert.ok(crew.every(m=>!m.training));
 until(()=>s.occupied(v,c.turrets).size===4,{training:true,alert:true});
 until(()=>crew.every(m=>m.training),{training:true,alert:false});
 s.request('recall');step({training:true});assert.ok(crew.every(m=>!m.training));
 until(()=>!s.outside(v.interior)&&!s.activeId,{training:true});assert.ok(crew.every(m=>!m.suitOn));
});
