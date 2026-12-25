import {T,random,clamp,mix,PI,TAU,sin,cos,abs,hypot,min,max} from './shape.js'

// World units in metres. The same indexed triangles serve as the walk surface.
const step=(a,b,x)=>{const t=clamp((x-a)/(b-a));return t*t*(3-2*t)}
const rng=random(13094),table=Float32Array.from({length:65536},()=>rng(-1,1))
function n(x,z){
 const i=Math.floor(x),j=Math.floor(z),u=step(0,1,x-i),v=step(0,1,z-j)
 const at=(a,b)=>table[(a&255)+((b&255)<<8)]
 return mix(mix(at(i,j),at(i+1,j),u),mix(at(i,j+1),at(i+1,j+1),u),v)
}
const pads=[
 [-17,-3.48,3.3,2.5],[-23,6.03,2.3,3.4],[-4.86,16.4,3.22,2.43],[24.44,-4,2.42,3.2],
 [23.25,18.18,3.2,2.4],[8,-20,3.3,2.45],[-4.54,-22.12,3.3,2.4],[-20,20.43,3.4,2.5],
 [-16.13,4.21,1.35,1.34],[-17,-.94,2.49,2.18],[-16.8,6.31,5.85,.38],
 [5.94,9.34,2.85,3.15],[5.9,14.27,4.89,.22],[25.5,10.52,3.63,6.72],
 [0,-.6,9.56,7.09],[.18,-11.27,2,5.24],[.18,12,2.06,6.18],
 [0,-11,9.16,2.32],[-7,-9,2.2,3.35],[-21,-15.97,5.64,2.75],
 [-13.4,-10.9,4.25,.62],[0,-17.65,6.44,2.93],
 [13,2,5.6,1.13],[18.56,6.78,3.95,1.99],[16.39,11.64,1.77,3.8]
]
function padFactor(x,z){
 let d=1.2
 for(let i=0;i<pads.length;i++){
   const p=pads[i]
   if(abs(x-p[0])>p[2]+d)continue
   d=min(d,max(abs(x-p[0])-p[2],abs(z-p[1])-p[3]))
   if(d<=0)return 0
 }
 return step(.01,1.2,d)
}
function road(x,z){
 const a=.135*sin(z*1.06)+.19*sin(.4*z+2),b=.12*sin(.58*x)+.10*sin(1.49*x)
 return min(abs(x+14+a),abs(x-22+a),abs(x-.1),abs(z+b-2),abs(z+9.53+b))
}
function sample(x,z,edge){
 const large=n(x*.32,z*.32),patch=n(x*.86+25,z*.86),fine=n(x*2.9,z*2.9+11)
 const d=road(x,z),grass=step(.98,2.23,d+.38*large+.24*patch+.109*fine)
 const dip=1-step(.032,.205,abs(d-.614)),groove=dip*(.69+.29*patch)
 const hill=.119+.091*large+.046*patch+.017*fine
 const shoulder=step(.62,1.62,d)*(1-step(1.62,2.7,d))
 const path=.007+.015*patch+.013*large+.006*fine-.036*groove
 const back=step(9,15,-z)*step(1,3,d)*.19
 const river=abs(x-13)-3.4,bank=1-step(.08,1.19,river)
 const y=(mix(path,hill+back,grass)+shoulder*.038+bank*(.049+.04*patch))*padFactor(x,z)
 return [mix(y,-.46,edge),d,grass,groove,large*.6+patch*.38+.19*fine]
}
const Z=512
function makePatch(start,end,bank){
 const X=Math.ceil((end-start)*8),stride=X+1
 const positions=new Float32Array(stride*(Z+1)*3),info=new Float32Array(stride*(Z+1)*4)
 const indices=new Uint32Array(X*Z*6)
 let k=0
 for(let j=0;j<=Z;j++){
    const z=j/8-32,shore=.045*sin(z*3.14)+.042*n(123,z*1.4)
    for(let i=0;i<=X;i++){
       const x=mix(start,end,i/X),distance=bank<0?end-x:x-start
       const edge=1-step(.02,.281+shore,distance)
       const p=j*stride+i,[y,d,grass,rut,tone]=sample(x,z,edge)
       positions.set([x,y,z],3*p)
       info.set([d,grass,rut,tone],4*p)
       if(i<X&&j<Z){
          indices.set([p,p+stride,p+1,p+stride,p+stride+1,p+1],k);k+=6
       }
    }
 }
 function at(x,z){
   let a=clamp((x-start)/(end-start))*X,b=clamp((z+32)/64)*Z
   let i=min(a|0,X-1),j=min(b|0,Z-1),p=3*(j*stride+i)+1
   const s=stride*3
   a-=i;b-=j
   if(a+b<1)return (1-a-b)*positions[p]+a*positions[p+3]+b*positions[p+s]
   return (a+b-1)*positions[p+3+s]+(1-a)*positions[p+s]+(1-b)*positions[p+3]
 }
 const g=new T.BufferGeometry()
 g.setAttribute('position',new T.BufferAttribute(positions,3))
 g.setAttribute('fields',new T.BufferAttribute(info,4))
 g.setIndex(new T.BufferAttribute(indices,1));g.computeVertexNormals()
 // Share vertices and edge normals. Only draw the grid blocks inside the camera.
 const tiles=[],size=96
 for(let j=0;j<Z;j+=size)for(let i=0;i<X;i+=size){
    const x1=min(X,i+size),z1=min(Z,j+size),row=6*(x1-i)
    const ids=new Uint32Array(row*(z1-j))
    for(let z=j;z<z1;z++){
      const offset=(z*X+i)*6
      ids.set(indices.subarray(offset,offset+row),row*(z-j))
    }
    const tile=new T.BufferGeometry()
    for(const name in g.attributes)tile.setAttribute(name,g.attributes[name])
    tile.setIndex(new T.BufferAttribute(ids,1))
    tile.boundingBox=new T.Box3(new T.Vector3(mix(start,end,i/X),-.5,j/8-32),new T.Vector3(mix(start,end,x1/X),.8,z1/8-32))
    tile.boundingSphere=tile.boundingBox.getBoundingSphere(new T.Sphere())
    tiles.push(tile)
 }
 return {at,tiles}
}
let patches=[]
function terrain(x,z){
 if(!patches.length)return 0
 return patches[x<13?0:1].at(x,z)
}
export function surfaceHeight(x,z){
 // Stay on the dry lip, including the approach to both decks.
 if(paved(x,z))return .017
 return terrain(clampBank(x),z)
}
const clampBank=x=>x<13?min(x,9.6):max(x,16.4)
const uniforms={}
const shadeSize=1536
let contact
export function rootShade(x,z,rx,rz,amount){
 if(!contact)return
 const s=shadeSize/64,u=(x+32)*s-.5,v=(z+32)*s-.5
 rx*=s;rz*=s
 for(let j=max(0,Math.floor(v-rz));j<=min(shadeSize-1,v+rz);j++){
   for(let i=max(0,Math.floor(u-rx));i<=min(shadeSize-1,u+rx);i++){
      const q=max(0,1-((i-u)/rx)**2-((j-v)/rz)**2),k=i+shadeSize*j
      contact[k]=max(86,Math.round(contact[k]*(1-q*q*amount)))
   }
 }
}
export async function prepareLand(){
 await Promise.all(['soil','sod'].map(async name=>{
    const map=await new T.TextureLoader().loadAsync('assets/'+name+'09.jpg')
    map.wrapS=map.wrapT=T.RepeatWrapping;map.anisotropy=4;map.flipY=false
    uniforms[name+'Map']={value:map}
 }))
 const a=new Uint8Array(256*256*4)
 for(let i=0;i<table.length;i++){
   const x=i%256,z=i>>8
   a[i*4]=127+125*table[i]
   a[i*4+1]=127+125*n(x/4+18,z/4)
   a[i*4+2]=127+125*n(x/16,z/16+29)
   a[i*4+3]=127+125*n(x/32+12,z/32+31)
 }
 const noise=new T.DataTexture(a,256,256)
 noise.wrapS=noise.wrapT=T.RepeatWrapping;noise.magFilter=T.LinearFilter;noise.minFilter=T.LinearMipmapLinearFilter
 noise.generateMipmaps=true;noise.needsUpdate=true;uniforms.reliefNoise={value:noise}
}
const shared=`
 uniform sampler2D soilMap,sodMap,reliefNoise,contactMap;
 varying vec3 wLand;
 varying vec4 area;
 vec4 grainAt(vec2 p){return texture2D(reliefNoise,p/256.)-.5;}
 vec3 shadedNormal(vec3 n,vec3 p,float h){
   vec3 X=dFdx(p),Y=dFdy(p),a=cross(Y,n),b=cross(n,X);
   float det=dot(X,a);
   vec3 slope=(dFdx(h)*a+dFdy(h)*b)*sign(det);
   return normalize(n-slope/max(1e-8,abs(det)));
 }
`
const earth=`
 vec2 uv=wLand.xz;
 vec4 a=grainAt(uv*6.2+33.),b=grainAt(uv*22.1),k=grainAt(uv*63.4);
 vec2 twist=(a.zw+.28*a.xy+.075*b.xy)*.125;
 vec3 dust=texture2D(soilMap,(uv+twist)/4.2).rgb;
 vec3 blades=texture2D(sodMap,(uv+.34*twist)/3.25).rgb;
 vec3 grit=texture2D(soilMap,mat2(.8,.6,-.6,.8)*uv*.461).rgb;
 float distanceFromRiver=abs(uv.x-13.)-3.4;
 float bank=1.-smoothstep(.05,1.36,distanceFromRiver+.31*a.z+.24*b.y);
 float ice=smoothstep(17.,20.9,-uv.y-.33*uv.x+1.26*a.w+.83*b.z+.38*k.z);
 float track=area.z*(.88+.29*a.y);
 float turf=smoothstep(.16,.85,area.y+.41*a.x+.26*b.x+.18*k.y+.59*(blades.g-dust.g)+.23*blades.b-.11);
 float dirtTone=.56*dust.r+.22*grit.r+.22*dust.g-.46;
 float dry=.46+.33*area.w+.75*a.w+.35*b.z;
 float beaten=.46*(1.-smoothstep(1.03,1.96,area.x));
 float flecks=smoothstep(.27,.77,dust.b)*(1.-beaten);
 vec3 bare=mix(vec3(.421,.328,.239),vec3(.658,.533,.373),clamp(dry,0.,1.));
 bare=mix(bare,vec3(.497,.469,.397),flecks*.69);
 bare*=1.+dirtTone*1.31*(1.-beaten)+.196*a.x+.108*b.y+.146*k.x;
 bare*=1.-.274*track+.084*smoothstep(.0,.23,area.x);
 float mood=clamp(.47+.38*area.w+.57*b.z+.59*a.z+.37*blades.b-.18,0.,1.);
 vec3 meadow=mix(vec3(.171,.239,.112),vec3(.471,.508,.231),mood);
 meadow=mix(meadow,vec3(.497,.427,.207),clamp(.24+.41*a.z+.37*b.y+.24*k.w-.37*area.y,0.,.64));
 meadow*=.94+1.53*(blades.r-.43)+.28*(blades.g-.42)+.21*a.y+.14*b.x+.08*k.x;
 vec3 base=mix(bare,meadow,turf);
 float drift=.98+.18*a.x+.22*a.y+.19*b.y+.09*(grit.r-.4);
 base=mix(base,vec3(.694,.749,.757)*drift,ice*.94);
 base=mix(base,base*vec3(.77,.83,.8),bank);
 base*=1.-.44*(1.-smoothstep(-.214,.014,wLand.y));
 float gritHeight=(dust.g*.024+grit.g*.009)*(1.-track*.58);
 float relief=mix(gritHeight,blades.g*.042,turf)+.013*turf+.007*b.y+.009*a.x;
 relief=mix(relief,.013*grit.g+.011*b.y+.02*a.x,ice);
 diffuseColor.rgb=pow(max(base,vec3(.02)),vec3(2.2))*texture2D(contactMap,uv/64.+.5).r;
`
function groundMaterial(program){
 const mat=new T.MeshStandardMaterial({roughness:.96})
 mat.customProgramCacheKey=()=>program===earth?'lane09':'square09'
 mat.onBeforeCompile=s=>{
   Object.assign(s.uniforms,uniforms)
   s.vertexShader='varying vec3 wLand; varying vec4 area; attribute vec4 fields;\n'+s.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\n wLand=position;area=fields;')
   s.fragmentShader=shared+s.fragmentShader.replace('#include <color_fragment>','#include <color_fragment>\n'+program)
    .replace('void main() {','#include <shadowmask_pars_fragment>\nvoid main() {')
    .replace('#include <opaque_fragment>','outgoingLight*=mix(vec3(.61,.67,.76),vec3(1.),getShadowMask());\n#include <opaque_fragment>')
    .replace('#include <normal_fragment_maps>','#include <normal_fragment_maps>\n normal=shadedNormal(normal,-vViewPosition,relief);')
 }
 return mat
}

