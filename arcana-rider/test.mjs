import {gesture} from './dist/gesture.js'
import assert from 'node:assert/strict'
let tick=gesture(),t=0,events=[],s={open:true,front:.28,distance:.35,raised:true,busy:false}
function run(ms,state=s){for(let i=0;i<ms;i+=10){const {action}=tick(t,state);if(action)events.push(action);t+=10}}
run(320);run(50,null);run(400);assert.deepEqual(events,[])
run(300);assert.deepEqual(events,['scan'])
s.distance=.08;run(130);run(80,null);run(210);assert.equal(events.length,1)
run(2500);assert.deepEqual(events,['scan','release'])
s.distance=.4;s.front=.4;s.busy=true;run(800);assert.equal(events.length,2)
s.busy=false;run(900);assert.deepEqual(events,['scan','release','spell','reset'])
s.front=.2;run(500);assert.equal(events.at(-1),'scan')
console.log('OK',events)
