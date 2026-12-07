export class AccelerationEnvelope{
 constructor(){this.reset();}
 reset(){this.value=0;this.hold=0;this.acceleration=0;this.events=0;}
 observe(before,after,dt,{discontinuity=false}={}){if(discontinuity||dt<=0||dt>.1||![before,after].every(Number.isFinite)){this.reset();return 0;}const gain=after-before;this.acceleration=Math.max(0,gain/dt);if(gain>1&&after>3){this.hold=.19;this.events++;}else this.hold=Math.max(0,this.hold-dt);const target=this.hold>0?1:after>3?Math.min(1,Math.max(0,(this.acceleration-1.5)/24)):0;this.value+=(target-this.value)*(1-Math.exp(-dt/(target>this.value?.055:.23)));if(this.value<.001)this.value=0;return this.value;}
 snapshot(){return {value:this.value,acceleration:this.acceleration,hold:this.hold,events:this.events};}
}
export const ACCEL_CAMERA=Object.freeze({arm:.85,lower:.32,fov:4.5});
