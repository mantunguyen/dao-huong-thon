import {T} from './shape.js'
import {manifest,modern,grove} from './finishes08.js'
import {plants,grow} from './garden08.js'

const trees=new Map(),models=new Map(),materials=new Map()
const base={'187-1':18,'191-2':19,'180-0':20,'177-2':21,'184-2':22,'195-0':23,'24-0':24}
export const gardens=['Trees','Bamboo','Shrubs','Grass','River plants','Harvest','Fields'].map(name=>[name,[]])
export const plantId=key=>base[key]||10000+Number(key.split('-')[0])*20+Number(key.split('-')[1])
export function catalogue(data){
 for(const {id,angle} of manifest){
    if(id===350)data.push([id,'Basket boat',angle])
    else data.find(r=>r[0]===id)[2]=angle
 }
 for(const row of plants){
    const {key,id,k,name}=row,number=plantId(key)
    trees.set(number,row)
    if(base[key]){data.find(r=>r[0]===number)[2]=0;continue}
    const section=id>=186&&id<=190?0:id>=191&&id<=194?1:[179,180,181,183].includes(id)?2:
      [177,178,256,257].includes(id)?3:id===182||id>=195&&id<=197?4:[184,185,258,259,260,261].includes(id)?5:6
    gardens[section][1].push(number)
    const label=name==='Banyan 004'?'Small banyan':name
    data.push([number,label+(plants.some(r=>r.id===id&&r.k!==k)?' '+(k+1):''),0])
 }
 for(const [,list] of gardens)list.sort((a,b)=>a-b)
}

const season=new T.Vector3(1,1,1),maps={}
export function lightScenery(mode){
 season.fromArray([[1,1,1],[.48,.335,.35],[.61,.71,.8]][mode])
}
function repeat(t){
 t.flipY=false;t.wrapS=t.wrapT=T.RepeatWrapping;t.generateMipmaps=true
 t.minFilter=T.LinearMipmapLinearFilter;t.magFilter=T.LinearFilter;t.needsUpdate=true
 return t
}
async function texture(name,key){
 const t=await new T.TextureLoader().loadAsync('assets/'+name+'08.jpg')
 t.anisotropy=4;maps[key]={value:repeat(t)}
}
export async function prepareScenery(){
 let seed=40612
 const grain=Uint8Array.from({length:512*512},()=>{seed=(Math.imul(seed,1664525)+1013904223)>>>0;return seed>>>24})
 maps.fleck={value:repeat(new T.DataTexture(grain,512,512,T.RedFormat))}
 await Promise.all([loadModels(),texture('timber','timber'),texture('bark','barkMap')])
}
async function loadModels(){
 const response=await fetch('assets/scenery08.bin')
 if(!response.ok)throw Error('Scenery download failed ('+response.status+')')
 const buffer=await new Response(response.body.pipeThrough(new DecompressionStream('gzip'))).arrayBuffer()
 let at=0
 const planes=new Int16Array(buffer)
 for(const {id,n,l,scales} of manifest){
    const v=new Float32Array(n*19)
    for(let j=0;j<19;j++){
      let q=0
      for(let i=0;i<n;i++){
        q=(q+planes[at++])<<16>>16
        v[i*19+j]=q/scales[j]
      }
    }
    const ix=new Uint32Array(l)
    let index=0
    for(let i=0;i<l;i++){
       index+=(planes[at+i]&65535)|(planes[at+l+i]<<16)
       if(index<0||index>=n)throw Error('Damaged scenery model '+id)
       ix[i]=index
    }
    at+=2*l
    models.set(id,mesh(v,ix,null))
 }
 if(at!==planes.length)throw Error('Scenery size mismatch')
}
function mesh(v,i,row){
 const stride=row?13:19,buf=new T.InterleavedBuffer(v,stride)
 for(let j=0;j<v.length;j+=stride){v[j]/=60;v[j+1]/=60;v[j+2]/=60}
 const geo=new T.BufferGeometry()
 for(const [name,index] of [['position',0],['normal',3],['fibres',6],['tint',9],['finish',12],['panel',13],['sizes',16]]){
   if(index<stride)geo.setAttribute(name,new T.InterleavedBufferAttribute(buf,name==='finish'?1:3,index))
 }
 geo.setIndex(new T.BufferAttribute(i,1))
 geo.computeBoundingBox();geo.computeBoundingSphere()
 const o=new T.Mesh(geo,material(row));o.castShadow=o.receiveShadow=true
 o.userData.canopy=row&&geo.boundingBox.max.y>2.85
 return o
}
export function scenery(id,inTown){
 // Standalone legacy review pages intentionally skip the town asset download.
 if(!maps.fleck)return null
 if(models.has(id)&&(!trees.has(id)||inTown))return models.get(id).clone()
 const row=trees.get(id)
 if(!row)return null
 const {v,i}=grow(row,inTown)
 const o=mesh(v,i,row)
 if(inTown)models.set(id,o)
 else o.userData.exhibitPlant=true
 return o
}

// The review shaders work in source units. Convert the sun and camera into
// that same frame and sample the town's live directional shadow map.
function material(row){
 const key=row?.key||'scenery'
 if(materials.has(key))return materials.get(key)
 const m=new T.MeshLambertMaterial({side:T.DoubleSide})
 const [helper,body]=row?grove:modern
 const common=`
 varying vec3 vp,vn,vg,vc,vl,vh;
 varying vec2 axis;
 flat varying int vKind;
 `
 m.customProgramCacheKey=()=>row?'grove08':'modern08'
 m.onBeforeCompile=s=>{
   Object.assign(s.uniforms,maps,{season:{value:season},species:{value:row?.id||0},variant:{value:row?.k||0}})
   s.vertexShader=common+`
    attribute vec3 fibres,tint;
    attribute float finish;
    ${row?'':'attribute vec3 panel,sizes;'}
    `+s.vertexShader.replace('void main() {',`void main() {
       vp=position*60.;vn=normal;vg=fibres;vc=tint;vKind=int(finish+.5);
       ${row?'vl=vec3(0.);vh=vec3(0.);':'vl=panel;vh=sizes;'}
       axis=normalize(modelMatrix[0].xz);
    `)
   s.fragmentShader=s.fragmentShader.replace('void main() {',`
    #include <shadowmask_pars_fragment>
    ${common}
    uniform sampler2D fleck,timber,barkMap;
    uniform int species,variant;
    uniform vec3 season;
    ${helper}
    vec3 treatment(){
      mat3 worldToLocal=mat3(axis.x,0.,-axis.y,0.,1.,0.,axis.y,0.,axis.x);
      vec3 p=vp,g=vg,c=vc,local=vl,halfSize=vh;
      int kind=vKind;
      vec3 eye=worldToLocal*vec3(viewMatrix[0].z,viewMatrix[1].z,viewMatrix[2].z);
      vec3 face=normalize(cross(dFdx(p),dFdy(p)));
      vec3 nn=dot(vn,vn)>.004?normalize(vn):face;
      if(dot(nn,eye)<0.)nn=-nn;
      if(dot(nn,face)<.12)nn=face;
      vec3 lightAxis=vec3(-24.,47.,26.);
      float key=getShadowMask();
      float occ=${row?'mix(.41,.13,key)':'.08'};
      ${body}
      return pow(max(value,vec3(0.)),vec3(2.2))*season;
    }
    void main() {
   `).replace('#include <opaque_fragment>','outgoingLight=treatment();\n#include <opaque_fragment>')
 }
 materials.set(key,m);return m
}
