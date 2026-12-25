import {T,Model,PI,TAU,V,wood,iron,stone,teal,brass,col} from './shape.js'
import {building} from './houses.js'
import {nature} from './nature.js'
import {prop} from './props.js'
import {actor} from './actors.js'
import {readPack} from './stage.js'
export const data=[
[1,'Workshop',0],[2,'Pavilion',-14],[3,'Courtyard gate',-45],[4,'Fence',-45],[5,'Stone steps',-20],[6,'Plank bridge',-36],[7,'Dock',42],[8,'Watchtower',43],[9,'Cave mouth',0],[10,'Interior tile',45],[11,'Cave wall',40],[12,'Rampart',42],[13,'Grass blend',0],[14,'Paving',45],[16,'Cliff',36],[17,'Boulder',-10],[18,'Banyan',0],[19,'Bamboo',0],[20,'Shrub',0],[21,'Tall grass',0],[22,'Rice',-37],[23,'Vines',0],[24,'Winter banyan',0],
[28,'Guardian lion',-39],[29,'Bench',59],[30,'Barrel',-27],[31,'Rice sacks',-30],[32,'Noticeboard',-39],[33,'Street lamp',45],[34,'Handcart',-21],[35,'Fishing boat',-47],[36,'Bun stall',42],[37,'Stone mill',-33],[38,'Clothes rack',12],[39,'Wedding knot',0],[40,'Shallow water',0],[42,'Rapids',0],[43,'Waterfall',0],[47,'Guild flag',27],[49,'Lava',0],[51,'Rain',0],
[53,'Male wanderer',0],[54,'Merchant',0],[55,'Blacksmith',-62],[56,'Rooster',0],[57,'Bandit',0],[58,'Tiger',0],[59,'Officer',0],[60,'Fire qilin',0],[61,'Clockwork guardian',0],[63,'Loose horse',-56],[66,'Hair ornament',0],[67,'Hair ribbons',0],[68,'Mantle',0],[69,'Wing',0],[70,'Mask',0],[73,'Dao saber',0],[74,'Staff',0],[75,'Spear',0],[77,'Hand wrap',0],[81,'Blade glow',0],[82,'Chest',-36],[85,'Trap',0],[86,'Portal',0],[87,'Firewood',-12]]
export const records=new Map(data.map(([id,name,yaw])=>[id,{id,name,yaw}]))
export function light(scene){
 const hemi=new T.HemisphereLight(0xfff6e5,0xd2e1ee,1.67)
 const key=new T.DirectionalLight(0xffe6bf,2.12);key.position.set(-9,16,9)
 const rim=new T.DirectionalLight(0xc4ddff,.81);rim.position.set(4,6,-8)
 scene.add(hemi,key,key.target,rim);return {key,hemi,rim}
}
export async function workshop(){
 let parts=await readPack('mill')
 const tex={},root=new T.Group(),groups={},mats={}
 for(let p of parts){
   if(p.map&&!tex[p.map]){const t=new T.TextureLoader().loadAsync('assets/'+p.map);tex[p.map]=t}
 }
 await Promise.all(Object.values(tex))
 for(const p of parts){
    const k=p.id;if(!groups[k]){groups[k]=new T.Group();groups[k].name=({0:'Building',36:'Forge',58:'Display',93:'Storage'})[k];root.add(groups[k])}
    const g=new T.BufferGeometry()
    for(const [key,name,n,f] of [['POSITION','position',3,1800],['NORMAL','normal',3,127],['COLOR_0','color',3,255],['TEXCOORD_0','uv',2,1024]]){
       if(!p[key])continue
       g.setAttribute(name,new T.BufferAttribute(Float32Array.from(p[key],v=>v/f),n))
    }
    if(p.ix)g.setIndex(new T.BufferAttribute(p.ix,1))
    const map=p.map?await tex[p.map]:null
    if(map){map.colorSpace=T.SRGBColorSpace;map.flipY=false;map.wrapS=map.wrapT=T.RepeatWrapping;map.anisotropy=4}
    let key=[p.map,p.light,p.color].join(':')
    let mat=mats[key]??=new T.MeshStandardMaterial({map,vertexColors:!!p.color,roughness:.92,side:T.DoubleSide,emissive:p.light?new T.Color(...p.light):0})
    const o=new T.Mesh(g,mat);o.position.fromArray(p.xyz);if(p.q)o.quaternion.fromArray(p.q);o.castShadow=o.receiveShadow=true
    groups[k].add(o)
 }
 const a=new T.Box3().setFromObject(root).getCenter(V());root.position.set(-a.x,0,-a.z)
 const dock=new T.Group();dock.add(root);dock.name='Procedural 10';return dock
}
export const tNow={value:0}
const cache=new Map()
export function create(id){
 if(cache.has(id))return cache.get(id).clone()
 const m=new Model(1457+id)
 building(m,id);nature(m,id);prop(m,id);actor(m,id);fx(m,id)
 const name=records.get(id)?.name||'Landscape'
 const mesh=m.mesh(name)
 if(!mesh.geometry.attributes.position.count)throw Error('Missing model '+id)
 if([42,43,49,81,85,86].includes(id)){
    const material=new T.MeshPhongMaterial({vertexColors:true,side:T.DoubleSide,shininess:24,transparent:true,depthWrite:false})
    material.customProgramCacheKey=()=>String(id)
    material.onBeforeCompile=shader=>{
      shader.uniforms.tNow=tNow
      shader.vertexShader='varying vec3 loc;\n'+shader.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\n loc=position;')
      shader.fragmentShader='varying vec3 loc;uniform float tNow;\n'+shader.fragmentShader.replace('#include <color_fragment>',`#include <color_fragment>
        float u=loc.x,v=loc.y,t=tNow;`+(
        id===43?`
        float a=sin(18.*u+sin(12.*u+v*2.+t))*sin(5.*v+10.*t+7.*u);
        float f=sin(63.*u+v+sin(17.*u+v+t))*sin(3.*v+9.*t+18.*u);
        diffuseColor.a=.64+.212*f+.16*a;
        diffuseColor.a*=(1.-smoothstep(1.45,1.91,abs(u+f*.18)))*(1.-smoothstep(5.48,6.46,v+.18*a));
        diffuseColor.rgb*=1.19+.45*a+.24*f;
        diffuseColor.rgb+=.34*(1.-smoothstep(.2,1.12,v+.16*f));
        `:id===42?`diffuseColor.a=.16+.44*smoothstep(.51,1.,diffuseColor.r);`:
        `float a=sin(u*11.+loc.z*16.+t*4.7-v*6.);
        float h=smoothstep(${id===85?'1.12':'0.'},${id===81?'1.07':'2.61'},v);
        diffuseColor.a=1.-h*(.56+.28*a);
        diffuseColor.rgb*=1.28+.18*a;`))
      if(id===49||id===85||id===86||id===81)shader.fragmentShader=shader.fragmentShader.replace('#include <opaque_fragment>',`
        if(loc.y>${id===85?'1.11':'0.'})outgoingLight+=diffuseColor.rgb*(1.01+.29*sin(tNow*4.+loc.y*6.));
        #include <opaque_fragment>`)
    }
    mesh.material=material;mesh.castShadow=false
 }
 cache.set(id,mesh);return mesh.clone()
}

