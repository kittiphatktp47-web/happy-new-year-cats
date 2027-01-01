import { Vector3, MathUtils } from './assets/vendor/three.module.js';
const {sin, cos, PI} = Math;
const ease=(a,b,t)=>MathUtils.smoothstep(t,a,b);
const stepStart=new Vector3(), stepEnd=new Vector3();

// Interpolate the choreography on the same clock as the paws, including
// samples just before/after a switch used to calculate planted foot positions.
let steps=[{t:-Infinity,waltz:0,date:0}];
function weights(t){
  let i=steps.length-1;
  while(i>0 && steps[i].t>t)i--;
  const b=steps[i];
  if(!i || t>=b.t+1.15)return b;
  const f=ease(0,1.15,t-b.t);
  return {waltz:MathUtils.lerp(b.from.waltz,b.waltz,f),date:MathUtils.lerp(b.from.date,b.date,f)};
}
export function switchStep(mode,t){
  const from=weights(t);
  steps=steps.filter((s,i)=>i===steps.length-1 || steps[i+1].t>t-2);
  steps.push({t,from,waltz:Number(mode==='waltz'),date:Number(mode==='date')});
}

export function path(t,woo,look) {
  const lap=(t+13)%13;
  const elapsed=woo===null?-1:t-woo;
  const auto=ease(4.7,6.5,lap)*(1-ease(8.05,10,lap));
  const hug=ease(0,2.45,elapsed)*(1-ease(5.7,8.3,elapsed));
  const walk=(1-auto)*(1-hug);
  const weightsNow=weights(t);
  const waltz=weightsNow.waltz*walk, date=weightsNow.date*walk;
  const regular=walk-waltz-date;
  // Three beats per bar. Turn through a shallow arc so both faces stay in view.
  const bar=t*2*PI/(look.step*3);
  const rock=sin(t*2*PI/look.step);
  const turn=t*.69;
  const gap=look.gap+(.804-look.gap)*walk;
  return {
    walk,waltz,date,bar,rock,
    gap:gap+.034*waltz+.064*date*rock*rock,
    x:.335*sin(turn)*regular+.228*waltz*sin(bar)+.174*date*rock,
    z:.54*cos(turn)*regular+.15*waltz*cos(2*bar)+.088*date*cos(bar),
    yaw:.21*cos(turn)*regular+.66*waltz*sin(bar*.5)+.095*date*cos(2*bar),
    lean:.35-.25*walk+.45*waltz+.078*date
  };
}

// Calculate a foothold at the middle of each stance. Keep it fixed in world
// coordinates as the hips pass above it, then ease across to the next one.
function anchor(out,t,look,woo,side,foot,scale) {
  const {x,z,yaw,gap,lean}=path(t,woo,look);
  const a=yaw-side*lean;
  const dx=foot*.205*scale, dz=.066*scale;
  return out.set(x+side*gap*cos(yaw)+dx*cos(a)+dz*sin(a), .033+.132*scale,
    z-side*gap*sin(yaw)-dx*sin(a)+dz*cos(a));
}

export function plant(cat,t,look,woo,side,foot,phase){
  const cycle=phase+(foot<0?.5:0);
  const f=cycle-Math.floor(cycle);
  const start=t+(.28-f)*look.step;
  anchor(stepStart,start,look,woo,side,foot,cat.root.scale.x);
  let lift=0;
  if(f>.56){
    anchor(stepEnd,start+look.step,look,woo,side,foot,cat.root.scale.x);
    const p=(f-.56)/.44;
    const stride=Math.min(1,stepStart.distanceTo(stepEnd)*3.6+path(t,woo,look).date*.93);
    lift=sin(PI*p)**2*stride;
    stepStart.lerp(stepEnd,MathUtils.smootherstep(p,0,1));
    const {waltz,date}=path(t,woo,look);
    stepStart.y+=(.101+.089*date)*lift;
    stepStart.x+=foot*date*.082*lift;
    stepStart.z+=(.127*date+.043*waltz)*lift;
    stepStart.x+=foot*.019*lift;
    stepStart.z+=.048*lift;
  }
  cat.legs[foot===-1?0:1](stepStart,lift);
}
