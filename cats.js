import { kittenEye } from './expression.js';
import { dress } from './wedding.js';
import * as T from './assets/vendor/three.module.js';
import { coat, oval } from './coat.js';

const { PI, sin, cos, exp, abs, sqrt } = Math;
const smoothstep = (min,max,x) => T.MathUtils.smoothstep(x,min,max);
const color = hex => new T.Color(hex);
const standard = (hex,roughness=.75) => new T.MeshStandardMaterial({color:hex,roughness});
const sphere = new T.SphereGeometry(1,32,20);
const glint = new T.MeshBasicMaterial({color:0xfffdf3});
const ink = standard(0x22161b);
const pink = standard(0xc26a67,.44);
const ivory = color(0xffebce);
const chin = color(0xffdfaa);
const charcoal = color(0x26242a);
const ginger = color(0xe4802b);
const cinnamon = color(0x733719);
const straw = color(0xffbc65);
const whisker = new T.MeshBasicMaterial({color:0xffe2ca,transparent:true,opacity:.44});
const gripMat = standard(0xc49552,.32);
const down = new T.Vector3(0,-1,0);
const strokeDown = () => down;
const solid = tint => () => tint;
const blend = (a,b,t) => a.clone().lerp(b,t);
const bell = (x,width) => exp(-(x*x)/(width*width));

function group(parent,x=0,y=0,z=0) {
  const obj = new T.Group();
  parent.add(obj);
  obj.position.set(x,y,z);
  return obj;
}

function bead(parent,mat,center,radii) {
  const mesh = new T.Mesh(sphere,mat);
  mesh.position.set(...center);
  mesh.scale.set(...radii);
  parent.add(mesh);
  return mesh;
}

function filament(parent, mat, points, radius, taper=0) {
  const path = new T.CatmullRomCurve3(points.map(p=>new T.Vector3(...p)));
  const geo = new T.TubeGeometry(path,15,radius,6,false);
  const pos = geo.getAttribute('position');
  const pt = new T.Vector3();
  for(let i=0;i<=15;i++){
    const center=path.getPointAt(i/15);
    for(let j=0;j<7;j++){
      pt.fromBufferAttribute(pos,i*7+j).lerp(center,taper*i/15);
      pos.setXYZ(i*7+j,pt.x,pt.y,pt.z);
    }
  }
  parent.add(new T.Mesh(geo,mat));
}

// The ear is a folded, concave shell, with a lighter curled rim and fine tufts.
function makeEar(head, side, tabby, look) {
  const ear = group(head,side*.382,.261,.018);
  ear.rotation.z = -side*.285;
  ear.rotation.y = side*.18;
  ear.scale.set(...look.ear,1);
  if(look.fold){
    ear.position.set(.383*side,.368,.081);
    ear.rotation.set(0,side*.46,0);
    ear.scale.setScalar(1);
    const flap=(u,v)=>{
      const p=oval(.177,.133,.143)(u,v);
      const bend=p.z/.143;
      p.x*=1-.32*bend;
      p.y+=.035-.123*bend-.046*bend*bend;
      p.z=p.z*1.54+.084;
      return p;
    };
    const tint=tabby?ginger:charcoal;
    coat(ear,flap,p=>blend(tint,tabby?cinnamon:ink.color,.4*smoothstep(.10,.266,p.z)),1300,.03,strokeDown);
    return;
  }
  const rim = tabby ? straw : color(0x46353a);
  const skin = color(tabby ? 0xdb8572 : 0x986469);
  const outer = tabby ? ginger : charcoal;
  const shape = (u,v)=>{
    const x=2*u-1;
    const width=.274*Math.pow(1-v,.60);
    const lip=bell(abs(x)-.87,.19);
    return new T.Vector3(x*width+side*.021*v, .48*v-.03*x*x*(1-v),
      .018+.148*(x*x*.69 + .4*lip)*(1-v)+.035*v-.048*sin(PI*v));
  };
  const paint = (p,u,v)=>{

    const edge=smoothstep(.70,.96,abs(u*2-1));
    const inside=blend(skin,outer,.63*(1-v));
    return inside.lerp(rim,Math.max(edge,smoothstep(.74,1,v)));
  };
  coat(ear,shape,paint,1250,.036,(p,u)=>new T.Vector3((.5-u)*1.7,1,.12),32,22);
  const back=(u,v)=>{
    const pt=shape(1-u,v);
    pt.z-=.12*sin(u*PI)*(1-v);
    return pt;
  };
  coat(ear,back,solid(outer),650,look.fluffy?.106:.042,()=>new T.Vector3(0,1,0),24,16);
}

