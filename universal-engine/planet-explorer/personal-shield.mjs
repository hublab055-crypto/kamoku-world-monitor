// Original UE game rules. Times are simulation seconds, effects are abstract points.
export class PersonalShield {
 constructor(saved={}) {
  this.charge=Number.isFinite(saved?.charge)?Math.max(0,Math.min(100,saved.charge)):100;
  this.wait=0;this.flash=0;this.down=!!saved?.down;this.guard=false;this.guardAge=Infinity;
 }
 snapshot(){return {charge:this.charge,down:this.down};}
 setGuard(value){if(value&&!this.guard)this.guardAge=0;this.guard=!!value;}
 tick(dt){if(!Number.isFinite(dt)||dt<=0)return;this.guardAge+=dt;this.flash=Math.max(0,this.flash-dt);this.wait=Math.max(0,this.wait-dt);if(!this.wait&&!this.down)this.charge=Math.min(100,this.charge+5*dt);}
 hit(points,{energy=false,canGuard=false}={}){
  if(this.down||!Number.isFinite(points)||points<=0)return 'ignored';
  if(energy&&canGuard&&this.guard){return this.guardAge<=.2?'reflect':'block';}
  this.wait=5;this.flash=.35;
  if(this.charge>0){this.charge=Math.max(0,this.charge-points);return 'shield';}
  this.down=true;return 'down';
 }
 recover(){this.down=false;this.charge=100;this.wait=0;this.setGuard(false);}
}
