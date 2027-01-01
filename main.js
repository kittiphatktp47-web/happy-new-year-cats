import { heartMesh, floatHearts } from './hearts.js';
import * as T from './assets/vendor/three.module.js';
import { makeCat } from './cats.js';
import { makeSky } from './sky.js';

import { looks, wedding } from './looks.js';
import { path, plant, switchStep } from './gait.js';

const query = new URLSearchParams(location.search);
const expression=query.get('eyes')||wedding.expression;
const options=[...looks,{...wedding,expression}];
let look = options[Number(query.get('style'))-1] || options[5];

const world = document.querySelector('#world');
const speech = document.querySelector('#speech');
const dance = document.querySelector('#dance');
const steps = document.querySelector('#steps');
const actions = document.querySelector('.actions');
const apologize = document.querySelector('#apologize');
const wish = document.querySelector('#wish');
const reduced = matchMedia('(prefers-reduced-motion: reduce)').matches;
const sky = makeSky(document.querySelector('#sky'), reduced);
let moving = !reduced;
let motion = 0, frameTime = 0, previousFrame, woo = null, lastSpeech = '';
let manualSkyUntil = -Infinity;
let skyDirty = true;
const skyCanvas = document.querySelector("#sky");
new ResizeObserver(() => { skyDirty = true; }).observe(skyCanvas);
const v = new T.Vector3();

function setSpeech(value) {
  if(lastSpeech===value) return;
  lastSpeech=value;
  speech.textContent=value;
  speech.hidden=!value;
}
function stepMenu(show){
  if(!three) return;
  actions.hidden=show;
  steps.hidden=!show;
  dance.setAttribute('aria-expanded',String(show));
  if(show) steps.querySelector('[aria-pressed=true]').focus({preventScroll:true});
  else dance.focus({preventScroll:true});
}
let selected='walk';
function chooseStep(value){
  moving=true;
  if(value!==selected){
    switchStep(value,motion);
    selected=value;
  }
  dance.classList.toggle('active',value!=='walk');
  for(const btn of steps.children)btn.setAttribute('aria-pressed',String(btn.dataset.step===value));
  if(!steps.hidden)stepMenu(false);
}
dance.onclick=()=>stepMenu(true);
steps.onclick=event=>{
  const value=event.target.closest("button")?.dataset.step;
  if(value)chooseStep(value);
};
document.addEventListener('pointerdown',event=>{
  if(!steps.hidden && !steps.contains(event.target))stepMenu(false);
});
document.addEventListener('keydown',event=>{
  if(event.key==='Escape'&&!steps.hidden)stepMenu(false);
});
function celebrate(){
  if(frameTime<manualSkyUntil) return;
  sky.cheer(frameTime);
  manualSkyUntil=frameTime+7.45;
}

document.querySelector('#open-wish').onclick=()=>wish.showModal();
document.querySelector('#close-wish').onclick=()=>wish.close();
document.querySelector('#back-to-cats').onclick=()=>wish.close();
wish.addEventListener('click',event=>{ if(event.target===wish) {
  const rect=wish.getBoundingClientRect();
  if(event.clientX<rect.left || event.clientX>rect.right || event.clientY<rect.top || event.clientY>rect.bottom) wish.close();
}});
document.querySelector('#fireworks').onclick=celebrate;

apologize.onclick=()=>{
  if(woo!==null) return;
  setSpeech('ขอโทษนะคะ');
  apologize.disabled=true;
  if(!three || !moving){
    setTimeout(finishApology, 5000);
    return;
  }

  woo=motion;
};
function finishApology(){
  woo=null;
  apologize.disabled=false;
  setSpeech('');
}


function flatShadow(){
  const canvas=document.createElement('canvas');
  canvas.width=canvas.height=96;
  const c=canvas.getContext('2d');
  const gr=c.createRadialGradient(48,48,8,48,48,48);
  gr.addColorStop(0,'rgba(39,14,70,.59)');
  gr.addColorStop(1,'rgba(39,14,70,0)');
  c.fillStyle=gr;
  c.fillRect(0,0,96,96);
  const m=new T.Mesh(new T.PlaneGeometry(1.65,1.35),new T.MeshBasicMaterial({map:new T.CanvasTexture(canvas),transparent:true,depthWrite:false}));
  m.rotation.x=-Math.PI/2;
  return m;
}

