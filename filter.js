// Adaptive smoothing for a two-dimensional position signal.
function alpha(cutoff,dt){ const n=2*Math.PI*cutoff*dt; return n===Infinity?1:n/(1+n); }
export class SmoothFilter {
  constructor(){this.position=null;this.derivative=null;}
  reset(){this.position=null;this.derivative=null;}
  update(input,dt,p){
    if(!this.position){this.position=input.slice();return this.position.slice();}
    const d=input.map((v,i)=>(v-this.position[i])/dt);
    const a=alpha(p.derivative,dt);
    this.derivative=this.derivative?d.map((v,i)=>a*v+(1-a)*this.derivative[i]):d;
    this.position=input.map((v,i)=>{
      const cutoff=p.min+p.beta*Math.abs(this.derivative[i]);
      const k=alpha(cutoff,dt);
      return k*v+(1-k)*this.position[i];
    });
    return this.position.slice();
  }
}
