import * as T from './vendor/three.module.min.js'

const types={f4:Float32Array,u1:Uint8Array,i1:Int8Array,u2:Uint16Array,i2:Int16Array,u4:Uint32Array}
export async function readPack(name) {
  const res=await fetch('assets/'+name+'.bin')
  if(!res.ok) throw Error('Missing '+name)
  const bytes=await new Response(res.body.pipeThrough(new DecompressionStream('gzip'))).arrayBuffer()
  const size=new DataView(bytes).getUint32(0,true)
  const header=JSON.parse(new TextDecoder().decode(new Uint8Array(bytes,4,size)),(_,v)=>
    Array.isArray(v)&&v.length===3&&Object.hasOwn(types,v[0]) ? new types[v[0]](bytes,size+4+v[1],v[2]) : v)
  return header
}
const cache=new Map()
function cached(name,fn){
  if(!cache.has(name)) cache.set(name,fn().catch(e=>{cache.delete(name);throw e}))
  const p=cache.get(name)
  cache.delete(name);cache.set(name,p)
  return p
}
async function texture(key){
  return cached('map/'+key,async()=>{
    const map=await new T.TextureLoader().loadAsync('assets/'+key)
    map.colorSpace=T.SRGBColorSpace
    map.wrapS=map.wrapT=T.RepeatWrapping
    map.flipY=false
    map.anisotropy=4
    return map
  })
}
async function part(name) {
  return cached(name,async()=>Promise.all((await readPack(name)).map(async m=>{
    const geo=new T.BufferGeometry()
    const attr=(k,x,n)=>{if(x)geo.setAttribute(k,new T.BufferAttribute(x,n))}
    geo.setIndex(new T.BufferAttribute(m.index,1))
    attr('position',m.targets?m.position.slice():m.position,3)
    attr('normal',m.targets?m.normal.slice():m.normal,3)
    attr('uv',m.uv,2);attr('color',m.color,3)
    attr('skinIndex',m.joints,4);attr('skinWeight',m.weights,4)
    const map=m.map?await texture(m.map):null
    const mat=new T.MeshPhongMaterial({map,vertexColors:!!m.color,side:T.DoubleSide,
      specular:m.skin==null?0x686159:0x171615,shininess:m.skin==null?42:26})
    const obj=m.skin==null?new T.Mesh(geo,mat):new T.SkinnedMesh(geo,mat)
    obj.frustumCulled=false;obj.name=m.name
    return {m,obj}
  })))
}
const identity=new T.Matrix4()
const rad=Math.PI/180
const blendQuaternion=new T.Quaternion()
function apply(node,path,[values,step],i,t){
  const rot=path==='rotation',v=rot?node.quaternion:path==='translation'?node.position:node.scale
  const d=rot?4:3,offset=values.length===d?0:i*d
  v.fromArray(values,offset)
  if(!step&&t&&values.length>d){
    if(rot)v.slerp(blendQuaternion.fromArray(values,offset+4),t)
    else for(let k=0;k<3;k++)v.setComponent(k,T.MathUtils.lerp(values[offset+k],values[offset+3+k],t))
  }
}
// Accumulate only active corrections. The GLBs use signed weights and up to 114 targets per section.
function correct({m,obj},track,i,t) {
  const {position,normal}=obj.geometry.attributes,p=position.array,n=normal.array
  p.set(m.position);n.set(m.normal)
  if(track){
    const [weights,step]=track,count=m.targets.length
    const a=weights.length===count?0:i*count
    const b=step||!t||weights.length===count?a:a+count
    for(let k=0;k<count;k++){
      const weight=T.MathUtils.lerp(weights[a+k],weights[b+k],t)
      if(!weight||!m.targets[k])continue
      const [ids,dp,scale,dn,ns]=m.targets[k],wp=weight*scale,wn=weight*ns
      for(let j=0,u=0;j<ids.length;j++,u+=3){
        const v=ids[j]*3
        p[v]+=wp*dp[u];p[v+1]+=wp*dp[u+1];p[v+2]+=wp*dp[u+2]
        n[v]+=wn*dn[u];n[v+1]+=wn*dn[u+1];n[v+2]+=wn*dn[u+2]
      }
    }
  }
  position.needsUpdate=normal.needsUpdate=true
}
function skeleton(rig){
  const bones=rig.nodes.map(n=>{
    const b=new T.Bone()
    b.name=n.name
    if(n.translation)b.position.fromArray(n.translation)
    if(n.scale)b.scale.fromArray(n.scale)
    if(n.rotation)b.quaternion.fromArray(n.rotation)
    return b
  })
  rig.nodes.forEach((n,i)=>n.children.forEach(j=>bones[i].add(bones[j])))
  const skins=rig.skins.map(s=>new T.Skeleton(s.joints.map(i=>bones[i]),s.bind.map(x=>new T.Matrix4().fromArray(x))))
  return {bones,skins}
}
function pedestal(){
  const root=new T.Group()
  const plane=(material,r=1)=>{
    const p=new T.Mesh(new T.PlaneGeometry(r,r),material)
    p.rotation.x=-Math.PI/2;root.add(p)
  }
  const canvas=document.createElement('canvas')
  canvas.width=canvas.height=512
  const g=canvas.getContext('2d'),shadow=g.createRadialGradient(256,256,0,256,256,255)
  shadow.addColorStop(0,'#031013ae');shadow.addColorStop(.45,'#03101355');shadow.addColorStop(1,'#03101300')
  g.fillStyle=shadow;g.fillRect(0,0,512,512)
  g.strokeStyle='#ebce86aa';g.lineWidth=1.2
  for(const r of [191,202]){g.beginPath();g.arc(256,256,r,0,2*Math.PI);g.stroke()}
  for(let i=0;i<72;i++){
    g.beginPath();g.moveTo(256,54);g.lineTo(256,i%9===0?40:49);g.stroke()
    g.translate(256,256);g.rotate(Math.PI/36);g.translate(-256,-256)
  }
  const map=new T.CanvasTexture(canvas);map.colorSpace=T.SRGBColorSpace
  plane(new T.MeshBasicMaterial({map,transparent:true,depthWrite:false}),1.82)
  return root
}
export class Stage {
  constructor(canvas,rig){
    this.renderer=new T.WebGLRenderer({canvas,antialias:true,alpha:true,powerPreference:'high-performance'})
    this.renderer.autoClear=false
    this.renderer.setClearColor(0,0)
    this.camera=new T.OrthographicCamera(-1,1,1,-1,.01,50)
    this.scene=new T.Scene()
    this.rig=rig
    this.lights=new T.Group()
    this.lights.add(new T.HemisphereLight(0xfff8ed,0xc7dfe2,1.48))
    for(const [color,power,x,y,z] of [[0xffedda,1.88,-4,5,5],[0xc6edff,1.5,2,4,-4],[0xfffaf1,.42,3,1,4]]){
      const light=new T.DirectionalLight(color,power);light.position.set(x,y,z)
      this.lights.add(light)
    }
    this.base=pedestal()
    this.scene.add(this.lights,this.base)
    this.layers=[]
    this.keys=[]
  }
  async prepare(keys,id){
    const study=/^horse(29|30|31|32|33|36)$/.test(keys[0])
    const path=study?keys[0]+'-motion':'clips/'+id
    const [packs,source]=await Promise.all([Promise.all(keys.map(part)),cached('clips/'+path,()=>readPack(path))])
    const clips=study?[source.motions[id],source.motions[id]]:source
    return ()=>{
      for(const {obj} of this.layers)obj.removeFromParent()
      if(this.bones)for(const skin of this.skins)skin.dispose()
      Object.assign(this,skeleton(study?source.rig:this.rig))

      this.clips=clips
      // Keep the rider level in stand, guard, walk and run clips. Combat
      // gestures and falls keep their authored lean. Horse studies use a separate rig.
      const upright=(id>=0&&id<20)||(id>=42&&id<=46)
      this.levelBone=!study&&upright&&this.bones[6]?.name==='Head'?this.bones[6]:null
      this.keys=keys
      this.layers=packs.flat()
      this.lastTime=null
      this.joints=clips.map(c=>Object.entries(c.joints).map(([key,track])=>{
        const [node,path]=key.split('_')
        return [this.bones[node],path,track]
      }))
      for(const {m,obj} of this.layers){
        obj.position.set(0,0,0);obj.quaternion.identity()
        if(m.skin!=null)obj.bind(this.skins[m.skin],identity)
        this.scene.add(obj)
      }
      // Retain a few nearby outfits. Discard older GPU buffers and decoded motion data.
      const old=[...cache.keys()].filter(k=>!keys.includes(k)&&!k.includes('/'))
      for(const k of old.slice(0,-4)){
        const promise=cache.get(k);cache.delete(k)
        promise.then(parts=>parts.forEach(({obj})=>{obj.geometry.dispose();obj.material.dispose()})).catch(()=>{})
      }
      const tracks=[...cache.keys()].filter(k=>k.startsWith('clips/'))
      for(const k of tracks.slice(0,-8))cache.delete(k)
    }
  }
  pose(progress,stepped,solo){
    const mode=+stepped,c=this.clips[mode]
    const time=Math.min(c.samples-1,progress*(c.samples-1)),i=Math.min(c.samples-1,Math.floor(time+1e-7)),t=stepped||i>=c.samples-1?0:Math.max(0,time-i)
    if(this.lastTime===(stepped?i:time)&&this.lastMode===mode&&this.solo===solo)return
    this.solo=solo;this.lastTime=stepped?i:time;this.lastMode=mode
    for(const [node,path,track] of this.joints[mode])apply(node,path,track,i,t)
    this.bones[0].updateMatrixWorld(true);this.bones[90]?.updateMatrixWorld(true)
    if(this.levelBone){
      // Remove only world roll about the local forward axis, independent of
      // the camera. The sampled local rotation is restored on every new pose.
      const world=this.levelBone.matrixWorld.elements
      this.levelBone.rotateZ(-Math.atan2(world[1],world[5]))
      this.levelBone.updateMatrixWorld(true)
    }
    for(const item of this.layers){
      const {m,obj}=item
      if(m.targets)correct(item,c.morphs[m.track],i,t)
      if(m.skin!=null)continue
      if(/^(horse|body)/.test(this.keys[0]))continue
      obj.matrixAutoUpdate=solo
      if(solo){

        obj.quaternion.setFromUnitVectors(new T.Vector3(0,0,1),new T.Vector3(.54,.842,0).normalize())
        obj.rotateZ(Math.atan2(.54,-.842))
        obj.geometry.computeBoundingBox()
        obj.geometry.boundingBox.getCenter(obj.position).negate().applyQuaternion(obj.quaternion)
        if(m.socket===76||m.socket===77)obj.position.x+=m.socket===76?-.17:.17
      }else{
        obj.matrix.copy(this.bones[m.socket].matrixWorld)
        if(c.tilt&&m.name==='Tidebreaker'){
          apply(obj,'rotation',c.tilt,i,t)
          obj.matrix.multiply(new T.Matrix4().makeRotationFromQuaternion(obj.quaternion))
        }
        obj.matrixWorldNeedsUpdate=true
      }
    }
  }
  size(w,h,ratio=1){
    this.width=w;this.height=h
    this.renderer.setDrawingBufferSize(w,h,ratio)
    this.renderer.setScissorTest(false)
  }
  begin(floor,mounted){
    this.base.visible=floor
    this.base.scale.setScalar(mounted?1.86:1)
    this.renderer.setScissorTest(false)
    this.renderer.clear()
    this.renderer.setScissorTest(true)
  }
  draw(x,y,w,h,yaw,pitch,scale,ox,oy){
    const {camera,renderer}=this,ang=yaw*rad,elev=pitch*rad
    const z=Math.cos(elev)
    camera.position.set(Math.sin(ang)*z,Math.sin(elev),Math.cos(ang)*z).multiplyScalar(10)
    camera.lookAt(0,0,0)
    camera.left=-ox/scale;camera.right=(w-ox)/scale;camera.top=oy/scale;camera.bottom=(oy-h)/scale
    camera.updateProjectionMatrix()
    this.lights.quaternion.copy(camera.quaternion)
    renderer.setViewport(x,this.height-y-h,w,h)
    renderer.setScissor(x,this.height-y-h,w,h)
    renderer.render(this.scene,camera)
  }
}
