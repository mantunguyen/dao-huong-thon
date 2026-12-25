import {Stage} from './stage.js'
import {T,V,PI,Model,brass} from './shape.js'
import {rig,clips} from './rig.js'
import {create} from './catalog.js'
import {dao} from './actors.js'
const outfit=['crane42','face','neck']
const options={Bare:[0,16],'Jian':[3,17],'Dao':[3,17],'Staff':[6,18],'Spear':[6,18],'Hammers':[9,19]}
export async function player(){
 // One active skeleton. Keep skin matrices in rig space and rotate the entire
 // character through the parent, independently from the inspection camera.
 const root=new T.Group(),body=new T.Group(),stage=Object.assign(Object.create(Stage.prototype),{rig,layers:[],scene:body})
 root.add(body)
 let current,elapsed=0,state={},pending=0
 const load=async(id,extra)=>{
    const result=await stage.prepare([...outfit,...extra],id)
    return ()=>{
     result()
     for(const {obj} of stage.layers){obj.bindMode=T.DetachedBindMode;obj.castShadow=false;obj.receiveShadow=true}
    }
 }
 const sword=new Model()
 dao(sword)
 const tip=new Model()
 tip.rod(0xb6c2c3,[0,0,.906],[0,0,.985],.029,7,.001)
 tip.rod(brass,[0,0,.873],[0,0,.912],.023)
 tip.rod(0x972019,[0,0,.892],[0,.037,.789],.023,8,.049)
 const gear=[
   ['Dao',sword.mesh('Dao'),74],['Spear',tip.mesh('Tip'),75],
   ['Headpiece',create(66),6,[0,.178,-.021]],['Ribbons',create(67),6,[0,-.328,-.097]],
   ['Cape',create(68),4,[0,-.895,-.142]],['Wings',create(69),4,[.048,-.41,-.15]],
   ['Wings',create(69),4,[-.048,-.41,-.15]],['Mask',create(70),6,[0,-.121,.089]],['Wrap',create(77),11,[0,-.049,.012]]
 ]
 gear.forEach(([key,mesh,bone,pos],i)=>{
    root.add(mesh);mesh.matrixAutoUpdate=false;mesh.visible=false
    if(!pos)return
    const s=key==='Headpiece'?.77:key==='Mask'?.39:key==='Wrap'?.27:1
    const m=new T.Matrix4().makeScale(i===6?-s:s,s,s)
    m.setPosition(...pos);gear[i][4]=m
 })
 const item={root,weapon:'Jian',mounted:false,options:Object.keys(options),equipped:new Set(),switch:change,tick}
 async function change(weapon,mounted){
    const n=++pending,ids=mounted?[42,46]:options[weapon]
    const extra=mounted?['chestnut','jian']:weapon==='Jian'?['jian']:weapon==='Hammers'?['hammers']:weapon==='Spear'||weapon==='Staff'?['staff']:[]
    const [stand,run]=await Promise.all(ids.map(k=>load(k,extra)))
    if(n!==pending)return
    state={ids,stand,run}
    item.weapon=weapon;item.mounted=mounted;current=-1
    tick(0,false)
 }
 function tick(dt,moving){
   const id=state.ids[+moving],clip=clips[id]
   if(current!==id){
      current=id;elapsed=0
      if(moving)state.run();else state.stand()
   }
   elapsed+=dt;stage.pose((elapsed*clip.rate/clip.n)%1,false,false)
   for(const [key,mesh,i,pos,off] of gear){
     mesh.visible=pos?item.equipped.has(key):!item.mounted&&item.weapon===key
     if(!mesh.visible)continue
     const bone=stage.bones[i]
     mesh.matrix.copy(bone.matrixWorld)
     if(pos){mesh.matrix.setPosition(V().setFromMatrixPosition(bone.matrixWorld));mesh.matrix.identity().setPosition(V().setFromMatrixPosition(bone.matrixWorld)).multiply(off)}
     mesh.matrixWorldNeedsUpdate=true
   }
 }
 await change('Jian',false)
 return item
}
