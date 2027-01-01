import { makeBreeze } from './breeze.js';
const {sin,cos,PI,exp,random,min,max}=Math;
const pink='#ff74a7',gold='#ffc16a',blue='#72dfff',lilac='#c291ff';
const tau=PI*2;
function glow(color){
  const sprite=document.createElement('canvas');
  sprite.width=sprite.height=64;
  const brush=sprite.getContext('2d');
  const g=brush.createRadialGradient(32,32,0,32,32,32);
  for(const [at,tint] of [[0,'#fffdf5'],[.105,'#fff6ea'],[.22,color+'dc'],[.45,color+'4d'],[1,color+'00']])g.addColorStop(at,tint);
  brush.fillStyle=g;
  brush.fillRect(0,0,64,64);
  return sprite;
}

export function makeSky(canvas,reduced){
  const ctx=canvas.getContext('2d');
  const breeze=makeBreeze();
  const stars=Array.from({length:110},()=>[random(),random()*.68,.6+random(),random()*7]);
  const sprites=new Map([pink,gold,blue,lilac].map(color=>[color,glow(color)]));
  let width,height,unit,portrait,next=1.5,show=-Infinity,bursts=[];
  function resize(){
    width=canvas.clientWidth;
    height=canvas.clientHeight;
    portrait=width<height;
    unit=min(width*.17,height*.183);
    const ratio=min(devicePixelRatio||1,1.7);
    canvas.width=Math.round(width*ratio);
    canvas.height=Math.round(height*ratio);
    ctx.setTransform(ratio,0,0,ratio,0,0);
  }
  resize();
  new ResizeObserver(resize).observe(canvas);

  function burst(x,y,start,color,kind='peony',scale=.76,manual=false,launch=0){
    const heart=kind==='heart',willow=kind==='willow';
    const count=heart?96:manual?(portrait?86:126):57;
    const rays=Array.from({length:count},(_,i)=>{
      const a=tau*i/count;
      const seed=random();
      if(heart) return {dx:sin(a)**3,dy:-(13*cos(a)-5*cos(2*a)-2*cos(3*a)-cos(4*a))/16,seed};
      const r=willow?.85+.21*seed:i%3===0?.34+.24*seed:.73+.31*seed;
      return {dx:cos(a)*r,dy:sin(a)*r*(willow?.86:1),seed};
    });
    bursts.push({x,y,start,color,heart,willow,rays,scale,manual,launch,life:willow?3.25:heart?2.72:2.23});
  }

  function cheer(time){
    if(time<show+6.8) return;
    show=time;
    bursts=bursts.filter(b=>b.start<=time && time-b.start<1);
    const at=(t,x,y,c,kind,size,fly=.62)=>burst(x,y,time+t,c,kind,size,true,fly);
    // The first shells ignite on contact. The following rockets travel in fans.
    at(0,.17,.47,gold,'peony',1.16,0);
    at(.08,.83,.46,pink,'peony',1.18,0);
    for(const s of [-1,1]){
      const mirror=x=>s<0?x:1-x;
      const d=s<0?0:.13;
      at(.68+d,mirror(.27),portrait?.39:.26,s<0?pink:lilac,'peony',1.16);
      at(1.18+d,mirror(.12),.21,s<0?blue:gold,'willow',1.28,.74);
      at(1.94+d,mirror(.085),.52,s<0?lilac:pink,'peony',.79);
      at(2.48+d,mirror(.205),.39,gold,'willow',1.42,.8);
      at(3.2+d,mirror(.34),.155,s<0?pink:blue,'peony',.88);
      at(3.77+d,mirror(.085),.26,s<0?blue:lilac,'peony',1.15);
      at(4.35,mirror(.15),.51,gold,'peony',.79);
      at(4.64,mirror(portrait?.265:.217),portrait?.422:.354,s<0?pink:gold,'heart',portrait?1.21:1.32,.9);
    }
    next=time+7.74;
  }

  function light(color,x,y,r,alpha){
    if(alpha<=0)return;
    ctx.globalAlpha=min(1,alpha);
    ctx.drawImage(sprites.get(color),x-r,y-r,r*2,r*2);
  }
  function rocket(b,progress){
    const x=b.x*width,y=b.y*height;
    const origin=width*(b.x<.5?.405:.595);
    const span=height*.76-y;
    for(let i=0;i<27;i++){
      const p=progress-i*.013;
      if(p<0) break;
      const f=1-i/27;
      const px=origin+(x-origin)*p+sin(p*PI)*unit*(b.x-.5);
      const py=y+span*(1-p)**1.6;
      light(i?gold:b.color,px+sin(59*i)*(1-f)*5,py,i?5*f:18,f);
    }
  }
  function paint(time,motion){
    ctx.clearRect(0,0,width,height);
    ctx.fillStyle='#ffeae1';
    for(const [x,y,size,offset] of stars){
      ctx.globalAlpha=.41+.28*sin(time+offset);
      ctx.fillRect(x*width,y*height,size,size);
    }
    if(!reduced&&time>=next){
      const x=.13+random()*.113, left=random()<.5;
      burst(left?x:1-x,(portrait?.38:.3)+random()*.18,time,left?pink:gold,random()<.38?'heart':'peony');
      next=time+1.5+random()*.6;
    }
    bursts=bursts.filter(b=>time-b.start<b.life);
    ctx.globalCompositeOperation='lighter';
    ctx.lineCap='round';
    for(const b of bursts){
      const {color,rays,heart,willow,manual,life}=b;
      const age=time-b.start;
      if(age<0){
        if(!reduced&&age>-b.launch)rocket(b,1+age/b.launch);
        continue;
      }
      const fade=min(1,(life-age)/(life*.58));
      const size=unit*b.scale, speed=heart?3.7:willow?1.93:2.85;
      const drag=t=>size*(1-exp(-max(0,t)*speed));
      const radius=reduced?size:drag(age);
      const gravity=reduced?0:unit*(heart?.024:willow?.136:.071);
      const cx=width*b.x, cy=height*b.y+gravity*age*age;
      const brightness=manual?1:.58;
      light(color,cx,cy,size*1.6,fade*brightness*.19);
      if(!reduced)light(color,cx,cy,size*.89,brightness*.83*exp(-age*8));
      const trail=heart?.075:willow?.45:.24;
      const n=manual?4:2;
      // Batch hundreds of curved spark trails into a few draw calls per shell.
      for(let j=0;j<n;j++){
        const a=max(0,age-trail*j/n), z=max(0,age-trail*(j+1)/n);
        const r0=reduced?radius:drag(a),r1=reduced?radius:drag(z);
        ctx.strokeStyle=color;
        ctx.globalAlpha=fade*brightness*(1-j/n)*.63;
        ctx.lineWidth=manual?(portrait?1:1.35):.8;
        ctx.beginPath();
        for(const {dx,dy} of rays){
          ctx.moveTo(cx+dx*r0,b.y*height+dy*r0+gravity*a*a);
          ctx.lineTo(cx+dx*r1,b.y*height+dy*r1+gravity*z*z);
        }
        ctx.stroke();
      }
      for(const {dx,dy,seed} of rays){
        const x=cx+dx*radius,y=cy+dy*radius;
        const flicker=.77+.23*cos(seed*53+age*14);
        const r=(3.4+seed*4.7)*(portrait?.78:1)*(heart?1.15:1);
        const alpha=brightness*fade*flicker;
        light(color,x,y,r,alpha);
        if(manual&&seed>.64){
          light(gold,x,y,r*.51,alpha);
          if(!reduced){
            const age2=max(0,age-.08-seed*.14);
            light(gold,cx+dx*drag(age2)+sin(seed*313)*age*3,cy+dy*drag(age2)+age*seed*7,r*.55,alpha*.95);
          }
        }
      }
    }
    ctx.globalCompositeOperation='source-over';
    ctx.globalAlpha=1;
    breeze(ctx,motion,width,height);
  }
  burst(.18,.4,-.69,pink,'heart');
  burst(.82,.39,-.52,lilac);
  return {paint,cheer};
}
