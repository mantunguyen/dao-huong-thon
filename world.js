import {T,V,PI,TAU,sin,cos,pow,abs,clamp,min,max,mix,hypot,Model,random,stone,wood,slate,oct,col} from './shape.js'
import {create,records,light,workshop,stable} from './catalog.js?v=8'
import {plantId as plant} from './scenery08.js'
import {grass,rock} from './nature.js'
import {lamp} from './props.js'
const radians=PI/180
export const points=[
 ['Market square','Tiệm Binh Khí',-1.22,1.34,9,35,1],
 ['Bridge','River crossing',13,2,20,37,.84],
 ['Rice fields','Waterside hamlet',22,8.82,-17,39,.94],
 ['Pavilion','Riverside lookout',5.94,12.93,16,34,.92],
 ['Stables','Horses & tack',-14,5,-23,32,1],
 ['North gate','Guard post',.2,-7.25,0,33,.79],
 ['Cavern','Tiến Cúc Động',-20,-10.66,10,36,.72],
 ['High pass','Winter grove',-11,-15.47,-9,37,.95],
 ['Waterfall','Mountain spring',17.12,-10.36,12,32,.8],
 ['Training ground','Rivals & companions',2.81,-16.462,8,54,.98],
 ['Fishing dock','Boats & moorings',15.18,9.38,-28,40,.94]
]
// Map 04 and neighbouring biome samples condensed into a small exhibition route.
const zone=(x,z)=>x>9.6&&x<16.4&&abs(z-2)>.71&&!(x>14.67&&z>=5.27&&z<=14.78)
const track=(x,z)=>min(abs(z-2),abs(x-.1),abs(x+14),abs(z+9.53),abs(x-22))
export const ground=(x,z)=>{
 if(x>8.58&&x<17.78&&abs(z-2)<.88)return .354*clamp(min(x-8.58,17.78-x)*2.63)
 if(z>5.08&&z<15.06&&x>14.44&&x<17.75||z>5.08&&z<8.38&&x>16.9&&x<22.28){
   const deck=Math.max(17.75-x,Math.min(8.38-z,22.28-x))
   return .353*clamp(Math.min(z-5.08,15.06-z,x-14.44,deck)*5)
 }
 return 0
}
function mapTexture(){
 const n=2048,c=document.createElement('canvas');c.width=c.height=n
 const g=c.getContext('2d'),a=g.createImageData(n,n),p=a.data,r=random(789)
 const make=(size)=>{
    let t=Float32Array.from({length:size*size},()=>r(-1,1))
    return (x,y)=>{x*=size/n;y*=size/n;let i=x|0,j=y|0,k=(j*size+i),w=(k+size)%t.length
       return mix(mix(t[k],t[k+1]||0,x-i),mix(t[w],t[w+1]||0,x-i),y-j)}
 }
 const noise=[8,28,64,137,375].map(make)
 for(let i=0,k=0;i<n;i++)for(let j=0;j<n;j++){
   const x=j/32-32,z=i/32-32
   const [a,b,h,s,q]=noise.map(f=>f(j,i)),w=a*.38+b*.39+h*.21+s*.113
   const d=track(x,z),grit=.93+q*.136+w*.26+r(-.127,.147)
   let grass=clamp((d-1.36+1.53*w+.18*q)*1.38)
   let earth=clamp((abs(x-13)-3.56)*1.5+w)
   const cool=clamp((-z-x*.33-19+2*w)*.51)
   const red=mix(mix(104,153,earth),87+b*21,grass),green=mix(mix(99,122,earth),117+h*16,grass),blue=mix(mix(72,83,earth),56+w*22,grass)
   p[k++]=mix(red,174,cool)*grit;p[k++]=mix(green,189,cool)*grit;p[k++]=mix(blue,184,cool)*grit;p[k++]=255
 }
 g.putImageData(a,0,0)
 // Stone street, staggered joints, chipped edges and wheel ruts.
 g.save();g.translate(1024,1024);g.scale(32,32)
 function pavers(x,z,w,h){
    const nx=Math.round(w/.866),ny=Math.round(h/.521),u=w/nx,v=h/ny
    for(let i=0;i<ny;i++)for(let j=0;j<nx;j++){
     const l=x+(j+(i%2)*.49)*u,y=z+i*v
     if(j===nx-1&&i%2)continue
     const gray=r(84,127),d=r(.019,.067)
     g.fillStyle='#353732';g.fillRect(l,y,u+.005,v+.005)
     g.beginPath();g.moveTo(l+d,y);g.lineTo(l+u-.027,y+.01);g.lineTo(l+u-.009,y+v-d);g.lineTo(l+u-d,y+v-.018);g.lineTo(l+.017,y+v-.023);g.lineTo(l+.008,y+d);g.closePath()
     g.fillStyle='rgb('+gray+','+(gray-5)+','+(gray-16)+')';g.fill()
     g.fillStyle='#e1d2ad67';g.fillRect(l+.038,y+.003,u-.069,.03)
     if(r()<.18){g.strokeStyle='#37383068';g.lineWidth=.018;g.beginPath();g.moveTo(l+.26,y);g.lineTo(l+.36,y+.143);g.lineTo(l+.244,y+.199);g.lineTo(l+.314,y+.34);g.stroke()}
    }
 }
 pavers(-9,-5,18,11);pavers(-1.65,-16,3.7,11);pavers(-1.68,6,3.72,12);pavers(-9,-12,4,5);pavers(-21,-18,4,5)
 g.restore()
 const b=g.getImageData(0,0,n,n)
 for(let k=0;k<p.length;k+=4)if(b.data[k]!==p[k]){
  const x=k/4%n,y=Math.floor(k/4/n),br=r(.86,1.14)+noise[4](x,y)*.13+noise[2](x,y)*.08
  const stain=noise[0](x,y)+noise[1](x,y)*.69+noise[2](x,y)*.23+noise[4](x,y)*.39
  for(let t=0;t<3;t++)b.data[k+t]*=br*(1+stain*.13)*(t===0?.957:t===2?1.073:1)
  if(stain<-.58){
    b.data[k]*=.86;b.data[k+1]*=1.035;b.data[k+2]*=.9
  }
 }
 g.putImageData(b,0,0)
 const tex=new T.CanvasTexture(c);tex.colorSpace=T.SRGBColorSpace;tex.anisotropy=8
 return tex
}
function meshPlane(w,h,mat,x,y,z){
 const o=new T.Mesh(new T.PlaneGeometry(w,h),mat)
 o.rotation.x=-PI/2;o.position.set(x,y,z);o.receiveShadow=true;return o
}
export function blob(){
 const c=document.createElement('canvas');c.width=c.height=96
 const g=c.getContext('2d'),p=g.createRadialGradient(48,48,0,48,48,48)
 p.addColorStop(0,'#fff');p.addColorStop(.51,'#ffffff88');p.addColorStop(1,'#fff0')
 g.fillStyle=p;g.fillRect(0,0,96,96);return new T.CanvasTexture(c)
}
export function makeWorld(scene){
 const rng=random(1337),marks=[],blockers=[],lots=[],moves=[],glows=[],actors=[],flames=[],all=new T.Group()
 scene.add(all)
 const groundMap=mapTexture()
 for(let [x,w] of [[-11.2,41.6],[24.2,15.6]]){
   const mat=new T.MeshStandardMaterial({map:groundMap,roughness:.95})
   const field=meshPlane(w,64,mat,x,-.025,0),uv=field.geometry.attributes.uv
   for(let i=0;i<4;i++)uv.setX(i,(uv.getX(i)*w+x-w/2+32)/64)
   all.add(field)
 }
 const clock={value:0}
 const waterMat=new T.MeshPhongMaterial({color:0x266c69,shininess:44,specular:0x8bcad0})
 waterMat.onBeforeCompile=s=>{
    s.uniforms.elapsed=clock
    s.vertexShader='varying vec2 riv;\n'+s.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\nriv=position.xy;')
    s.fragmentShader='varying vec2 riv;uniform float elapsed;\n'+s.fragmentShader.replace('#include <color_fragment>',`#include <color_fragment>
      float t=elapsed;
      vec2 p=riv;
      float n=sin(p.x*2.7+p.y*.86+sin(p.y*3.2+t*1.12))+sin(3.17*p.y+t+p.x*.84);
      float k=sin(7.6*p.x+p.y*1.7+2.*n-t)+sin(6.*p.y+t*1.2+1.4*n);
      float foam=smoothstep(1.65,1.99,k)*smoothstep(1.35,2.56,n);
      float shallows=smoothstep(1.15,3.4,abs(p.x)+.22*n+.06*k);
      diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.123,.332,.261),shallows);
      diffuseColor.rgb*=.95+.133*n+.048*k;
      diffuseColor.rgb+=vec3(.32,.52,.52)*(foam+.51*smoothstep(2.87,3.21,abs(p.x)+.213*k));
      `)
 }
 const water=new T.Mesh(new T.PlaneGeometry(6.91,64,42,188),waterMat)
 water.position.set(13,-.217,0);water.rotation.x=-PI/2;water.receiveShadow=true;all.add(water)
 const delta=blob(),shade=new T.MeshBasicMaterial({map:delta,transparent:true,opacity:.47,depthWrite:false,color:0x150f06})
 function shadow(x,z,w,d,y=.012){
   const o=meshPlane(w,d,shade,x,y,z);all.add(o);return o
 }
 function block(x,z,w,d,a=0){
    const u=cos(a*radians),v=sin(a*radians)
    blockers.push([x,z,w/2,d/2,u,v])
 }
 const pass=(x,z)=>{
    if(x< -27||x>27||z< -22||z>21||zone(x,z))return false
    for(let i=0;i<blockers.length;i++){
       let [a,b,w,d,u,v]=blockers[i]
       const dx=x-a,dz=z-b
       if(abs(u*dx-v*dz)<w+.198&&abs(v*dx+u*dz)<d+.198)return false
    }
    return true
 }
 function add(id,x,z,a=0,w=0,d=0,h=0,size=1){
   const o=typeof id==='number'?create(id,true):id
   // Some source models are authored on a diagonal. Keep colliders on the map axes.
   const align=({4:45,5:-45,12:-44,16:-44,36:-45})[id]||0
   o.position.set(x,h-(id===3?.07:0),z);o.rotation.y=(a+align)*radians;o.scale.setScalar(size);all.add(o)
   if(w>0){
     block(x,z,w,d||w,a)
     shadow(x,z,w*1.57+.38,(d||w)*1.57+.38).rotation.z=a*radians
   }
   if(o.userData.canopy||id===16||id===18||id===24||id===118||id===124||id===12||id===47||id===110||id===3||id===8||id===2||id===36||id===19||typeof id==='object'&&o.name==='Procedural 10')lots.push(o)
   if(typeof id==='number'&&id>=53&&id<=61){actors.push(o);o.userData.base=size}
   if(typeof id==='number'&&records.has(id))marks.push([id,x,z])
   if([56,55,54,57,59,60,61,32,36,28,53,58,2,9,35,350,37,34,43,38,82,3,8,86,7,6,18,24,plant('190-4'),plant('190-1')].includes(id))o.userData.label=records.get(id).name
   return o
 }
 function halo(x,y,z,color=0xffb041,size=1.66){
   const o=new T.Sprite(new T.SpriteMaterial({map:delta,transparent:true,blending:T.AdditiveBlending,depthWrite:false,color}))
   o.position.set(x,y,z);o.scale.set(size,size,1);all.add(o);glows.push(o);return o
 }
 function fire(x,y,z,h=1,tone=0xff8626){
    const a=halo(x,y+.312*h,z,tone,h*1.52);a.userData.flame=true
    for(let i=0;i<5;i++){
     const f=halo(x+rng(-.108,.108)*h,y+.161*h,z+rng(-.15,.15)*h,i%2?tone:0xffdd69,.29*h)
     f.userData.flame=true;flames.push([f,y,h,rng(0,4)])
    }
 }
 // Central market.
 add(3,0,-11,0);for(let s of [-1,1]){
   block(3.08*s,-11,2.11,1.75)
   add(28,2.61*s,-8.91,-19*s,1.22,1.27)
   add(47,3.93*s,-9.69,s*11,.39,.37)
 }
 add(8,6.85,-10.64,0,3.95,3.95);add(8,-6.81,-10.64,0,3.95,3.95)
 add(12,-13.24,-12.22,0,0,0,-.29)
 block(-13.24,-10.68,8.42,.52)
 add(36,5.986,-4.46,-13)
 block(4.75,-3.68,5.34,4.28,-13)
 shadow(4.85,-3.4,7.19,5.3)
 add(32,2.29,-2.035,9,1.02,.57)
 add(34,6.7,.224,-52,1.62,2.48)
 add(54,3.591,-.689,-13,.51,.45);add(56,2.19,.51,-24,.32,.31)
 add(31,4.944,.112,4,.968,.51);add(30,5.73,-.173,-27,.701,.72)
 add(55,-4.288,.276,-50,.78,.78);add(29,-2.976,-1.63,73,1.483,.39)
 add(39,-3.91,-1.309,0,0,0,.811)
 add(37,-9.56,1.17,39,2.14,.98)
 add(31,-8.17,1.84,-27);add(30,-9.41,2.39,-22,.65,.613)
 add(33,-3.62,-1.521,154,.226,.16);halo(-4.17,4.1,-1.79)
 add(32,-13.17,-3.89,34,1.29,.754)
 add(20,-7.561,5.64,52,.62,.71)
 add(18,-11.36,8.831,-46,.71,.74,0,.905)
 for(let i=0;i<3;i++)add(4,-6.552+3.1*i,6.269,0,3.051,.214)
 add(19,-10.806,4.831,25,.6,.6)
 add(38,6.612,5.931,-12,2.414,.4)
 add(29,-6.271,5.448,4,1.52,.34)
 add(34,-4.323,4.912,128,1.52,2.4)
 add(31,-2.227,5.175,30,1.22,.89)
 add(20,8.763,-2.794,44,.72,.78)
 add(30,7.682,-.54,65,.72,.72)
 add(31,3.833,.866,-22,1,.72)
 add(10,-17.02,-.993,0)
 add(14,-17,-1.22,0,0,0,-.019)
 add(82,-8.886,2.31,16,1.168,.66)
 add(53,-2.35,-5.63,13,.48,.48)
 // Existing workshop footprint. Individual modules have their own transforms.
 block(-6.82,-4.84,6.84,5.07);block(-4.847,-1.694,2.98,1.73);block(-8.79,-1.91,2.36,1.801)
 shadow(-6.83,-3.643,12.3,10.2)
 const loaded=workshop().then(o=>{add(o,-6.779,-3.817);o.userData.label='Workshop';return o})
 const horseReady=stable().then(o=>{add(o,-16.13,4.21,-48,1.13,2.186);o.userData.label='Loose horse';return o})
 for(let [x,z,a] of [[-1.67,-6.01,-24],[1.77,4.65,-25],[-10.837,2.779,27],[8.04,3.281,12],[17.976,.618,170],[.79,12.23,0],[-16.91,-7.393,32],[22.64,11.749,24],[-4.81,-13.39,-12]]){
   add(33,x,z,a,.175,.176);halo(x+ .61*cos(a*radians),4.1,z-.61*sin(a*radians))
 }
 for(const [x,z,a] of [[-17,-3.48,0],[-23,6.03,PI/2],[-4.86,16.4,PI],[24.44,-4,-PI/2],[23.25,18.18,PI],[8,-20,PI],[-4.54,-22.12,0],[-20,20.43,PI]]){
   const house=add(110,x,z,a/radians,5.89,3.88)
   const m=new Model(789)
   for(let s of [-1,1]){
     const u=2.256*s,v=2.152
     lamp(m,u,2.45,v);house.add(halo(u,2.44,v))
   }
   house.add(m.mesh('Porch lights'))
 }
 add(38,-19.21,-.837,4,2.477,.321);add(31,-20.28,-1.451,14)
 add(19,-11.321,-2.211,0,.86,.83);add(plant('189-3'),-11.911,-5.227,0,.962,.971)
 add(plant('186-3'),8.91,-4.85,-21,.84,.87)
 add(plant('190-4'),-9.49,5.187,10,.6,.6)
 add(plant('258-0'),-8.73,4.78,0)
 add(plant('178-3'),-7.73,3.14,30)
 add(plant('179-1'),7.86,3.37,31)
 add(plant('190-1'),8.84,3.79,-21,.7,.7)
 add(plant('258-0'),8.52,3.77,12)
 add(plant('194-1'),-10.11,3.806,0)
 add(plant('192-1'),-18.86,7.817,-45,.6,.7)
 for(let k=0;k<3;k++)add(4,-20.51+k*3.088,6.338,0,3.098,.198)
 add(plant('188-2'),-19.255,6.913,54,1.04,1.04);add(20,-15.92,6.41,0)
 add(56,-16.71,1.615,39,.252,.27)
 // The river and two crossings.
 add(6,13,2,45,0,0,.053)
 // Recessed planks under the seams and two trestles where the span crosses water.
 const frame=new Model(607)
 for(let j=-3;j<=3;j++){
   frame.box(col(0x4b3925,frame.r(.77,1.09)),13,.261,2+.223*j,8.87,.064,.226)
 }
 for(const x of [10.11,15.94]){
   frame.box(0x3b291c,x,.183,2,.192,.139,1.856)
   for(const side of [-1,1])frame.rod(0x594029,[x,-.8,2+side*.668],[x,.19,2+side*.668],.104,10)
 }
 add(frame.mesh('Bridge supports'),0,0)
 add(7,17.28,10.028,45,0,0,.353-106/60)
 block(16.446,10.35,1.82,.153,-17)
 add(35,12.437,9.81,14,0,0,-.338)
 add(350,12.64,16.54,-16,0,0,-.265)
 add(2,5.942,8.987,0,4.258,4.17);add(5,5.942,11.46,0,1.478,1.667,-.4)
 for(let i of [-1,1])add(29,5.942+1.6*i,12.281,90,1.451,.434)
 for(let i=-1;i<2;i++)add(4,i*3.071+5.697,14.271,0,3.072,.19)
 add(plant('189-3'),1.89,9.44,-56,.97,.97);add(18,23.97,-.247,-24,.98,1.046)
 add(19,8.97,11.42,0,.62,.62)
 // All beds follow their measured planting axes. Leave a lane for the hamlet.
 for(let j=0;j<3;j++)for(let k=0;k<2;k++){
   add(j===2?plant('261-2'):plant('260-6'),24.01+3.02*k,5.6+j*2.29,45)
 }
 for(let k=0;k<2;k++)add(plant('262-0'),24.19+3.837*k,12.18,45)
 for(let k=0;k<3;k++)add(22,23.96+k*2.045,14.31,45)
 add(plant('258-0'),19.87,3.55,0)
 add(plant('182-0'),17.18,-2.15,85)
 add(plant('179-1'),19.33,-11.276,15)
 add(plant('192-1'),21.57,-11.942,10,.64,.6)
 add(plant('189-3'),24.77,-12.85,40,.96,.8)
 add(plant('258-0'),-15.99,5.82,19)
 add(plant('186-3'),-16.85,7.582,-4,.6,.6)
 add(56,21.069,9.461,33,.338,.34);add(37,25.37,3.08,0,2.459,1.05)
 // Pass, cave and encounters. None require a quest or combat.
 add(9,-21.62,-16.316,14,11,4.878);add(11,-19.24,-15.8,7)
 add(86,-21.008,-12.692,0);halo(-21.011,1.128,-12.692,0xffdf37,3.06)
 add(49,-24.45,-11.163,0,.965,.96);fire(-24.45,.17,-11.163,2.335)
 add(23,-21.65,-14.912,0,0,0,5.53)
 add(plant('196-0'),-22.83,-14.956,0,0,0,5.21)
 add(87,-20.571,-6.27,0,1.3,1.31);fire(-20.57,.199,-6.281,1.39)
 add(85,-18.743,-12.23,0,.752,.711);fire(-18.743,1.125,-12.23,1.09)
 add(24,-14.61,-19.67,43,.74,.77);add(24,-6.695,-18.83,-33,.912,.92)
 add(58,-9.019,-18.373,-38,.443,1.453)
 add(60,-1.511,-18.28,-8,1.91,5.42);add(57,1.663,-14.432,33,.645,.609)
 add(59,4.12,-17.362,-17,.561,.56);add(61,5.396,-17.453,-12,.84,.76)
 for(let i=-5;i<=5;i++){
   for(let s of [-1,1])add(16,i*6.124,s*25.424+rng(-1.4,.421),s>0?180:0,0,0,-.19,rng(.97,1.37))
   if(i>=-4&&i<=4)for(let s of [-1,1])add(16,s*30.264,i*6.041,s>0?-90:90)
 }
 for(let i=1;i<3;i++){
    add(16,13+i*4.698,-18.39,0,4.341,2.165)
 }
 const falls=add(43,13,-14.89,0)
 add(16,13,-16.77,0,5,2,0,1.17);add(16,9.4,-17.91,12,3.92,2.6);add(16,18.116,-16.979,-7,3.216,1.362);add(42,13,-14.342,180,0,0,-.319)
 const mist=[]
 for(let i=0;i<39;i++){
   const b=halo(rng(10.98,15.064),.16,rng(-14.977,-13.931),0xaee1e6,rng(.63,1.59))
   mist.push(b)
 }
 const white=new Model(715)
 for(let i=0;i<113;i++){
   let x=rng(-1.764,1.788),z=rng(-.541,.65),h=rng(.018,.311)
   white.oval(col(0xbbe3e0,rng(.57,1.33)),x,h,z,.143,.163,.164,0,5,4)
 }
 add(white.mesh('Spray'),13,-14.263,0,0,0,-.179)
 for(let p of [[-21,-3],[-14,13.68],[-10,7.34],[9.6,-15],[15.99,-13.174],[19,-13.912],[26,-8],[-23.6,11.52]])add(17,p[0],p[1],rng(-177,177),1.23,1.44)
 for(let x=-28;x<28;x+=3.4)for(let z of [-23.4,23.81]){
   const pos=z+rng(-.566,.66),yaw=rng(-165,165),size=rng(.836,1.28)
   if(z<0&&x<0&&x>-24&&x<-17)continue
   const tree=z<0&&x<0?24:Math.abs(x)%10<3?plant('186-3'):plant('188-2')
   add(tree,x,pos,yaw,0,0,-.13,size)
 }
 const banks=new Model(948),flower=new Model(116)
 for(let s of [-1,1])for(let k=0;k<148;k++){
   const z=rng(-22,22),x=13+s*rng(3.23,3.585)
   if(abs(z-2)<1.37||abs(z-10)<5&&s===1)continue
   rock(banks,x,-.55,z,rng(.23,.531),rng(.56,.93),rng(.217,.552),0x817662,k)
   if(k%3)grass(flower,x+.414*s,z,.25,rng(.22,.68),0x6a772a,.021,6)
 }
 add(banks.mesh('Riverbank'),0,0);add(flower.mesh('Reeds'),0,0)
 for(let i=0;i<227;i++){
   const x=rng(-28,28),z=rng(-21,22)
   if(z< -13&&x> -4&&x<8||x>-13&&x< -8&&z> -4&&z<6||track(x,z)<2.29||abs(x-13)<3.5||abs(x)<9&&z>-6&&z<7||!pass(x,z))continue
   let id=i%21===0?plant('188-2'):i%6===0?19:i%5===0?plant('181-1'):i%4===0?plant('178-3'):115
   if(x>22&&z>4&&z<14)continue
   const angle=rng(0,360),size=rng(.711,1.147)
   if(x>15.26&&x<20.64&&z>4.04&&z<16.11)continue
   if(id===19&&hypot(x-5.942,z-8.987)<5.9)id=plant('181-1')
   add(id,x,z,angle,id===plant('188-2')?.78:0,0,0,size)
 }
 for(let i=0;i<10;i++)add(i%4===2?plant('182-0'):21,9.07,4.51+i*1.542,rng(0,360),0,0,-.039,rng(.563,.94))
 // Smaller growth in the seams of banks, paths and courtyard edges.
 const verge=new Model(531),vr=verge.r
 for(let i=0;i<4900;i++){
   const x=vr(-28,28),z=vr(-22,21)
   if(ground(x,z)>0||abs(x-13)<3.21||track(x,z)<1.41||abs(x)<9&&z>-5&&z<6||x>22&&z>4&&z<14||!pass(x,z))continue
   grass(verge,x,z,vr(.063,.29),vr(.047,.249),col(0x697a2d,vr(.64,1.39)),.006,5)
   if(i%6===0)for(let k=0;k<3;k++){
    const u=x+vr(-.19,.19),v=z+vr(-.14,.14),h=vr(.111,.221)
    verge.rod(0x606b24,[u,0,v],[u,h,v],.006,3)
    verge.oval(i%4===0?0xffd267:0xf8e9c6,u,h,v,.031,.033,.031,0,5,3)
   }
 }
 const low=add(verge.mesh('Meadow'),0,0);low.castShadow=false
 const rim=new Model(137)
 for(let a=0;a<64;a++){
   const u=a*PI/32,s=rim.r(32,41),v=rim.r(9,22)
   rock(rim,cos(u)*s,-3,sin(u)*s,5.4,v,5.27,a%4===0?0x66755d:0x526259,u)
 }
 const far=add(rim.mesh('Mountain ridge'),0,0)
 far.castShadow=false
 // Draw the distant ridge behind the village along every sightline, even
 // looking down a steep slope from the outer bank.
 const horizon=new T.MeshLambertMaterial({vertexColors:true,side:T.DoubleSide})
 horizon.onBeforeCompile=s=>{
   s.vertexShader=s.vertexShader.replace('#include <project_vertex>','#include <project_vertex>\ngl_Position.z = gl_Position.w * .985 + gl_Position.z * .012;')
 }
 far.material=horizon
 const fishes=[]
 for(let j=0;j<13;j++){
   const m=new Model(j);m.oval(j%2?0xc06429:0xfca74e,0,0,0,.061,.066,.167,0,7,5)
   m.face(0xc5622e,[[-.05,0,-.245],[.06,0,-.24],[0,0,-.104]])
   fishes.push(add(m.mesh('Koi'),13,-5))
 }
 const foam=new Model(161)
 for(let j=0;j<341;j++){
   const x=rng(-3.229,3.229),z=rng(-20,20)
   foam.face(col(0x98e2dc,rng(.54,.91)),[[x,0,z],[x+.121,0,z+.19],[x+.143,0,z+.205]])
 }
 const spray=add(foam.mesh('Foam'),13,0,0,0,0,-.171);spray.castShadow=false
 function tick(t,night){
   clock.value=t
   const p=water.geometry.attributes.position
   for(let i=0;i<p.count;i++){let x=p.getX(i),z=p.getY(i);p.setZ(i,.041*sin(x*3+z*2+t*1.42)+.022*sin(z*4+t*2.913+x*1.318))}
   p.needsUpdate=true;water.geometry.computeVertexNormals();spray.position.z=(t*.481)%4
   for(let i=0;i<fishes.length;i++){
     const q=t*.488+i*3.5,o=fishes[i];o.position.set(13+1.92*cos(q),-.205,-5+i*1.26+2.514*sin(q));o.rotation.y=-q
   }
   for(let i=0;i<glows.length;i++){
    const o=glows[i];o.material.opacity=o.userData.flame?.68+.114*sin(i+t*6):night?.87:.28
   }
   for(let j=0;j<mist.length;j++){
     let o=mist[j],a=(j*.392+t*.41)%1
     o.material.opacity=.31*sin(PI*a)
     o.position.y=.072+a*.81
   }
   for(const [o,y,h,v] of flames){let a=(t*1.36+v)%1;o.position.y=y+h*(.18+.83*a);o.scale.y=h*(.29+.28*sin(PI*a));o.material.opacity=.78*(1-a)}
   for(let i=0;i<actors.length;i++)actors[i].scale.y=actors[i].userData.base*(1+.005*sin(t*2+i))
 }
 return {all,pass,blockers,marks,lots,actors,loaded,horseReady,tick,halo,fire,shadow}
}