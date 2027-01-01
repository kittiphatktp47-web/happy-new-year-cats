import * as T from './assets/vendor/three.module.js';

function puff(){
  const g=new T.SphereGeometry(1,64,48);
  const pos=g.attributes.position;
  for(let i=0;i<pos.count;i++){
    const x=pos.getX(i),y=pos.getY(i),z=pos.getZ(i);
    // A rounded cushion, cleft above and tapered towards the bottom.
    const r=Math.abs(x);
    const notch=.42*Math.exp(-r*r*15)*Math.max(y,0)**3;
    const tip=.17*Math.exp(-r*r*12)*Math.max(-y,0)**3;
    pos.setXYZ(i,.225*x*(.94+.31*y),.18*(y+.31*r-notch-tip+.05),.132*z*(.94+.2*y));
  }
  g.computeVertexNormals();
  return g;
}

const glass=new T.ShaderMaterial({
  vertexShader:`
    varying vec3 n;
    varying vec3 local;
    void main(){
      n=normalMatrix*normal;
      local=position;
      gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);
    }`,
  fragmentShader:`
    varying vec3 n;
    varying vec3 local;
    float spec(vec3 v,vec3 l,float p){
      return pow(max(0.,dot(v,normalize(l))),p);
    }
    void main(){
      vec3 v=normalize(n);
      float rim=pow(1.-abs(v.z),2.);
      vec3 rose=mix(vec3(.65,.009,.082),vec3(1.,.34,.51),smoothstep(-.12,.14,local.y));
      rose+=vec3(.7,.24,.17)*spec(v,vec3(.25,-.75,.43),4.);
      rose+=vec3(1.,.75,.56)*rim;
      rose+=vec3(1.,.9,.8)*(1.6*spec(v,vec3(-.43,.52,.69),48.)+
                            .75*spec(v,vec3(.42,.57,.57),86.));
      gl_FragColor=vec4(rose,1.);
      #include <colorspace_fragment>
    }`
});
const cushion=puff();
const star=new T.Shape();
star.moveTo(0,.083);
for(let i=0;i<4;i++){
  const a=(i+1)*Math.PI/2;
  star.quadraticCurveTo(0,0,.083*Math.sin(a),.083*Math.cos(a));
}
const glitter=new T.ShapeGeometry(star);
const shine=new T.MeshBasicMaterial({color:0xfff0be,toneMapped:false,side:T.DoubleSide});
export function heartMesh(){
  const obj=new T.Mesh(cushion,glass);
  for(const sign of [-1,1]){
    const fleck=new T.Mesh(glitter,shine);
    fleck.position.set(sign*.243,sign*.095,.043);
    obj.add(fleck);
  }
  return obj;
}

export function floatHearts(hearts,time){
  hearts.forEach((heart,i)=>{
    const age=time-i*.54;
    heart.visible=age>=0 && age<2.5;
    if(!heart.visible)return;
    const side=[0,-1,1][i];
    const appear=T.MathUtils.smoothstep(age,0,.44);
    const fade=1-T.MathUtils.smoothstep(age,1.63,2.5);
    heart.position.set(side*(.235+.174*appear)+.035*Math.sin(age*3+i),2.56+age*.106+(i===1?.033:0),.31);
    heart.rotation.y=.31*Math.sin(age*2.4+i);
    heart.rotation.z=-side*.25+.11*Math.sin(age*2.8);
    heart.scale.setScalar((side?.53:.86)*appear*fade*(1+.052*Math.sin(7*age)));
    heart.children.forEach((star,j)=>{
      star.scale.setScalar(.25+.71*Math.sin(age*4+j*1.9)**4);
      star.rotation.z=age*.36;
    });
  });
}