const stone=`
 vec2 uv=wLand.xz;
 vec4 a=grainAt(uv*4.3),b=grainAt(uv*26.),k=grainAt(uv*89.);
 vec3 worn=texture2D(soilMap,uv*.36).rgb;
 float cracks=abs(.36*b.z+.23*b.y+.04*k.y+.055*a.w);
 float scuff=1.-smoothstep(.0,.21,cracks);
 float vein=(1.-smoothstep(.002,.023,cracks))*smoothstep(.18,.34,b.w+.3*k.z);
 float bright=area.x*(1.+.18*a.x+.28*a.z+.19*b.y+.14*k.z+.086*k.x+.42*(worn.r-.5)+.048*scuff);
 float moss=smoothstep(.02,.48,b.z+.43*k.y-.27*a.w-.26*area.y)*.61;
 vec3 rock=mix(vec3(.94,.932,.899),vec3(1.,.954,.838),area.z);
 rock=mix(rock,vec3(.512,.642,.259),moss);
 rock*=bright*(1.-vein*.52);
 rock=mix(rock,vec3(.67,.71,.73),.72*smoothstep(17.,20.9,-uv.y-.33*uv.x+1.26*a.w+.83*b.z+.38*k.z));
 float relief=.008*worn.g+.003*b.x+.007*b.y+.009*b.z-.011*vein;
 diffuseColor.rgb=pow(max(rock,vec3(.015)),vec3(2.2));
`
const yards=[[-9,-5,18,11],[-1.65,-16,3.7,11],[-1.65,6,3.7,12],[-9,-12,4,5],[-23,-17.6,5,4]]
function paved(x,z){
 return yards.some(([l,t,w,h])=>x>l&&x<l+w&&z>t&&z<t+h)
}
function paving(){
 const r=random(14307),pos=[],fields=[],index=[]
 function vertex(x,y,z,t,inside,color){
   pos.push(x,y,z);fields.push(t,inside,color,0)
 }
 function bed(l,t,w,d){
    let q=pos.length/3
    for(const [x,z] of [[l,t],[l,t+d],[l+w,t+d],[l+w,t]])vertex(x,.001,z,.157,0,.6)
    index.push(q,q+1,q+2,q,q+2,q+3)
 }
 function slab(x,z,w,d,mode){
   let cx=x+w*.5,cz=z+d*.5,angle=r(-.009,.009),U=cos(angle),V=sin(angle)
   let f=mode===2?.012:.006,w2=w/2-f,d2=d/2-f
   const hue=r(.09,.94),tone=(mode===1?r(.339,.487):mode===2?r(.45,.55):r(.366,.507))
   const v=r(.008,.022),y=mode===2?r(.048,.058):v,tilt=r(-.002,.002)
   const k=mode===1?.026:.057,chip=()=>r(.004,k)
   const corners=[[-w2,-d2+chip()],[-w2,d2-chip()],[-w2+chip(),d2],[w2-chip(),d2],[w2,d2-chip()],[w2,-d2+chip()],[w2-chip(),-d2],[-w2+chip(),-d2]]
   const q=pos.length/3
   const bevel=mode===1?.012:mode===2?.026:.019
   for(let j=0;j<3;j++)for(let i=0;i<8;i++){
     const a=corners[i],s=j===0?0:j===1?r(.73,1.2)*bevel:bevel*1.86
     const u=a[0]*(1-s/w2),b=a[1]*(1-s/d2)
     const height=j===0?-.006:y+tilt*u-(j===1?r(.0008,.004):0)
     vertex(cx+U*u+V*b,height,cz+U*b-V*u,tone*(j===0?.43:j===1?1.02:r(.89,1.06)),j*.5,hue)
     if(j<2){
        const m=q+8*j+i,n=q+j*8+(i+1)%8
        index.push(m,n,m+8,m+8,n,n+8)
     }else index.push(q+16+i,q+16+(i+1)%8,q+24)
   }
   vertex(cx,y+.001,cz,tone*r(.95,1.039),1,hue)
 }
 function grid(x,z,w,d,width,depth,mode=0){
   const rows=Math.round(d/depth),cols=Math.round(w/width)
   for(let i=0;i<rows;i++){
     const stagger=(i%2===1&&cols>1)?r(.39,.59):0
     let prev=x
     for(let j=0;j<cols+(stagger?1:0);j++){
       const edge=j+1>=cols+(stagger?1:0)?x+w:x+(j+1-stagger+r(-.077,.077))*w/cols
       slab(prev,z+i*d/rows,edge-prev,d/rows,mode)
       prev=edge
     }
   }
 }
 for(const rect of yards)bed(...rect)
 // Village court flags, smaller through-street setts and a narrow raised curb.
 for(const [x,w] of [[-9,7.35],[2.05,6.95]]){
   grid(x,-5,w,5.24,1.06,.745)
   grid(x,3.62,w,2.38,1.04,.777)
   grid(x,.24,w,.21,.94,.21,2)
   grid(x,3.41,w,.21,.94,.21,2)
   grid(x,.45,w,2.96,.54,.35,1)
 }
 grid(-1.65,-16,.22,34,.22,.93,2)
 grid(1.83,-16,.22,34,.22,.93,2)
 grid(-1.43,-16,3.26,34,.491,.34,1)
 grid(-9,-12,4,5,1,.77)
 grid(-23,-17.6,5,4,1,.75)
 const g=new T.BufferGeometry()
 g.setAttribute('position',new T.Float32BufferAttribute(pos,3))
 g.setAttribute('fields',new T.Float32BufferAttribute(fields,4))
 g.setIndex(index);g.computeVertexNormals()
 const m=groundMaterial(stone);m.flatShading=true
 const o=new T.Mesh(g,m);o.name='Courtyard flagstones';o.receiveShadow=true
 return o
}
function scatter(){
 // Shallow stones gather at worn margins. Grass grows in fans and in patches.
 const r=random(41937),P=[],C=[],I=[]
 const put=(x,y,z,c,k)=>{
   P.push(x,y,z);C.push(c.r*k,c.g*k,c.b*k)
 }
 const grass=[0x5a6720,0x6b7a2d,0x839138,0x939036,0x475824,0x526727,0x6a7131,0x9c853c].map(v=>new T.Color(v))
 const gravel=[0x756348,0x948468,0x766854,0x594c40,0x827865,0x987a50,0x6c6757].map(v=>new T.Color(v))
 function stoneAt(x,z,size){
    const y=terrain(x,z)-.006,b=P.length/3
    const c=gravel[r(0,gravel.length)|0],a=r(0,TAU),d=r(.55,.91),h=size*r(.34,.74)
    if(y<-.14)return
    rootShade(x,z,1.77*size,1.68*size,.57)
    for(let i=0;i<6;i++){
      const p=i*TAU/6,dx=size*cos(p),dz=size*d*sin(p),u=dx*cos(a)-dz*sin(a),v=dz*cos(a)+dx*sin(a)
      const s=r(.36,.79)
      put(x+u,y-size*.18,z+v,c,.34);put(x+u*s,y+h*r(.52,.97),z+v*s,c,r(.74,1.18))
      let t=b+i*2,j=b+(i+1)%6*2
      I.push(t,t+1,j,j,t+1,j+1,t+1,b+12,j+1)
    }
    put(x,y+h,z,c,1.15)
 }
 for(let j=0;j<1800;j++){
   const x=r(-28,28),z=r(-22,22),d=road(x,z)
   if(paved(x,z)||abs(x-13)<3.33||d>2.52&&abs(x-13)>4.3)continue
   const edge=step(.65,1.8,d),size=r(.015,.049)+edge*r(.021,.077)
   for(let k=0;k<7;k++){
      let u=x+r(-.32,.32),v=z+r(-.24,.24)
      if(abs(u-13)>3.34&&!paved(u,v))stoneAt(u,v,r(.23,1.02)*size)
   }
 }
 for(let j=0;j<10500;j++){
   const x=r(-28,28),z=r(-22,22),d=road(x,z)
   if(abs(x-13)<3.54||paved(x,z)||x>22&&z>4&&z<15||-z-.33*x>18.4||d<1.17)continue
   const weight=clamp(.33+.43*n(x*1.2,z*1.2)+.45*n(x*3.7,z*3.7)+.27*n(x*.52,z*.52))
   if(weight<.17||d<1.48&&weight<.6)continue
   for(let l=0;l<1+weight*4;l++){
     const u=x+r(-.23,.23),v=z+r(-.21,.21),height=r(.047,.183)*(.49+weight*.91)
     if(paved(u,v))continue
     const y=terrain(u,v)-.011,a=r(0,TAU),c=grass[r(0,grass.length)|0]
     for(let i=0;i<8;i++){
       const b=P.length/3,angle=a+i*2.4,w=r(.005,.019),h=r(.54,1.33)*height,d=r(.19,.87)*h
       const X=cos(angle),Z=sin(angle),px=u+.019*X,pz=v+.019*Z
       put(px+w*Z,y,pz-w*X,c,.29);put(px-w*Z,y,pz+w*X,c,.38)
       put(px+d*X+.037,y+h,pz+d*Z,c,r(1,1.87))
       I.push(b,b+1,b+2)
     }
   }
 }
 const g=new T.BufferGeometry()
 g.setAttribute('position',new T.Float32BufferAttribute(P,3));g.setAttribute('color',new T.Float32BufferAttribute(C,3));g.setIndex(I)
 g.computeVertexNormals()
 const m=new T.MeshPhongMaterial({side:T.DoubleSide,vertexColors:true,flatShading:true,shininess:4,specular:0x060604})
 const o=new T.Mesh(g,m);o.receiveShadow=true;o.castShadow=true;o.name='Roadside gravel and sedge'
 return o
}
export function landscape(all){
 contact=new Uint8Array(shadeSize*shadeSize).fill(255)
 const map=new T.DataTexture(contact,shadeSize,shadeSize,T.RedFormat)
 map.magFilter=T.LinearFilter;map.minFilter=T.LinearMipmapLinearFilter;map.generateMipmaps=true;map.needsUpdate=true
 uniforms.contactMap={value:map}
 patches=[makePatch(-32,9.955,-1),makePatch(16.045,32,1)]
 const mat=groundMaterial(earth)
 for(const patch of patches)for(const tile of patch.tiles){
    const o=new T.Mesh(tile,mat)
    o.name='Meadow and cart tracks';o.receiveShadow=true
    all.add(o)
 }
 all.add(paving(),scatter())
}