function sparks(scene,cat,tabby) {
  const n=64;
  const points=new Float32Array(n*3);
  const colors=new Float32Array(n*3);
  const seeds=Array.from({length:n},()=>[Math.random(),Math.random(),Math.random(),Math.random()]);
  const geo=new T.BufferGeometry();
  geo.setAttribute('position',new T.BufferAttribute(points,3).setUsage(T.DynamicDrawUsage));
  geo.setAttribute('color',new T.BufferAttribute(colors,3).setUsage(T.DynamicDrawUsage));
  const p=new T.Points(geo,new T.PointsMaterial({size:.077,vertexColors:true,transparent:true,opacity:.99,depthWrite:false,blending:T.AdditiveBlending}));
  p.frustumCulled=false;
  scene.add(p);
  const tint=new T.Color(tabby?0xffbf81:0xffcd99);
  const core=new T.Mesh(new T.SphereGeometry(.044,12,8),new T.MeshBasicMaterial({color:0xfff4d7}));
  cat.spark.add(core);
  const halo = document.createElement('canvas');
  halo.width=halo.height=128;
  const brush=halo.getContext('2d');
  const light=brush.createRadialGradient(64,64,1,64,64,64);
  light.addColorStop(0,'#fffcdc');
  light.addColorStop(.2,'#ffbe6ddd');
  light.addColorStop(.55,'#ff974530');
  light.addColorStop(1,'#ff722000');
  brush.fillStyle=light;
  brush.fillRect(0,0,128,128);
  const sprite=new T.Sprite(new T.SpriteMaterial({
    map:new T.CanvasTexture(halo), blending:T.AdditiveBlending, depthWrite:false
  }));
  cat.spark.add(sprite);
  const lamp=new T.PointLight(tint,3.8,2.9,2);
  cat.spark.add(lamp);
  return (time,force)=>{
    cat.spark.getWorldPosition(v);
    for(let i=0;i<n;i++){
      const [phase,az,el,speed]=seeds[i];
      const t=(time*(1.55+speed*.41)+phase)%1;
      const spread=t*(.22+speed*.46)*force;
      const a=az*Math.PI*2;
      points[3*i]=v.x+Math.cos(a)*spread;
      points[3*i+1]=v.y+(el-.29)*spread-t*t*.31;
      points[3*i+2]=v.z+Math.sin(a)*spread;
      const glow=(1-t)**1.18;
      colors[i*3]=tint.r*glow;
      colors[i*3+1]=tint.g*glow;
      colors[i*3+2]=tint.b*glow;
    }
    geo.attributes.position.needsUpdate=true;
    geo.attributes.color.needsUpdate=true;
    sprite.scale.setScalar((.68+.055*Math.sin(time*25))*force);
    core.scale.setScalar(.8+Math.sin(time*37)*.19);
    lamp.intensity=1.22+.21*Math.sin(time*25);
  };
}

