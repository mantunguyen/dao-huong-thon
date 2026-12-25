import * as T from './vendor/three.module.min.js'
export {T}
export const {PI,sin,cos,abs,pow,sqrt,min,max,atan2,hypot}=Math,TAU=2*PI, V=(...a)=>new T.Vector3(...a)
export const mix=(a,b,t)=>a+(b-a)*t, clamp=(x,a=0,b=1)=>max(a,min(b,x))
export function random(seed=17){return (a=0,b=1)=>{seed=(Math.imul(1664525,seed)+1013904223)>>>0;return a+(b-a)*seed/4294967296}}
export const col=(hex,t=1)=>new T.Color(hex).multiplyScalar(t)
const colors=new Map()
function tint(c){if(c?.isColor)return c;if(!colors.has(c))colors.set(c,new T.Color(c));return colors.get(c)}
// Four bands of tileable value noise. R is broad mottling, G is grain, B is grit.
let shared
export function surface(){
 if(shared)return shared
 const n=512,a=new Uint8Array(n*n*4),rnd=random(97)
 const noise=k=>{
   const grid=Float32Array.from({length:k*k},()=>rnd(-1,1)),at=(x,y)=>grid[(x%k)+(y%k)*k]
   return (i,j)=>{const u=k*i/n,v=k*j/n,x=u|0,y=v|0,p=u-x,q=v-y;
    return mix(mix(at(x,y),at(x+1,y),p),mix(at(x,y+1),at(x+1,y+1),p),q)}
 }
 const bands=[4,8,16,32,64,128,256].map(noise)
 for(let j=0,k=0;j<n;j++)for(let i=0;i<n;i++){
   let [u,v,w,x,y,z,h]=bands.map(f=>f(i,j))
   a[k++]=127+u*51+v*34+w*23+x*18;a[k++]=127+w*26+x*26+y*28+z*24+h*21;a[k++]=rnd(0,255);a[k++]=255
 }
 const tex=new T.DataTexture(a,n,n)
 tex.wrapS=tex.wrapT=T.RepeatWrapping;tex.generateMipmaps=true;tex.minFilter=T.LinearMipmapLinearFilter;tex.magFilter=T.LinearFilter;tex.needsUpdate=true
 const mat=new T.MeshPhongMaterial({vertexColors:true,side:T.DoubleSide,shininess:10,specular:0x0c0c0b})
 mat.onBeforeCompile=s=>{
  s.uniforms.grain={value:tex}
  s.vertexShader='attribute float finish;varying vec3 pLocal;varying float kind;\n'+s.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\npLocal=position;kind=finish;')
  s.fragmentShader='uniform sampler2D grain;varying vec3 pLocal;varying float kind;\n'+s.fragmentShader.replace('#include <color_fragment>',`#include <color_fragment>
  vec2 p=pLocal.xy+vec2(.71,-.83)*pLocal.z;
  p+=.05*sin(p*3.2);
  vec3 grit=texture2D(grain,p*.62).rgb-.5;
  vec3 pores=texture2D(grain,p*1.95+grit.xy*.05).rgb-.5;
  float m=dot(grit,vec3(.69,.62,.39))+dot(pores,vec3(.32,.185,.11));
  if(kind>.5 && kind<1.5){
    vec2 uv=vec2(pLocal.x+pLocal.z*.82,pLocal.y*.18+pLocal.z*.04);
    float w=texture2D(grain,uv+grit.xx*.016).g;
    m+=1.37*(w-.5)+.115*sin(154.*uv.x+grit.r*31.)+.26*grit.b;
    float silver=smoothstep(-.14,.34,grit.r+pores.r+grit.b*.25);
    diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.128,.123,.109),.44*silver+.09);
    float wear=smoothstep(.11,.43,grit.r+pores.g*.24);
    diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.31,.27,.204),wear*.255);
  }
  if(kind>1.5 && kind<2.5){
   m+=.53*grit.b+.75*grit.r+.76*pores.g;
   vec3 fleck=texture2D(grain,p*3.9+grit.yx*.1).rgb;
   vec3 vein=texture2D(grain,vec2(p.x*.75,p.y*1.2)+grit.rr*.18+pores.rr*.07).rgb-.5;
   m-=.38*(1.-smoothstep(.0,.024,abs(vein.r+.066*vein.g)));
   m+=.47*(fleck.g-.5)+.25*(vein.g+pores.r);
   diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.13,.15,.155),.08);
   diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.07,.089,.04),.42*smoothstep(.21,.5,grit.r-pores.g*.41));
  }
  if(kind>2.5 && kind<3.5)m*=.47;
  if(kind>3.5&&kind<4.5)m*=.09;
  if(kind>4.5){
    float v=texture2D(grain,p*.33+grit.rr*.19+pores.rg*.069).r;
    float a=smoothstep(.48,.7,v+.21*grit.g+.19*grit.b);
    m+=.67*pores.r+.42*grit.b+.36*grit.g+.64*pores.g;
    m-=.54*(1.-smoothstep(.002,.031,abs(v-.39)));
    diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.076,.091,.03),.81*a);
    diffuseColor.rgb*=vec3(.86,.97,1.);
  }
  diffuseColor.rgb*=clamp(1.+m,.18,2.06);`)
 }
 shared=mat;return mat
}
// Reusable indexed solids. Each swept cross-section follows the spine in 3D.
export class Model{
 constructor(seed=1){this.r=random(seed);this.pos=[];this.idx=[];this.rgb=[];this.types=[];this.kind=0;this.matrix=new T.Matrix4()}
 at(x,y,z,yaw,fn,roll=0,pitch=0){
   const old=this.matrix
   this.matrix=old.clone().multiply(new T.Matrix4().makeRotationFromEuler(new T.Euler(pitch,yaw,roll,'YXZ')).setPosition(x,y,z))
   fn(this);this.matrix=old
 }
 vertex(v,c,t=1){
   const p=v.isVector3?v:V(...v),a=tint(c);p.applyMatrix4(this.matrix)
   this.pos.push(p.x,p.y,p.z);this.rgb.push(a.r*t,a.g*t,a.b*t);this.types.push(this.kind);return this.types.length-1
 }
 face(c,pts,t=1){
   const s=this.types.length;for(const v of pts)this.vertex(v,c,Array.isArray(t)?t[ this.types.length-s ]:t)
   for(let j=1;j<pts.length-1;j++)this.idx.push(s,s+j,s+j+1)
 }
 // Surface patch wound around the grid. Can be periodic in the first axis.
 grid(c,u,v,point,wrap=false){
   const start=this.types.length,n=u+(wrap?0:1)
   for(let j=0;j<=v;j++)for(let i=0;i<n;i++){
     const [x,y,z,t=1,cc=c]=point(i/u,j/v,i,j)
     const k=this.vertex([x,y,z],cc,t)
     if(j>0&&i<u){
       const next=(i+1===n)?k+1-n:k+1
       this.idx.push(k-n,k,next-n,k,next,next-n)
     }
   }
 }
 box(c,x,y,z,w,h,d,yaw=0,roll=0,pitch=0){
   if(yaw||roll||pitch)return this.at(x,y,z,yaw,()=>this.box(c,0,0,0,w,h,d),roll,pitch)
   let a=w/2,b=h/2,f=d/2
   const p=[[x-a,y-b,z-f],[x+a,y-b,z-f],[x+a,y-b,z+f],[x-a,y-b,z+f],[x-a,y+b,z-f],[x+a,y+b,z-f],[x+a,y+b,z+f],[x-a,y+b,z+f]]
   for(const [q,t] of [[[0,1,2,3],.64],[[7,6,5,4],1.05],[[3,2,6,7],1],[[1,0,4,5],.95],[[2,1,5,6],.92],[[0,3,7,4],.98]])this.face(c,q.map(i=>p[i]),t)
 }
 beam(c,a,b,w,d=w){
   const v=V(...b).sub(V(...a)),h=v.length(),p=v.clone().multiplyScalar(.5).add(V(...a))
   const old=this.matrix;this.matrix=old.clone().multiply(new T.Matrix4().makeRotationFromQuaternion(new T.Quaternion().setFromUnitVectors(V(0,1,0),v.normalize())).setPosition(p))
   this.box(c,0,0,0,w,h,d);this.matrix=old
 }
 tube(c,points,r,n=8,caps=true){
   const pts=points.map(v=>V(...v)),d=pts.length-1
   let side=V(0,0,1),a,b
   const start=this.types.length
   for(let j=0;j<=d;j++){
     const dir=pts[min(j+1,d)].clone().sub(pts[max(j-1,0)]).normalize()
     if(abs(dir.dot(side))>.99)side=abs(dir.x)<.97?V(1,0,0):V(0,1,0)
     a=V().crossVectors(dir,side).normalize();b=V().crossVectors(a,dir).normalize();side=b
     const w=Array.isArray(r)?r[j]:r
     for(let i=0;i<n;i++){
       const t=i*TAU/n,p=pts[j].clone().addScaledVector(a,w*cos(t)).addScaledVector(b,w*sin(t)),k=this.vertex(p,c,.96+.06*sin(t))
       if(j){const h=i===n-1?k-n+1:k+1;this.idx.push(k-n,k,h-n,k,h,h-n)}
     }
   }
   if(caps)for(let i=1;i<n-1;i++){let e=start+n*d;this.idx.push(start,start+i,start+i+1,e,e+i+1,e+i)}
 }
 rod(c,a,b,w,n=8,w2=w){this.tube(c,[a,b],[w,w2],n)}
 lathe(c,x,y,z,profile,n=16){
   this.grid(c,n,profile.length-1,(u,v,i,j)=>{
    const [h,w,d=w,dx=0,dz=0,t=1]=profile[j]
    return [x+dx+w*cos(u*TAU),y+h,z+dz+d*sin(u*TAU),t]
   },true)
 }
 oval(c,x,y,z,w,h=w,d=w,roll=0,n=12,k=7){
   if(roll)return this.at(x,y,z,0,()=>this.oval(c,0,0,0,w,h,d,0,n,k),roll)
   this.grid(c,n,k,(u,v)=>[x+w*cos(u*TAU)*sin(v*PI),y-h*cos(v*PI),z+d*sin(u*TAU)*sin(v*PI),.78+v*.32],true)
 }
 ring(c,x,y,z,w,h,r,n=24,d=0){
   this.tube(c,Array.from({length:n+1},(_,i)=>[x+w*cos(i*TAU/n),y+h*sin(i*TAU/n),z+d*sin(i*TAU/n)]),r,6,false)
 }
 mesh(label){
   let g=new T.BufferGeometry()
   for(let [name,array,size] of [['position',this.pos,3],['color',this.rgb,3],['finish',this.types,1]])g.setAttribute(name,new T.Float32BufferAttribute(array,size))
   g.setIndex(this.idx);g.computeVertexNormals();occlusion(g);g.computeBoundingBox();g.computeBoundingSphere()
   const mesh=new T.Mesh(g,surface());mesh.castShadow=mesh.receiveShadow=true;mesh.name=label;return mesh
 }
}
export const wood=0x795234,dark=0x422d22,light=0xb78a54,iron=0x484946,brass=0xc19952,stone=0x918c7d,slate=0x515451,red=0x852a21,gold=0xedb54d,ink=0x222124,cream=0xe1cca0,teal=0x28585a
export function oct(m,c,x,y,z,w,h,d,cut=.1){
 let ring=[[-w/2+cut,-d/2],[w/2-cut,-d/2],[w/2,-d/2+cut],[w/2,d/2-cut],[w/2-cut,d/2],[-w/2+cut,d/2],[-w/2,d/2-cut],[-w/2,-d/2+cut]]
 let loop=(t,s=1)=>ring.map(([u,v])=>[x+u*s,y+t*h,z+v*s])
 let a=loop(-.5,.986),b=loop(-.35),p=loop(.35),q=loop(.5,.98)
 for(let [lo,hi,t] of [[a,b,.68],[b,p,.92],[p,q,1.18]])for(let i=0;i<8;i++){let j=(i+1)%8;m.face(c,[lo[i],hi[i],hi[j],lo[j]],t*m.r(.91,1.04))}
 m.face(c,q.reverse());m.face(c,a,.68)
}

