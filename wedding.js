import * as T from './assets/vendor/three.module.js';

const {sin,cos,PI,sqrt}=Math;
const silk=(color,roughness=.55,metalness=.02)=>new T.MeshStandardMaterial({color,roughness,metalness,side:T.DoubleSide});
const ivory=silk(0xfff5e4),pink=silk(0xfa809d),petal=silk(0xffc7d0),pearl=silk(0xfff7ee,.2,.19);
const jacket=silk(0x15182c),satin=silk(0x35354f,.29,.19),gold=silk(0xffbe58,.27,.45),wine=silk(0x8c1539,.41);
const tulle=Object.assign(silk(0xfff6f4),{transparent:true,opacity:.42,depthWrite:false});
const ball=new T.SphereGeometry(1,16,12);

function attach(parent,obj,x=0,y=0,z=0){
  parent.add(obj);
  obj.position.set(x,y,z);
  return obj;
}
function bead(parent,mat,x,y,z,w,h=w,d=w){
  const m=attach(parent,new T.Mesh(ball,mat),x,y,z);
  m.scale.set(w,h,d);
  return m;
}
// Tailor the fabric around a series of rings. v runs from hem to neck.
function fabric(parent,mat,point,steps=80,rows=15){
  const geom=new T.PlaneGeometry(1,1,steps,rows);
  const pos=geom.attributes.position;
  for(let j=0;j<=rows;j++)for(let i=0;i<=steps;i++){
    pos.setXYZ(j*(steps+1)+i,...point(i/steps,j/rows));
  }
  geom.computeVertexNormals();
  return attach(parent,new T.Mesh(geom,mat));
}
function piping(parent,mat,radius,line){
  const points=Array.from({length:97},(_,i)=>new T.Vector3(...line(i/96)));
  const curve=new T.CatmullRomCurve3(points);
  attach(parent,new T.Mesh(new T.TubeGeometry(curve,124,radius,6,false),mat));
}
function bloom(parent,x,y,z,size,mat){
  const blossom=attach(parent,new T.Group(),x,y,z);
  blossom.scale.setScalar(size);
  for(let i=0;i<5;i++){
    const a=i*2*PI/5;
    bead(blossom,mat,.50*sin(a),.50*cos(a),0,.385,.535,.276).rotation.z=-a;
  }
  bead(blossom,gold,0,0,.26,.283);
  return blossom;
}
function bow(parent,y,z,size,mat){
  const knot=attach(parent,new T.Group(),0,y,z);
  knot.scale.setScalar(size);
  for(const s of [-1,1]){
    bead(knot,mat,s*.114,0,0,.125,.09,.062).rotation.z=s*.26;
    bead(knot,mat,s*.133,.033,.045,.083,.03,.025).rotation.z=s*.3;
  }
  bead(knot,mat,0,0,.024,.067,.067,.056);
  bead(knot,gold,0,0,.078,.023);
}

function groom(body,head){
  const suit=(u,v)=>{
    const a=u*2*PI;
    const r=.44+.036*sin(v*PI)-.025*v;
    return [r*sin(a),.373+v*.773+.085*(1-v)**4*Math.max(0,cos(a))**23,(r-.04)*cos(a)];
  };
  fabric(body,jacket,suit);
  piping(body,satin,.011,t=>suit(t,0));
  // Dressed shirt and two satin lapels follow the curve of the jacket.
  const front=(x,y,extra)=>[x,y,.435*sqrt(Math.max(.02,1-(x/.47)**2))+extra];
  fabric(body,ivory,(u,v)=>front((u-.5)*.56*v,.512+.609*v,.008),20,8);
  for(const s of [-1,1]){
    const lapel=(u,v)=>front(s*(.234*v+u*(.052+.088*sin(PI*v))),.47+.665*v+.07*u,.029);
    fabric(body,satin,lapel,12,16);
    piping(body,jacket,.009,t=>lapel(1,t));
    fabric(body,ivory,(u,v)=>front(s*(.141+.126*v+(u-.5)*v*.182),.842+.264*v,.055),10,6);
  }
  bow(body,.944,.513,.94,wine);
  for(const y of [.586,.708,.82])bead(body,gold,0,y,.457,.025,.025,.017);
  bloom(body,.30,.827,.377,.069,petal).rotation.y=.49;
  const hat=attach(head,new T.Group(),-.104,.564,.045);
  hat.rotation.z=.205;
  for(const [rt,rb,h,y,m] of [[.31,.309,.036,0,jacket],[.224,.205,.254,.132,jacket],[.214,.211,.063,.062,wine],[.227,.228,.024,.264,satin]]){
    attach(hat,new T.Mesh(new T.CylinderGeometry(rt,rb,h,48),m),0,y);
  }
  bead(hat,gold,0,.069,.215,.032,.032,.015);
}