// Share the tested Horse 35 motion buffers. A second Stage has its own skeleton and
// no renderer. The horse stays in the same coordinate system as the moving rider.
import {Stage} from './stage.js'
import {rig} from './rig.js'
export async function stable(){
 const stage=Object.assign(Object.create(Stage.prototype),{rig,layers:[],scene:new T.Group()})
 const apply=await stage.prepare(['chestnut'],42);apply();stage.pose(0,false,false)
 const root=new T.Group()
 for(const {obj} of stage.layers){
    const geo=obj.geometry.clone(),v=V(),p=geo.attributes.position
    for(let i=0;i<p.count;i++){
      v.fromBufferAttribute(p,i);obj.applyBoneTransform(i,v);p.setXYZ(i,v.x,v.y,v.z)
    }
    geo.deleteAttribute('skinIndex');geo.deleteAttribute('skinWeight');geo.computeVertexNormals()
    const part=new T.Mesh(geo,obj.material.clone());part.castShadow=part.receiveShadow=true;root.add(part)
 }
 return root
}

// Scene-level animated water and particles complement these isolated samples.
export function fx(m,id){
 const r=m.r
 if(id===40||id===42){
   m.grid(0x34685b,17,22,(u,t)=>[(u-.5)*1.09,.018*Math.sin(u*21+t*13)+t*(id===42?.69:0),(.5-t)*(id===42?1.21:2.14),r(.65,1.22)])
   if(id===42)for(let j=0;j<65;j++){
      let x=r(-.52,.52),z=r(-.44,.574)
      m.rod(0xb9eae0,[x,.399-z*.32,z],[x+.012,.461-z*.32,z-.211],.008,4)
   }
 }
 if(id===43){
   m.kind=4
   m.grid(0x548189,81,16,(u,t)=>[(u-.5)*(3.21+.403*t)+.176*(1-t)**4,6.32*(1-t),-.87*(1-t)**15+.212*Math.sin(2.5*t)+.017*Math.sin(49*u),r(.35,1.45)])
   for(let i=0;i<87;i++){
     const x=r(-1.86,1.86),h=r(3.65,6.23)
     m.tube(col(0xa9d9de,r(.66,1.44)),[[x+.16,h,.269-.5*(h/6.23)**12],[x+.023,h*.76,.291],[x-.08,h*.25,.363],[x-.151,r(.028,.487),.58]],[.005,.017,.023,.008],4)
   }
 }
 if(id===49||id===85){
   m.kind=4
   let hot=id===49
   for(let i=0;i<24;i++){
     let x=r(-.41,.41),z=r(-.26,.26),h=hot?r(.7,2.978):r(.452,1.62)*(1-.81*Math.abs(x)),y=hot?0:1.083
     m.tube(i%2?hot?0xe94508:0xf6be25:hot?0xffa01b:0xffed9a,[[x,y,z],[x+.04,y+h*.41,z+.056],[x-.051,y+h,z]],[.128,.067,.001],7)
   }
 }
 if(id===86){
   for(let i=0;i<51;i++){
     let a=i*2.4,w=r(.156,.7)
     m.rod(col(0xfbe966,r(.64,1.26)),[w*Math.cos(a),.082,w*Math.sin(a)],[w*Math.cos(a),r(.45,2.6),w*Math.sin(a)],.013,4,.001)
   }
 }
 if(id===51)for(let i=0;i<173;i++){
   let x=r(-2.66,2.66),y=r(0,3.31),z=r(-.3,.3);m.rod(0xd4ebee,[x,y,z],[x-.013,y+.223,z],.005,3)
 }
}
