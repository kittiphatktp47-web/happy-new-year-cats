import * as T from './assets/vendor/three.module.js';

const {sin,cos,PI} = Math;
const rootMaterial = new T.MeshStandardMaterial({vertexColors:true,roughness:1,side:T.DoubleSide});

// Fur follows each moving mesh. Light the strands by their skin normal so
// adjacent hairs share a soft highlight even where their tips fan apart.
const hairMaterial = new T.ShaderMaterial({
  side:T.DoubleSide,
  vertexColors:true,
  vertexShader:`
    varying vec3 shade;
    void main(){
      vec3 n = normalize(normalMatrix * normal);
      float edge = pow(1.0 - abs(n.z), 2.3);
      float key = max(0.0,dot(n,normalize(vec3(-.5,.65,.8))));
      float rim = max(0.0,dot(n,normalize(vec3(.65,.75,-.5))));
      float warm = max(0.0,dot(n,normalize(vec3(-.9,.4,-.35))));
      shade = color*(vec3(.51,.41,.46)+n.y*.17+key*vec3(.99,.93,.78));
      shade += (color+.067)*rim*vec3(1.5,1.03,1.29);
      shade += edge*(vec3(.11,.064,.11) + warm*vec3(.5,.28,.13));
      gl_Position = projectionMatrix*modelViewMatrix*vec4(position,1.0);
    }`,
  fragmentShader:`
    varying vec3 shade;
    void main(){
      gl_FragColor = vec4(shade,1.0);
      #include <tonemapping_fragment>
      #include <colorspace_fragment>
    }`
});

let seed = 71;
function random() {
  seed = Math.imul(1664525,seed) + 1013904223 | 0;
  return (seed >>> 0) / 4294967296;
}

export function coat(parent, shape, paint, count, length, groom, cols=44, rows=30) {
  const skin = new T.BufferGeometry();
  const vertices=[], colors=[], indices=[];
  for(let j=0;j<=rows;j++) {
    for(let i=0;i<=cols;i++) {
      const u=i/cols, v=j/rows;
      const point=shape(u,v);
      vertices.push(point.x,point.y,point.z);
      const c=paint(point,u,v);
      colors.push(c.r,c.g,c.b);
      if(i<cols && j<rows) {
        const a=j*(cols+1)+i, b=a+cols+1;
        indices.push(a,a+1,b,b,a+1,b+1);
      }
    }
  }
  skin.setAttribute('position',new T.Float32BufferAttribute(vertices,3));
  skin.setAttribute('color',new T.Float32BufferAttribute(colors,3));
  skin.setIndex(indices);
  skin.computeVertexNormals();
  const base=new T.Mesh(skin,rootMaterial);
  parent.add(base);
  if(!count) return base;

  const pos=new Float32Array(count*9);
  const normals=new Float32Array(count*9);
  const tints=new Float32Array(count*9);
  const normal=new T.Vector3(), across=new T.Vector3(), direction=new T.Vector3();
  const attr=skin.getAttribute('normal');
  const sampleNormal=new T.Vector3();
  const strands=new T.BufferGeometry();
  for(let i=0; i<count; i++) {
    const u=random(), v=random();
    const point=shape(u,v);
    const column=Math.floor(u*cols), row=Math.floor(v*rows);
    const start=row*(cols+1)+column;
    const du=u*cols-column, dv=v*rows-row;
    normal.set(0,0,0);
    for(let y=0;y<2;y++){
      for(let x=0;x<2;x++){
        sampleNormal.fromBufferAttribute(attr,start+x+y*(cols+1));
        normal.addScaledVector(sampleNormal,(x?du:1-du)*(y?dv:1-dv));
      }
    }
    normal.normalize();
    direction.set(random()-.5,random()-.5,random()-.5).multiplyScalar(.4);
    const flow=groom(point,u,v);
    direction.add(flow).addScaledVector(normal,.55).normalize();
    const size=(typeof length==="function" ? length(point) : length)*(.50+random()*.8);
    const thickness=.0037+size*.035;
    across.crossVectors(direction,normal).normalize().multiplyScalar(thickness);
    const c=paint(point,u,v);
    const value=.65+random()*.69;
    for(let k=0;k<3;k++) {
      const offset=i*9+k*3;
      const width=k===0?-1:k===1?1:0;
      const height=k===2?size:0;
      pos[offset]=point.x+across.x*width+direction.x*height;
      pos[offset+1]=point.y+across.y*width+direction.y*height;
      pos[offset+2]=point.z+across.z*width+direction.z*height;
      normal.toArray(normals,offset);
      const shine=value*(k===2?1.43:.79);
      tints[offset]=c.r*shine;
      tints[offset+1]=c.g*shine;
      tints[offset+2]=c.b*shine;
    }
  }
  strands.setAttribute('position',new T.BufferAttribute(pos,3));
  strands.setAttribute('normal',new T.BufferAttribute(normals,3));
  strands.setAttribute('color',new T.BufferAttribute(tints,3));
  base.add(new T.Mesh(strands,hairMaterial));
  return base;
}

export function oval(rx,ry,rz) {
  return (u,v)=>{
    const a=u*2*PI, h=v*2-1, ring=Math.sqrt(1-h*h);
    return new T.Vector3(rx*sin(a)*ring,ry*h,rz*cos(a)*ring);
  };
}