function faceShape() {
  const skull=oval(.61,.54,.486);
  return (u,v)=>{
    const p=skull(u,v);
    const cheek=bell(p.y+.13,.185);
    p.x*=1+.064*cheek;
    if (p.z>0) {
      const x=abs(p.x);
      const muzzle=bell(x-.10,.164)*bell(p.y+.145,.117);
      const bridge=bell(p.x,.103)*bell(p.y+.06,.2);
      const socket=bell(x-.232,.124)*bell(p.y-.018,.114);
      p.z+=(.099*muzzle+.052*bridge-.026*socket+.042*cheek)*smoothstep(.02,.28,p.z);
    }
    return p;
  };
}

function paintFace(tabby,look) {
  const dark = color(0x100f14);
  const cheekFur = color(0x62504a);
  return p => {
    const x=abs(p.x), y=p.y;
    const front=smoothstep(.01,.29,p.z);
    const light=bell(x-.107,.18)*bell(y+.165,.128)*front;
    const sockets=bell(x-.226,.165)*bell(y-.03,.144)*front;
    const blush=look.wedding
      ? bell(x-.34,.092)*bell(y+.122,.052)*front*look.blush
      : bell(x-.365,.088)*bell(y+.144,.048)*front*look.blush;
    const bib=front*(1-smoothstep(.95,1.14,Math.hypot(x/.264,(y+.214)/.144)));
    const cheek=look.mochi||look.fold? .95 : look.bows ? .86 : .14;
    if(!tabby) {
      const white=look.fluffy ? smoothstep(.15,.35,-y)*front : 0;
      const base=blend(charcoal,cheekFur,light);
      if(look.wedding){
        const browLight=bell(x-.23,.142)*bell(y-.019,.081)*front;
        base.lerp(cheekFur,browLight*.45);
      }else base.lerp(dark,.64*sockets);
      return base.lerp(ivory,Math.max(white,bib*cheek)).lerp(color(0xff8490),blush*.76);
    }
    const coatColor=blend(ginger,straw,.45*bell(y+.07,.34));
    const forehead=smoothstep(.145,.35,y);
    const bridge=x+.024*sin(y*21)+.019*sin(y*9);
    const crown=bell(x,.043)+bell(bridge-.157,.043)+.74*bell(bridge-.285,.039);
    const cheeks=smoothstep(.33,.54,x);
    const stripeHeight=y-.35*(x-.39)+.035*sin(x*10);
    const stripes=bell(stripeHeight+.18,.027)+bell(stripeHeight+.067,.029)+bell(stripeHeight-.078,.03);
    const pattern=Math.max(cheeks*stripes,forehead*crown);
    const brow=bell(x-.25,.16)*bell(y-.19-.025*cos(x*16),.041)*front;
    const jaw=(1-smoothstep(-.39,-.18,y))*front;
    return coatColor.lerp(cinnamon,Math.min(1,pattern)*look.stripes)
      .lerp(chin,Math.min(1,light*1.6+.92*jaw+.8*brow))
      .lerp(cinnamon,(look.wedding?.18:.64)*sockets).lerp(ivory,bib*cheek).lerp(color(0xff7379),blush);
  };
}

function makeEye(head,side,tabby,look) {
  if(look.wedding) return kittenEye(head,side,tabby,look.expression,faceShape());
  const pivot=group(head,side*.23,look.eyeY,.465);
  pivot.rotation.y=side*.39;
  pivot.scale.set(...look.eyes,1);
  const eye=group(pivot);
  bead(eye,ink,[0,0,.003],[.145,.148,.082]);
  const pupil = color(0x0e090e);
  const iris = color(look.mochi ? 0x523131 : tabby ? 0xa7d8b6 : 0xffc36f);
  const darkIris = color(tabby ? 0x456045 : 0x7b481e);
  const lens = (u,v)=>{
    const a=u*PI*2;
    return new T.Vector3(.134*sin(a)*v,.137*cos(a)*v,.038+.063*(1-v*v));
  };
  const eyeColor=(p,u,v)=>{
    const ring=blend(iris,darkIris,.35+.35*cos(u*2*PI)+.1*sin(164*u));
    const pupilRadius=Math.hypot(p.x*(look.fluffy?1.15:1),p.y)/(look.fluffy?.138:.156);
    return ring.lerp(pupil,Math.max(1-smoothstep(.725,.765,pupilRadius),smoothstep(.92,1,v)));
  };
  const lensMesh=coat(eye,lens,eyeColor,0,0,null,72,30);
  lensMesh.material=new T.MeshStandardMaterial({vertexColors:true,roughness:.17,side:T.DoubleSide});
  bead(eye,glint,[-.042,.052,.094],[.034,.035,.012]);
  bead(eye,glint,[.034,-.061,.087],[.009,.009,.006]);
  bead(eye,glint,[.012,.058,.097],[.012,.012,.005]);
  const closed=group(pivot);
  filament(closed,tabby?ink:standard(0x100d13),[[-.123,.008,.064],[-.056,.04,.076],[.035,.045,.072],[.125,.002,.052]],.015,.37);
  return {eye,closed};
}

