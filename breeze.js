const {sin,cos,min,max}=Math;
const clamp=x=>max(0,min(1,x));

// Tiny folded silhouettes. Cache the shading once; each leaf rolls on its
// long axis as it falls, showing alternately its lit and shaded faces.
function sprite(leaf,light,mid,base){
  const canvas=document.createElement('canvas');
  canvas.width=96;canvas.height=64;
  const c=canvas.getContext('2d');
  const grad=c.createLinearGradient(16,56,68,6);
  grad.addColorStop(0,base);
  grad.addColorStop(.58,mid);
  grad.addColorStop(1,light);
  c.beginPath();
  c.moveTo(4,39);
  if(leaf){
    c.bezierCurveTo(27,5,55,7,92,23);
    c.bezierCurveTo(67,26,53,68,4,39);
  }else{
    c.bezierCurveTo(34,2,76,0,89,24);
    c.quadraticCurveTo(88,30,77,32);
    c.quadraticCurveTo(89,36,84,41);
    c.bezierCurveTo(73,60,31,60,4,39);
  }
  c.fillStyle=grad;c.fill();
  c.clip();
  c.beginPath();
  c.moveTo(4,39);c.quadraticCurveTo(41,26,leaf?92:79,leaf?23:32);
  c.strokeStyle=light+'a6';c.lineWidth=leaf?2:1;c.stroke();
  c.lineTo(96,64);c.lineTo(0,64);c.closePath();
  c.fillStyle=base+'42';c.fill();
  return canvas;
}

export function makeBreeze(){
  const art=[
    sprite(false,'#fff3dc','#ffb7ca','#ce5b92'),
    sprite(false,'#ffe3d8','#fb98bf','#ba4379'),
    sprite(true,'#ffcbaf','#e18292','#913c71'),
    sprite(true,'#ffdace','#c97497','#652c66')
  ];
  // Stagger the release from the two upper corners to avoid simultaneous resets.
  const leaves=Array.from({length:36},(_,i)=>({
    side:i%2?1:-1, start:(i*.381966+.19)%1, duration:10+(i*7.35)%8.9,
    depth:(i*.723+.08)%1, phase:i*2.39, type:i%3===0?2+i%2:i%2,
    drift:.06+(i*.157)%.55
  }));
  function draw(ctx,id,x,y,angle,size,roll,alpha){
    ctx.save();
    ctx.translate(x,y);
    ctx.rotate(angle);
    ctx.scale(1,roll);
    ctx.globalAlpha=alpha;
    ctx.drawImage(art[id],-size*.5,-size/3,size,size*2/3);
    ctx.restore();
  }
  function twig(ctx,t,w,h,side){
    const size=min(h*.163,w*.143);
    const wind=sin(t*1.26+side)*.087+cos(.68*t)*.061;
    ctx.save();
    ctx.translate(side<0?0:w,h*(w<h?.027:.082));
    ctx.scale(-side,1);
    ctx.rotate(.32+wind);
    ctx.beginPath();
    ctx.moveTo(-4,0);ctx.quadraticCurveTo(size*.42,size*.12,size*.96,-size*.09);
    ctx.strokeStyle='#913c62';ctx.lineWidth=max(.9,size*.015);ctx.stroke();
    for(let i=0;i<6;i++){
      const p=.3+i*.123;
      const a=(i%2?.61:-.82)+wind*2+.1*sin(t*1.7+i);
      const r=size*(.35-.021*i);
      draw(ctx,2+i%2,p*size+cos(a)*r*.4,(.24*p-.33*p*p)*size+sin(a)*r*.4,a,r,.76+.22*cos(t*1.7+i),.9);
    }
    ctx.restore();
  }
  return (ctx,t,w,h)=>{
    const narrow=w<h;
    const count=narrow?24:min(leaves.length,Math.round(w/40)+6);
    const wind=sin(t*.7)*.033+sin(t*.31)*.032;
    for(const side of [-1,1])twig(ctx,t,w,h,side);
    for(let i=0;i<count;i++){
      const b=leaves[i];
      const p=(t/b.duration+b.start)%1;
      const a=b.phase+t*(1.04+.34*b.depth);
      const sway=sin(a)*.039+cos(a*.51)*.042;
      const y=.037+1.015*p+.018*sin(a*1.44);
      const x=.5+b.side*(.5-(.035+.132*b.depth+b.drift*p))+(.28+p)*(sway+wind);
      // Keep both the greeting and the apology clear even on narrow phones.
      const clearance=clamp((Math.abs(x-.5)-(narrow?.33:.18))/.14);
      const below=clamp((y-.34)/.13);
      const opacity=.24+.76*max(clearance,below);
      const fade=clamp(p*18)*clamp((1-p)*11);
      const size=min(1.22,w/630+.39)*(9+18*b.depth*b.depth);
      draw(ctx,b.type,x*w,y*h,.58*sin(a)+.53*cos(.53*a)+b.side*.38,
        size,.17+.83*Math.abs(cos(a*1.23)),fade*opacity*(.54+.41*b.depth));
    }
  };
}