export function river(clock){
 const mat=new T.MeshPhongMaterial({color:0xffffff,shininess:71,specular:0x324b45})
 mat.onBeforeCompile=s=>{
    Object.assign(s.uniforms,uniforms,{elapsed:clock})
    s.vertexShader='varying vec2 riv;uniform float elapsed;\n'+s.vertexShader.replace('#include <begin_vertex>',`#include <begin_vertex>
      riv=vec2(position.x,-position.y);
      transformed.z+=.017*sin(riv.x*3.-riv.y*2.+elapsed*1.42)+.011*sin(-riv.y*4.+elapsed*2.913+riv.x*1.318);`)
    const header=`varying vec2 riv;
      uniform float elapsed;
      uniform sampler2D reliefNoise,soilMap,contactMap;
      vec4 ripple(vec2 p){return texture2D(reliefNoise,p/256.)-.5;}
    `
    s.fragmentShader=header+s.fragmentShader.replace('#include <color_fragment>',`#include <color_fragment>
      vec2 p=riv;
      float t=elapsed;
      vec4 a=ripple(p*vec2(3.31,5.7)-vec2(.011,.39)*t);
      vec4 b=ripple(p*vec2(8.32,17.6)+a.yz*1.41-vec2(-.34,2.16)*t);
      vec4 f=ripple(p*vec2(23.,53.)+b.yz*1.4-vec2(.86,4.98)*t);
      vec4 e=ripple(p.yx*vec2(21.7,8.34)+a.xy*.63-vec2(3.46,-.31)*t);
      float r=.44*b.y+.32*b.x+.22*f.y+.28*e.z+.22*a.x;
      float bank=smoothstep(1.67,3.4,abs(p.x)+.28*a.y+.077*b.x);
      vec2 world=p+vec2(13.,0.);
      vec3 gravel=texture2D(soilMap,(world+vec2(r,b.x)*.12)/3.8).rgb;
      float wake=length(vec2(p.x*.48,(p.y+14.41)*.88));
      float churn=1.-smoothstep(.47,1.54,wake+.26*b.y+.067*f.r);
      float line=smoothstep(.25,.58,r+.27*f.x);
      float crest=sin(21.*p.y-4.6*t+3.*a.z+1.7*b.y+.93*f.y);
      vec3 jade=mix(vec3(.103,.257,.245),vec3(.208,.402,.342),.55+.46*a.w+.23*b.z);
      vec3 bed=mix(vec3(.164,.287,.222),vec3(.495,.524,.338),gravel.r);
      vec3 base=mix(jade,bed,bank*.89);
      base+=vec3(.085,.144,.161)*(.62+.34*a.y+.39*a.z+.5*b.z+1.34*r);
      base+=(.058*r+.026*f.x+.018*crest);
      float contact=texture2D(contactMap,world/64.+.5).r;
      base*=mix(.64,1.,contact);
      float foam=smoothstep(.27,.93,churn+.59*b.x+.45*f.x+.33*e.y);
      foam+=.61*smoothstep(.67,1.21,(1.-contact)*.95+line*.42+.21*crest+.26*b.y);
      base=mix(base,vec3(.772,.871,.811),min(.96,foam));
      base+=vec3(.31,.39,.38)*line*(.35+.65*max(0.,crest));
      float relief=r*.023+crest*.0016+f.x*.0032+a.z*.043+churn*(b.x*.022+f.y*.021);
      diffuseColor.rgb=pow(max(base,vec3(.021)),vec3(2.2));`)
      .replace('#include <normal_fragment_maps>','#include <normal_fragment_maps>\n normal=shadedNormal(normal,-vViewPosition,relief);')
      .replace('void main() {',shared.slice(shared.indexOf('vec3 shadedNormal'))+'\nvoid main() {')
 }
 const water=new T.Mesh(new T.PlaneGeometry(6.91,64,42,188),mat)
 water.position.set(13,-.217,0);water.rotation.x=-PI/2;water.receiveShadow=true;water.name='River current'
 return water
}