function makeHead(body,tabby,look) {
  const head=group(body,0,look.height,.091);
  head.scale.set(...look.head);
  const groom=p=>new T.Vector3(p.x*2,p.y>.13?.76:-.45,-.45);
  coat(head,faceShape(),paintFace(tabby,look),25500,(p)=>look.fur*(1-.76*smoothstep(.28,.51,p.z)),groom,112,74);
  const eyes=[],happyEyes=[];
  for(const side of [-1,1]){
    makeEar(head,side,tabby,look);
    const {eye,closed}=makeEye(head,side,tabby,look);
    eyes.push(eye);
    if(closed) happyEyes.push(closed);
    filament(head,ink,[[0,-.152,.638],[side*.052,-.195,.628],[side*.107,-.192,.618],[side*.147,-.171,.61]],.011,.74);
    for(let i=0;i<(look.mochi?2:3);i++){
      const x=.145+.023*(i%2);
      const y=-.149-.019*i;
      filament(head,whisker,[[side*x,y,.602-.013*i],[side*.34,y+.034,.546],
        [side*.54,-.088-.036*i,.425],[side*(.77-.024*i),-.08-.066*i,.30]],.0048,.90);
    }
  }
  const nose=group(head,0,-.112,.645);
  const noseMat=tabby?pink:standard(0x955458);
  const tip=bead(nose,noseMat,[0,0,0],[.066,.043,.036]);
  tip.geometry=sphere.clone();
  const positions=tip.geometry.attributes.position;
  for(let i=0;i<positions.count;i++) positions.setX(i,positions.getX(i)*(.87+.42*positions.getY(i)));
  tip.geometry.computeVertexNormals();
  for(const s of [-1,1]) bead(nose,ink,[s*.034,.001,.029],[.009,.005,.004]);
  filament(nose,ink,[[0,-.024,.018],[0,-.045,.011],[0,-.062,-.004]],.008);
  return {head,eyes,happyEyes};
}

function makeTail(body,side,tabby,look) {
  const tail=group(body,.17*side,.54,-.22);
  const arc=new T.CatmullRomCurve3([
    [0,0,0],[side*.35,-.17,-.24],[side*.71,-.12,-.36],
    [side*.925,.06,-.43],[side*1.025,.36,-.38],[side*.96,.61,-.29],[side*.819,.686,-.24]
  ].map(v=>new T.Vector3(...v)));
  const frames=arc.computeFrenetFrames(64,false);
  const shape=(u,v)=>{
    const radius=.106*look.tail*(1-.18*v)*sqrt(1-T.MathUtils.clamp((v-.95)/.05,0,1)**2);
    const step=Math.min(63,Math.floor(v*64));
    const n=frames.normals[step].clone().lerp(frames.normals[step+1],v*64-step);
    const b=frames.binormals[step].clone().lerp(frames.binormals[step+1],v*64-step);
    return arc.getPointAt(v).addScaledVector(n,radius*cos(u*2*PI)).addScaledVector(b,radius*sin(u*2*PI));
  };
  const paint=(p,u,v)=>tabby ? blend(ginger,cinnamon,Math.max(smoothstep(.92,.945,v),smoothstep(.18,.94,cos(v*40)))) : charcoal;
  coat(tail,shape,paint,6200,look.fluffy?.154:.062,(p,u,v)=>arc.getTangentAt(v),24,64);
  return tail;
}

function foot(parent,tabby,side){
  const hip=group(parent,side*.205,.53,-.012);
  const paint=p=>tabby ? blend(ginger,cinnamon,.8*bell(p.y+.071,.033)) : charcoal;
  const shin=coat(hip,oval(.168,.284,.174),paint,1700,.039,strokeDown);
  const boot=paw(parent,0,0,0,1,tabby);
  const delta=new T.Vector3();
  return (target,lift)=>{
    parent.worldToLocal(target);
    boot.position.copy(target);
    boot.rotation.z=-parent.rotation.z;
    boot.rotation.x=-lift*.15;
    delta.copy(target).sub(hip.position);
    const length=delta.length();
    hip.quaternion.setFromUnitVectors(down,delta.normalize());
    shin.scale.y=(length+.155)/.568;
    shin.position.y=-length*.4;
  };
}

function paw(parent,x,y,z,size,tabby){
  const pad=group(parent,x,y,z);
  const tint=tabby?chin:ivory;
  const shape=oval(.162,.132,.175);
  const mitt=(u,v)=>{
    const p=shape(u,v);
    p.z+=smoothstep(.07,.17,p.z)*(.052-.024*bell(abs(p.x)-.05,.013));
    return p;
  };
  coat(pad,mitt,solid(tint),860,.023,()=>new T.Vector3(0,-.22,1),36,20);
  pad.scale.setScalar(size);
  return pad;
}