function setup() {
  const renderer = new T.WebGLRenderer({alpha:true,antialias:true});
  renderer.setPixelRatio(Math.min(devicePixelRatio||1,1.75));
  renderer.setClearColor(0x000000,0);
  renderer.toneMapping=T.ACESFilmicToneMapping;
  renderer.toneMappingExposure=.94;
  world.append(renderer.domElement);
  renderer.domElement.setAttribute('aria-hidden','true');
  const scene=new T.Scene();
  const camera=new T.OrthographicCamera();
  scene.add(new T.HemisphereLight(0xfff0fa,0xaa7790,1.72));
  const front=new T.DirectionalLight(0xffede0,2.05);
  front.position.set(-4,5,5);
  scene.add(front);
  const rim=new T.DirectionalLight(0xffc8e6,3.85);
  rim.position.set(3,2,-5);
  scene.add(rim);
  const rose=new T.PointLight(0xffb791,3.4,8);
  rose.position.set(2.6,2.1,1.3);
  scene.add(rose);

  const pair = new T.Group();
  scene.add(pair);
  const cats=[makeCat(pair,false,look),makeCat(pair,true,look)];
  for(const cat of cats){
    cat.shadow=flatShadow();
    cat.shadow.position.y=.033;
    pair.add(cat.shadow);
  }
  const emit=cats.map((cat,i)=>sparks(scene,cat,i===1));
  const hearts=Array.from({length:3},()=>{
    const obj=heartMesh();
    pair.add(obj);
    return obj;
  });
  let yaw=0,targetYaw=0,startDrag=null;
  const clamp=T.MathUtils.clamp;
  world.addEventListener('pointerdown',event=>{
    if(event.button!==0) return;
    startDrag={x:event.clientX,y:event.clientY,yaw:targetYaw};
    world.setPointerCapture(event.pointerId);
  });
  world.addEventListener('pointermove',event=>{
    if(startDrag) targetYaw=clamp(startDrag.yaw+(startDrag.x-event.clientX)*.008,-1.45,1.45);
  });
  function release(){startDrag=null}
  world.addEventListener('pointerup',e=>{
    if(startDrag && Math.hypot(e.clientX-startDrag.x,e.clientY-startDrag.y)<6){
      const r=world.getBoundingClientRect();
      const x=(e.clientX-r.left)/r.width, y=(e.clientY-r.top)/r.height;
      if(y>.43 && y<.79 && Math.abs(x-.5)<Math.min(.4,.32*r.height/r.width)) stepMenu(true);
    }
    release();
  });
  world.addEventListener('pointercancel',release);

  let half,aspect,ground,framing=0;
  // Pull back gently as the couple leans in, leaving clear space for hearts.
  function framePair(closeness){
    const extra=clamp((4.42-half)/1.04,0,1)*closeness;
    const extent=half*(1+.155*extra);
    if(extent===framing) return;
    framing=extent;
    camera.left=-extent*aspect;
    camera.right=extent*aspect;
    camera.top=extent*2*ground;
    camera.bottom=extent*2*(ground-1);
    camera.updateProjectionMatrix();
  }
  function resize(){
    const {clientWidth: w,clientHeight: h}=world;
    aspect=w/h;
    half=Math.max(h < 680 ? 3.33 : 3.15,(look.fluffy?2.47:2.36)/aspect);
    ground=h<680?.762:.78;
    camera.near=.1;
    camera.far=40;
    framing=0;
    framePair(0);
    renderer.setSize(w,h,false);
  }
  new ResizeObserver(resize).observe(world);
  resize();
  return {renderer,scene,camera,pair,cats,hearts,emit,resize,framePair,updateCamera(dt){
    yaw+=(targetYaw-yaw)*(1-Math.exp(-7*dt));
    camera.position.set(7.6*Math.sin(yaw),1.47,7.6*Math.cos(yaw));
    camera.lookAt(0,0,0);
  }};
}

let three;
try {three=setup()} catch(error){
  world.hidden=true;
  document.querySelector('.fallback').hidden=false;
  dance.hidden=true;
  console.warn('WebGL unavailable',error);
}

if(three && ['date','waltz'].includes(query.get('dance')))chooseStep(query.get('dance'));
if(query.get('choose')==='1' && three){
  const picker=document.querySelector('#picker');
  picker.hidden=false;
  document.body.classList.add('choosing');
  const open=document.createElement('a');
  open.textContent='✓';
  open.setAttribute('aria-label','เปิดการ์ดแบบที่เลือก');
  open.title='เปิดการ์ดแบบที่เลือก';
  const controls=options.map((option,i)=>{
    const button=document.createElement('button');
    button.type='button';
    button.textContent=option.wedding?'♡':i+1;
    button.title=option.name;
    button.setAttribute('aria-label',option.name);
    button.onclick=()=>{
      if(look===option) return;
      for(const [index,cat] of three.cats.entries()){
        const model=makeCat(three.pair,index===1,option);
        model.spark.add(...cat.spark.children);
        three.pair.remove(cat.root);
        cat.root.traverse(node=>{
          if(node.isInstancedMesh) node.dispose();
          if(node.geometry && node.geometry.type!=='SphereGeometry') node.geometry.dispose();
          if(node.userData.pose || (node.material?.isMeshStandardMaterial && !node.material.vertexColors)) node.material.dispose();
        });
        Object.assign(cat,model);
      }
      look=option;
      three.resize();
      query.set('style',String(i+1));
      history.replaceState(null,'','?'+query);
      highlight();
    };
    picker.append(button);
    return button;
  });
  picker.append(open);
  function highlight(){
    controls.forEach((btn,i)=>btn.setAttribute('aria-pressed',String(options[i]===look)));
    const direct=new URLSearchParams(query);
    direct.delete('choose');
    direct.set('style',String(options.indexOf(look)+1));
    open.href='?'+direct;
  }
  highlight();
}

const mix=T.MathUtils.lerp;
const smooth=(lo,hi,x)=>T.MathUtils.smoothstep(x,lo,hi);
const pawTarget = new T.Vector3();