// Estimate sky visibility on each reusable asset. Depth samples are from the
// generated triangles themselves. No source pixels are projected onto a mesh.
function occlusion(g){
 const {position:p,color:c}=g.attributes,index=g.index.array,n=p.count,a=p.array
 if(!n||n<60)return
 const x=new Float32Array(n),y=new Float32Array(n),z=new Float32Array(n),N=96
 const shade=new Float32Array(n),depth=new Float32Array(N*N)
 g.computeBoundingSphere()
 const scale=N*.48/g.boundingSphere.radius
 const center=g.boundingSphere.center
 for(let k=0;k<7;k++){
   const t=k*2.399,h=k===6?.99:.3+.22*(k%3),r=sqrt(1-h*h),u=sin(t),v=cos(t)
   depth.fill(-999)
   for(let i=0;i<n;i++){
     const X=(a[i*3]-center.x)*scale,Y=(a[i*3+1]-center.y)*scale,Z=(a[i*3+2]-center.z)*scale,q=u*X+v*Z
     x[i]=N*.5+v*X-u*Z;y[i]=N*.5+r*Y-h*q;z[i]=h*Y+r*q
   }
   for(let j=0;j<index.length;j+=3){
     const l=index[j],b=index[j+1],d=index[j+2],x0=x[l],y0=y[l],x1=x[b],y1=y[b],x2=x[d],y2=y[d]
     const ax=x1-x0,ay=y1-y0,bx=x2-x0,by=y2-y0,det=ax*by-ay*bx
     if(abs(det)<.04)continue
     let mx=max(x0,x1,x2),my=max(y0,y1,y2),lx=Math.ceil(min(x0,x1,x2)),ly=Math.ceil(min(y0,y1,y2))
     for(let v=ly;v<=my;v++)for(let u=lx;u<=mx;u++){
       const A=((u-x0)*by-(v-y0)*bx)/det,B=((v-y0)*ax-(u-x0)*ay)/det
       if(A>=0&&B>=0&&A+B<=1){const q=v*N+u;depth[q]=max(depth[q],z[l]*(1-A-B)+A*z[b]+B*z[d])}
     }
   }
   for(let i=0;i<n;i++){
     const f=depth[Math.round(y[i])*N+Math.round(x[i])]-z[i]
     if(f>1.38)shade[i]+=min(1,(f-1.38)*.64)
   }
 }
 for(let i=0;i<n;i++){
   const s=1-min(.71,shade[i]*.099)
   for(let j=i*3;j<i*3+3;j++)c.array[j]*=s
 }
}