function decorate(body,head,tabby,look){
  const red=standard(0xb71740,.46);
  const rose=standard(0xff6787,.55);
  const gold=standard(0xffbf59,.32);
  if(look.bows){
    const knot=tabby?group(head,.39,.39,.29):group(body,0,1.015,.421);
    knot.rotation.z=tabby?-.47:.03;
    for(const side of [-1,1]){
      const wing=bead(knot,red,[side*.125,.013,0],[.122,.106,.057]);
      wing.rotation.z=side*.21;
      const ribbon=bead(knot,red,[side*.081,-.089,-.014],[.051,.099,.027]);
      ribbon.rotation.z=side*.54;
      bead(knot,rose,[side*.107,.039,.052],[.063,.012,.007]).rotation.z=side*.28;
    }
    bead(knot,rose,[0,0,.025],[.073,.08,.061]);
    bead(knot,gold,[0,0,.081],[.037,.037,.019]);
  }
  if(look.fold){
    const blossom=group(head,tabby?.361:-.361,.303,.376);
    blossom.rotation.y=tabby?.45:-.45;
    const petals=standard(tabby?0xff98b3:0xffe8c4);
    for(let j=0;j<5;j++){
      const a=j*PI*.4;
      bead(blossom,petals,[.075*sin(a),.075*cos(a),0],[.053,.075,.041]).rotation.z=-a;
    }
    bead(blossom,gold,[0,0,.034],[.046,.046,.036]);
  }
  if(look.fluffy && !look.wedding){
    const mane=coat(body,oval(.462,.362,.386),p=>blend(tabby?ginger:charcoal,ivory,smoothstep(.12,.35,p.z)),8000,.15,p=>new T.Vector3(p.x*2,-1,.12));
    mane.position.y=1.03;
  }
}

export function makeCat(scene,tabby,look) {
  const side=tabby?1:-1;
  const root=group(scene), body=group(root);
  const fur=tabby?ginger:charcoal;
  const torso=oval(look.mochi?.47:.426,look.height*.37,.36);
  const bodyShape=(u,v)=>{
    const p=torso(u,v);
    p.x*=1-.24*p.y;
    return p;
  };
  const bodyPaint=p=>{
    const bib=smoothstep(.17,.29,p.z)*(1-smoothstep(.14,.215,abs(p.x)+.055*sin(p.y*9)));
    const bands=smoothstep(.26,.38,abs(p.x))*smoothstep(.22,.89,cos(30*p.y+7*p.z));
    return blend(fur,cinnamon,tabby?.9*bands:0).lerp(tabby?chin:ivory,bib*smoothstep(-.37,-.035,p.y));
  };
  coat(body,bodyShape,bodyPaint,11100,look.wedding?.021:look.fur*1.13,strokeDown,52,44).position.y=look.height*.53;
  const {head,eyes,happyEyes}=makeHead(body,tabby,look);
  decorate(body,head,tabby,look);
  const skirt=look.wedding?dress(body,head,tabby):null;
  const legs=[foot(body,tabby,-1),foot(body,tabby,1)];
  const tail=makeTail(body,side,tabby,look);
  const armPaint=p=>look.wedding && !tabby ? color(0x181b30) : tabby?blend(ginger,cinnamon,.85*bell(p.y-.038,.028)):charcoal;
  const inner=group(body,-side*.288,look.height*.656,.036);
  const sleeve=coat(inner,oval(.138,.25,.139),armPaint,1600,.035,strokeDown);
  const hand=paw(inner,0,0,0,.88,tabby);
  const reach=new T.Vector3();
  // Both forelegs follow a shared animated handhold, even during the nuzzle.
  function holdPaw(target) {
    reach.copy(target);
    body.worldToLocal(reach).sub(inner.position);
    const length=reach.length();
    inner.quaternion.setFromUnitVectors(down,reach.normalize());
    sleeve.scale.y=length*2+.34;
    sleeve.position.y=-length*.435;
    hand.position.y=-length;
  }
  const wandArm=group(body,side*.285,look.height*.65,.028);
  const arm=coat(wandArm,oval(.14,.306,.146),armPaint,2000,.038,strokeDown);
  arm.rotation.z=-side*1.14;
  arm.position.set(side*.206,.064,.095);
  paw(wandArm,side*.395,.163,.16,.94,tabby);
  const end=[side*.918,.942,.149];
  filament(wandArm,gripMat,[[side*.32,.023,.15],[side*.395,.163,.16],end],.014);
  const spark=group(wandArm,...end);
  root.scale.setScalar(tabby?.926:1);
  return {root,body,head,skirt,legs,holdPaw,wandArm,tail,eyes,happyEyes,spark};
}