function bride(body,head){
  const skirt=attach(body,new T.Group(),0,.769,0);
  const gown=(u,v)=>{
    const a=2*PI*u;
    const r=.446+(.194+.048*cos(14*a))*(1-v)**1.27;
    return [r*sin(a),-.459*(1-v)+.023*cos(14*a)*(1-v)**3,(r-.065)*cos(a)];
  };
  fabric(skirt,ivory,gown,112);
  piping(skirt,pearl,.021,t=>gown(t,0));
  piping(skirt,petal,.009,t=>gown(t,.105));
  fabric(body,ivory,(u,v)=>{
    const a=2*PI*u;
    return [.443*sin(a),.734+.398*v-.084*v*Math.max(0,cos(a))**23,.4*cos(a)];
  });
  fabric(body,petal,(u,v)=>[.466*sin(2*PI*u),.699+.086*v,.408*cos(2*PI*u)],64,3);
  bow(body,.74,.424,.78,pink);
  for(let i=-6;i<=6;i++){
    const a=i*.157;
    bead(body,pearl,.456*sin(a),.904+.141*a*a,.418*cos(a),.033);
  }
  // A translucent flared veil hangs behind the face and follows the head.
  const veil=(u,v)=>{
    const a=(u-.5)*PI*1.08;
    const r=.766-.488*v**3+.029*sin(23*a);
    return [r*sin(a),-1.014+1.55*v+.03*cos(16*a)*(1-v),-.136-.25*v-r*.78*cos(a)];
  };
  fabric(head,tulle,veil,96,24);
  piping(head,ivory,.012,u=>veil(u,0));
  for(const s of [0,1])piping(head,pearl,.012,v=>veil(s,v));
  for(let i=-3;i<=3;i++){
    const x=i*.12;
    const b=bloom(head,x,.581-x*x*.87,.326-.26*x*x,i===0?.138:i%2?.104:.089,i%2?ivory:i===0?pink:petal);
    b.rotation.set(-.12,x*.86,i*.65);
  }
  return skirt;
}

// Batch the static pearls and petals so phone GPUs draw them once per finish.
function batch(root){
  root.updateWorldMatrix(true,true);
  const inverse=root.matrixWorld.clone().invert();
  const sets=new Map();
  root.traverse(obj=>{
    if(obj.geometry!==ball) return;
    if(!sets.has(obj.material))sets.set(obj.material,[]);
    sets.get(obj.material).push(obj);
  });
  for(const [mat,items] of sets){
    const instanced=new T.InstancedMesh(ball,mat,items.length);
    items.forEach((item,i)=>{
      instanced.setMatrixAt(i,new T.Matrix4().multiplyMatrices(inverse,item.matrixWorld));
      item.removeFromParent();
    });
    root.add(instanced);
  }
}
export function dress(body,head,tabby){
  const clothes=attach(body,new T.Group()), accessories=attach(head,new T.Group());
  const skirt=tabby?bride(clothes,accessories):groom(clothes,accessories);
  batch(clothes);
  batch(accessories);
  return skirt;
}