function animateCats(time) {
  const elapsed = woo === null ? -1 : time - woo;
  const lap = time % 13;
  const {walk,gap:spacing,x,z,yaw,lean,waltz,date,bar,rock}=path(time,woo,look);
  const closeness=1-walk;
  const cuddle=smooth(.69,1,closeness);
  const {pair,cats,hearts}=three;
  three.framePair(closeness);
  pair.position.set(x,0,z);
  pair.rotation.y=yaw;
  const phase=time/look.step;
  const sway=Math.sin(phase*2*Math.PI)*walk;
  const gaze=.5-.5*Math.cos(time*1.37);
  for(const [index,cat] of cats.entries()){
    const side=index===0?-1:1;
    const stride=phase+index*.092;
    const a=stride*2*Math.PI;
    const step=Math.sin(a)*walk;
    cat.root.position.set(side*spacing,.033,0);
    cat.root.rotation.y=-side*lean;
    cat.body.position.set(.032*step,.014*(1-Math.cos(2*a-.47))*walk+.008*Math.sin(time*2.45+index),0);
    const swing=Math.sin(bar)*waltz;
    const bounce=.5-.5*Math.cos(a*2);
    cat.body.position.y+=waltz*.046*(1-Math.cos(2*bar))*.5+date*.081*bounce;
    cat.body.rotation.z=-.021*step+side*.019*cuddle-.11*swing+.105*date*rock;
    cat.body.rotation.y=.13*swing+.155*date*rock;
    cat.head.rotation.z=side*(.045+.089*cuddle)+.029*Math.sin(a-.52)*walk+.066*swing+.096*rock*date;
    cat.head.rotation.y=-side*mix(.065+.34*gaze,.60,closeness)+side*(.18*waltz+.14*date);
    cat.head.rotation.x=-.128+.027*Math.sin(2*a-.78)*walk+.042*cuddle;
    plant(cat,time,look,woo,side,-1,stride);
    plant(cat,time,look,woo,side,1,stride);
    cat.wandArm.rotation.z=side*(.061*Math.sin(a-.82)*walk+.16*cuddle);
    cat.wandArm.rotation.z+=side*(waltz*(.12+.14*side*Math.sin(bar))+date*(.15+.212*side*rock));
    cat.wandArm.rotation.x=side*.15*step+date*.24*Math.sin(a);
    cat.tail.rotation.x=.17*date*rock+.16*swing;
    if(cat.skirt){
      cat.skirt.rotation.z=.039*step-.12*swing-.12*date*rock;
      cat.skirt.rotation.y=.036*Math.cos(a)*walk;
    }
    cat.tail.rotation.y=.265*Math.sin(time*1.99+index);
    cat.tail.rotation.z=side*.073*Math.sin(time*1.72+index);
    const blink=(time+.64*index)%4.8;
    const lids=Math.max(smooth(4.56,4.66,blink)*(1-smooth(4.66,4.79,blink)),smooth(.27,.77,cuddle));
    // They smile in response to one another, a fraction of a beat apart.
    const beat=(time-.12*index)%(2*Math.PI/1.37);
    const grin=smooth(1.68,1.89,beat)*(1-smooth(2.59,2.79,beat));
    for(const eye of cat.eyes){
      if(eye.userData.pose){
        eye.userData.pose(Math.max(lids,grin),gaze);
        continue;
      }
      eye.visible=lids<.88;
      eye.scale.y=1-.96*lids;
    }
    for(const smile of cat.happyEyes) smile.visible=lids>=.88;
    cat.shadow.position.x=side*spacing;
  }

  for (const [index, cat] of cats.entries()) {
    const side = index === 0 ? -1 : 1;
    pawTarget.set(side * .102, look.height*.55 + .03 * sway + .12 * closeness, .24 + .058 * sway + .19 * closeness);
    pawTarget.y+=waltz*(.123+.094*Math.cos(2*bar))+date*(.074+.12*rock);
    pawTarget.z+=waltz*.245+date*.136;
    cat.holdPaw(pair.localToWorld(pawTarget));
  }

  const heartTime = elapsed < 0 ? lap - 5.85 : elapsed - 2.23;
  floatHearts(hearts,heartTime);
  if(elapsed>8.3) finishApology();
  for(const emit of three.emit) emit(time,1);
}

function frame(now){
  const dt=previousFrame===undefined?0:Math.min((now-previousFrame)/1000,.05);
  previousFrame=now;
  frameTime+=dt;
  if(moving) motion+=dt;
  if(frameTime>=manualSkyUntil && manualSkyUntil!==-Infinity){
    manualSkyUntil=-Infinity;
    skyDirty=true;
  }
  if (moving || frameTime < manualSkyUntil || skyDirty) {
    sky.paint(frameTime,motion);
    skyDirty = false;
  }
  if(three){
    animateCats(motion);
    three.updateCamera(dt);
    three.renderer.render(three.scene,three.camera);
  }
  requestAnimationFrame(frame);
}
requestAnimationFrame(frame);
