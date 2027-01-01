import * as T from './assets/vendor/three.module.js';

// Build the eye against the same curved cheek and brow as the fur.  The
// two surfaces share topology, so even half-closed lids stay on the face.
export function kittenEye(head,side,tabby,style,surface){
  const button=style==='button';
  const cx=side*(button?.239:.232), cy=button?-.009:.012;
  const width=button?.082:.134, height=button?.096:.136;
  const geometry=new T.PlaneGeometry(2,2,48,28);
  const open=geometry.attributes.position, closed=open.clone();
  function onCheek(array,i,x,y,depth){
    const v=.5+y/1.08;
    const halfWidth=surface(.25,v).x;
    const p=surface(Math.asin(x/halfWidth)/(2*Math.PI),v);
    array.setXYZ(i,x,y,p.z+depth);
  }
  for(let i=0;i<open.count;i++){
    const u=open.getX(i),v=open.getY(i);
    const edge=Math.sqrt(Math.max(0,1-u*u));
    const h=(v<0&&!button?.77:1)*edge*v;
    const x=cx+u*width, y=cy+height*(h-.092*u*side+.043*(1-u*u));
    onCheek(open,i,x,y,.018+.069*edge*edge*(1-v*v));
    onCheek(closed,i,cx+.118*u,cy+.038-.065*u*u+.024*v*edge,.036+.01*edge);
  }
  geometry.setAttribute('smile',closed);
  const uniforms={
    lid:{value:0},look:{value:0},small:{value:button},
    honey:{value:new T.Color(tabby?0x9f583c:0xb76f42)},
    outline:{value:new T.Color(tabby?0x31171b:0x080611)}
  };
  const material=new T.ShaderMaterial({
    side:T.DoubleSide,uniforms,
    vertexShader:`
      attribute vec3 smile;
      uniform float lid;
      varying vec2 pos;
      void main(){
        pos=uv*2.-1.;
        pos.y*=sqrt(max(0.,1.-pos.x*pos.x));
        gl_Position=projectionMatrix*modelViewMatrix*vec4(mix(position,smile,lid),1.);
      }`,
    fragmentShader:`
      varying vec2 pos;
      uniform float lid, look;
      uniform bool small;
      uniform vec3 honey, outline;
      float gleam(vec2 p, vec2 center, float radius){
        float d=length(p-center);
        float blur=clamp(fwidth(d)*.56,.018,.11);
        return 1.-smoothstep(radius-blur,radius+blur,d);
      }
      void main(){
        vec2 p=pos-vec2(look,.085);
        float d=length(p);
        float low=smoothstep(.08,.96,-pos.y);
        vec3 tint=mix(vec3(.008,.004,.008),vec3(.059,.029,.043),smoothstep(.21,.95,pos.y));
        float iris=smoothstep(.59,.88,d)*(1.-smoothstep(.85,1.,length(pos)));
        tint+=honey*(.1+.89*low)*iris*(small?.27:1.);
        tint=mix(tint,outline,smoothstep(.89,.98,length(pos)));
        float light=gleam(p,vec2(-.307,.31),small?.194:.169);
        if(!small){
          light+=gleam(p,vec2(-.031,.45),.071)*.82;
          light+=gleam(p,vec2(.30,-.54),.064)*.57;
        }
        tint=mix(tint,vec3(1.,.962,.90),min(1.,light));
        gl_FragColor=vec4(mix(tint,outline,smoothstep(.09,.79,lid)),1.);
        #include <colorspace_fragment>
      }`
  });
  const eye=new T.Mesh(geometry,material);
  head.add(eye);
  eye.userData.pose=(closure,gaze)=>{
    uniforms.lid.value=style==='smile'?1:closure;
    uniforms.look.value=(tabby?-1:1)*gaze*.144;
  };
  return {eye};
}
