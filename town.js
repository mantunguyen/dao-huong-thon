import {T,V,PI,TAU,clamp,mix,sin,cos,min,max,hypot,random,abs} from './shape.js'
import {prepareScenery,gardens,lightScenery} from './scenery08.js'
import {makeWorld,points,ground} from './world.js?v=9'
import {prepareLand} from './land09.js'
import {create,records,light,data,tNow} from './catalog.js?v=8'
import {player} from './player.js?v=8'
const $=id=>document.getElementById(id),canvas=$('game'),rad=PI/180
const icons={
 sun:'M12 2v2m0 16v2M2 12h2m16 0h2M5 5l1.5 1.5m11 11L19 19M5 19l1.5-1.5m11-11L19 5M17 12a5 5 0 1 1-10 0 5 5 0 1 1 10 0Z',
 horse:'M5 21v-3l4-6-5 2-2-3 5-5 1-4 3 2 4-1 3 4 2 7-1 7M8 7h1m2 2c4 2 2 6 0 8m3-12 2 6',
 box:'M12 2 3 7v10l9 5 9-5V7L12 2ZM3 7l9 5 9-5M12 12v10',
 pin:'M12 22c-4-5-8-9-8-13a8 8 0 1 1 16 0c0 4-4 8-8 13ZM15 9a3 3 0 1 1-6 0 3 3 0 1 1 6 0Z',
 sword:'m3 21 6-6m-4-4 8 8m-5-5 9-10 5-2-2 5-10 9M2 18l4 4',
 tag:'M3 4h8l10 10-7 7L3 10ZM7 7h1'
}
for(let i of document.querySelectorAll('i[data-icon]'))i.innerHTML='<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round"><path d="'+icons[i.dataset.icon]+'"/></svg>'
const active=(b,f)=>b.setAttribute('aria-pressed',!!f)
const make=(into,label,fn)=>{const b=document.createElement('button');b.textContent=label;b.onclick=()=>{b.blur();fn()};$(into).append(b);return b}
let timeout
function toast(s){$('hint').hidden=true;$('toast').hidden=false;$('toast').textContent=s;clearTimeout(timeout);timeout=setTimeout(()=>$('toast').hidden=true,2100)}
let renderer,scene,camera,hero,lights,world,shadow,weather,destination,route=[],facing=0,gl=0,stop=0,show=false,labels=false,ready=false
let az=0,pitch=34,zoom=1,goalAz=0,goalPitch=34,goalZoom=1,focus=V(),keys=new Set(),time=0,frame=0
let selected=2,group=0,line=false,spin=false,viewItems=[],current=[],study=new T.Group(),look=V(),lookSize=5,drag=null,clickTime=-1
const modes=['Daylight','Dusk','Rain']
const groups=[['Architecture',[1,2,3,4,5,6,7,8,9,10,11,12]],['Landscape',[13,14,16,17,18,19,20,21,22,23,24]],['Props',[28,29,30,31,32,33,34,35,350,36,37,38,39]],['Atmosphere',[40,42,43,47,49,51,81,85,86,87]],['Characters',[53,54,55,56,57,58,59,60,61,63]],['Equipment',[66,67,68,69,70,73,74,75,77,82]],...gardens]
const places=points.map(([name,sub,x,z])=>({name,sub,x,z}))
const rune=new T.Mesh(new T.RingGeometry(.362,.39,40),new T.MeshBasicMaterial({color:0xffde8c,side:T.DoubleSide,transparent:true,depthWrite:false}))
rune.rotation.x=-PI/2;rune.visible=false
const client=()=>innerWidth<680
const baseZoom=()=>client()?.77:1.04
function init(){
 renderer=new T.WebGLRenderer({canvas,antialias:true,alpha:false,powerPreference:'high-performance'})
 renderer.setPixelRatio(min(devicePixelRatio,1.65))
 renderer.shadowMap.enabled=true;renderer.shadowMap.type=T.PCFSoftShadowMap;renderer.shadowMap.autoUpdate=false
 scene=new T.Scene();camera=new T.OrthographicCamera(-1,1,1,-1,.1,180)
 scene.background=new T.Color(0x233532)
 scene.fog=new T.Fog(0xbaccc3,80,119)
 lights=light(scene)
 const k=lights.key
 k.castShadow=true;k.position.set(-24,47,26)
 Object.assign(k.shadow.camera,{left:-36,right:36,top:35,bottom:-36,near:.1,far:115})
 k.shadow.camera.updateProjectionMatrix();k.shadow.bias=-.00033;k.shadow.normalBias=.021
 const size=min(client()?2048:3072,renderer.capabilities.maxTextureSize)
 k.shadow.mapSize.set(size,size)
 scene.add(study,rune);study.visible=false;refs()
 const g=new T.BufferGeometry(),a=[],r=random(73)
 for(let i=0;i<1450;i++){
   let x=r(-20,20),y=r(-1,17),z=r(-18,18)
   a.push(x,y,z,x+.013,y-.211,z+.042)
 }
 g.setAttribute('position',new T.Float32BufferAttribute(a,3))
 weather=new T.LineSegments(g,new T.LineBasicMaterial({transparent:true,color:0xb8d8ea,opacity:.51,depthWrite:false}))
 weather.visible=false;scene.add(weather)
}
function refs(){renderer.setSize(innerWidth,innerHeight,false)}
function shade(){
 lightScenery(gl)
 const [sky,key,bg,sun]=[[1.57,2.29,0x244139,0xfff0dc],[.95,1.14,0x142d3c,0xffa05a],[1.43,.81,0x415759,0xd5e7ff]][gl]
 lights.hemi.intensity=sky;lights.hemi.color.set([0xfff9ef,0x89acff,0xccdaf6][gl])
 lights.key.intensity=key;lights.key.color.set(sun);lights.rim.intensity=gl===1?.63:.78
 scene.fog.color.set(show?0x253b3b:[0xb6c9be,0x355879,0x80959d][gl]);scene.fog.near=show?84:gl===2?70:78;scene.fog.far=show?117:gl===2?102:111
 scene.background.set(show?0x1b3032:bg);weather.visible=gl===2&&!show
 $('day').querySelector('span').textContent=modes[gl];active($('day'),gl)
}
function walkable(x,z){
 x=clamp(x,-26.9,26.9);z=clamp(z,-21.9,20.9)
 if(world.pass(x,z))return [x,z]
 for(let r=.25;r<6.4;r+=.25)for(let j=0;j<32;j++){
   const a=x+r*cos(j*PI/16),b=z+r*sin(j*PI/16)
   if(world.pass(a,b))return [a,b]
 }
}
const gridX=115,gridY=94
let grid
const cell=(x,z)=>Math.round(x*2+57)+Math.round(z*2+47)*gridX
const pos=i=>[(i%gridX-57)*.5,(Math.floor(i/gridX)-47)*.5]
function nearest(x,z){
 const k=cell(x,z)
 for(let r=0;r<12;r++){
   let best=-1,cost=1e4
   for(let j=-r;j<=r;j++)for(let i=-r;i<=r;i++){
     const u=k+j*gridX+i;if(!grid[u])continue
     const [a,b]=pos(u),d=(a-x)**2+(b-z)**2;if(d<cost){cost=d;best=u}
   }
   if(best>=0)return best
 }
 return -1
}
// Keep the segment between adjacent grid nodes and the continuous character
// position on walkable ground. Remove jagged turns on an open street.
function clear(a,b,x,z){
 const n=Math.ceil(hypot(x-a,z-b)*16)
 for(let i=1;i<=n;i++)if(!world.pass(mix(a,x,i/n),mix(b,z,i/n)))return false
 return true
}
function path(x,z){
 const goal=walkable(x,z);if(!goal)return []
 const start=nearest(hero.root.position.x,hero.root.position.z),end=nearest(...goal)
 if(start<0||end<0)return []
 const prev=new Int32Array(grid.length).fill(-1),q=[start];prev[start]=start
 for(let i=0;i<q.length&&prev[end]<0;i++)for(let d of [-1,1,-gridX,gridX,-gridX-1,-gridX+1,gridX-1,gridX+1]){
  const k=q[i]+d;if(!grid[k]||prev[k]!==-1)continue
  if(abs(d)>1&&abs(d)!==gridX){
   const dx=abs(d)===gridX+1?Math.sign(d):-Math.sign(d)
   if(!grid[k-dx]||!grid[q[i]+dx])continue
  }
  if(!clear(...pos(q[i]),...pos(k)))continue
  prev[k]=q[i];q.push(k)
 }
 if(prev[end]<0)return []
 const way=[goal]
 for(let i=end;i!==start;i=prev[i])way.push(pos(i))
 way.push(pos(start));way.reverse()
 const path=[]
 let a=hero.root.position.x,b=hero.root.position.z
 for(let i=0;i<way.length;){
   let j=way.length-1
   while(j>=i&&!clear(a,b,...way[j]))j--
   if(j<i)break
   path.push(way[j]);[a,b]=way[j];i=j+1
 }
 return path
}
function go(x,z){
 if(!Number.isFinite(x+z))return
 route=path(x,z)
 if(!route.length){rune.visible=false;toast('Choose a spot on the path');return}
 const [gx,gz]=route.at(-1)
 rune.position.set(gx,ground(gx,gz)+.035,gz);rune.visible=true;clickTime=time
}
function closeMenus(){for(let key of ['stops','loadout'])$(key).hidden=true;$('location').setAttribute('aria-expanded',false);active($('gear'),false)}
function jump(i,view){
 closeMenus();stop=(i+points.length)%points.length;const [name]=points[stop], [x,z,yaw,p,s]=view||points[stop].slice(2)
 const [u,v]=walkable(x,z)
 route=[];rune.visible=false;hero.root.position.set(u,ground(u,v),v);facing=yaw*rad+.64;hero.root.rotation.y=facing
 focus.copy(hero.root.position);focus.y+=1.19
 az=goalAz=yaw*rad;pitch=goalPitch=p;zoom=goalZoom=baseZoom()*s
 $('area').textContent=name
 ;[...$('list').children].forEach((b,j)=>active(b,stop===j))
}
function advance(dt){
 const p=hero.root.position
 const value=(a,b)=>Number(keys.has(a)||keys.has(b))
 let dx=value('d','arrowright')-value('a','arrowleft'),dz=value('s','arrowdown')-value('w','arrowup')
 if(dx||dz){route=[];rune.visible=false;[dx,dz]=[dx*cos(az)+dz*sin(az),dz*cos(az)-dx*sin(az)]}
 const prev=p.clone()
 let speed=(hero.mounted?6.4:3.66)*dt
 if(dx||dz){
    const ratio=speed/hypot(dx,dz);dx*=ratio;dz*=ratio
    if(world.pass(p.x+dx,p.z))p.x+=dx
    if(world.pass(p.x,p.z+dz))p.z+=dz
 }else while(route.length&&speed>0){
    const [x,z]=route[0],u=x-p.x,v=z-p.z,d=hypot(u,v),step=min(speed,d)
    if(d<1e-5){route.shift();continue}
    const a=p.x+u*step/d,b=p.z+v*step/d
    if(!world.pass(a,b)){
       if(abs(a-p.x)>.0001&&world.pass(a,p.z))p.x=a;else if(abs(b-p.z)>.0001&&world.pass(p.x,b))p.z=b;else {route=[];break}
       speed-=step;continue
    }
    p.x=a;p.z=b;speed-=step;if(step>=d)route.shift()
 }
 const moving=hypot(p.x-prev.x,p.z-prev.z)>.0001
 if(moving)facing=Math.atan2(p.x-prev.x,p.z-prev.z)
 hero.root.rotation.y+=Math.atan2(sin(facing-hero.root.rotation.y),cos(facing-hero.root.rotation.y))*(1-Math.exp(-dt*18))
 p.y=ground(p.x,p.z);hero.tick(dt,moving)
 shadow.position.set(p.x,p.y+.013,p.z);shadow.scale.set(hero.mounted?1.74:1,hero.mounted?2.46:1,1)
 shadow.userData.project(ground,.014)
 if(!route.length&&time-clickTime>.24)rune.visible=false
 rune.scale.setScalar(1+.14*sin(time*6))
 focus.lerp(V(p.x,p.y+(hero.mounted?1.56:1.17),p.z),1-Math.exp(-dt*9))
 let closest=stop,d=Infinity
 places.forEach((place,i)=>{let dd=hypot(place.x-p.x,place.z-p.z);if(dd<d){closest=i;d=dd}})
 if(closest!==stop&&d<6){stop=closest;$('area').textContent=points[stop][0]}
}
let baseMap
function minimap(){
 let map=$('map'),g=map.getContext('2d')
 if(!baseMap){
  baseMap=document.createElement('canvas');baseMap.width=baseMap.height=400
  const c=baseMap.getContext('2d')
  c.fillStyle='#324d41';c.fillRect(0,0,400,400);c.translate(200,200);c.scale(6.9,7.76)
  c.fillStyle='#a5956c';c.fillRect(-9,-5,18,11)
  for(let x of [-14,0,22])c.fillRect(x-1,-23,2,46)
  for(let z of [-9.5,2])c.fillRect(-27,z-1,54,2)
  c.fillStyle='#397d82';c.fillRect(9.5,-26,7,52)
  c.fillStyle='#d3b781';c.fillRect(8.5,1,9.4,2)
  c.fillStyle='#5f4230';c.lineWidth=.13;c.strokeStyle='#b38b59'
  for(let [x,z,a,b,u,v] of world.blockers){
    c.save();c.translate(x,z);c.rotate(-Math.atan2(v,u));c.fillRect(-a,-b,2*a,2*b);c.strokeRect(-a,-b,2*a,2*b);c.restore()
  }
  for(let [i,p] of places.entries()){
    c.fillStyle='#252924';c.beginPath();c.arc(p.x,p.z,1.74,0,TAU);c.fill()
    c.font='bold 2.35px Segoe UI';c.textAlign='center';c.fillStyle='#ffe7a8';c.fillText(i+1,p.x,p.z+.82)
  }
 }
 g.drawImage(baseMap,0,0)
 const p=hero.root.position
 g.save();g.translate(200+p.x*6.9,200+p.z*7.76);g.rotate(-hero.root.rotation.y)
 g.fillStyle='#9bffdf';g.strokeStyle='#102926';g.lineWidth=3;g.beginPath();g.moveTo(0,17);g.lineTo(-10,-10);g.lineTo(0,-6);g.lineTo(10,-10);g.closePath();g.stroke();g.fill();g.restore()
 $('coors').textContent=Math.round(p.x)+'  /  '+Math.round(p.z)
}

const plinth=new T.Mesh(new T.PlaneGeometry(148,148),new T.MeshStandardMaterial({color:0x233b3c,roughness:1}))
plinth.rotation.x=-PI/2;plinth.position.y=-.014;plinth.receiveShadow=true
const gridLines=new T.GridHelper(82,82,0x58756f,0x37504c)
gridLines.material.transparent=true;gridLines.material.opacity=.32;gridLines.position.y=-.009
const rack=new T.Group()
study.add(plinth,gridLines,rack)
let modelCache={},saved,modelTarget=1
function viewRow(){
 for(const item of rack.children)if(item.userData.exhibitPlant)item.geometry.dispose()
 rack.clear();viewItems=[]
 const ids=groups[group][1]
 if(!ids.includes(selected))selected=ids[0]
 let offset=0,height=0,depth=0
 for(const id of line?ids:[selected]){
   const o=modelCache[id]?.clone()??create(id),{name,yaw}=records.get(id)
   o.visible=true;o.position.set(0,0,0);o.rotation.y=yaw*rad
   const box=new T.Box3().setFromObject(o,true),size=box.getSize(V()),center=box.getCenter(V())
   o.position.add(V(offset-box.min.x,-box.min.y,-center.z))
   rack.add(o);viewItems.push({name,id,offset:offset+size.x/2,h:size.y})
   height=max(height,size.y);depth=max(depth,size.z)
   offset+=size.x+.6
 }
 const width=offset-.6
 rack.position.x=-width/2
 look.set(0,height*.464,0)
 lookSize=max(height+depth*.61,.15)
 modelTarget=min(max(110,innerHeight-(innerHeight<520?200:317))/(lookSize*1.15),innerWidth*.86/(width+depth*.36))/60
 az=goalAz=0;pitch=goalPitch=30;zoom=goalZoom=modelTarget
 renderer.shadowMap.needsUpdate=true
 $('items').replaceChildren()
 for(const id of ids){
   const b=make('items',records.get(id).name,()=>{selected=id;line=false;viewRow()})
   active(b,id===selected&&!line)
   if(id===selected)requestAnimationFrame(()=>b.scrollIntoView({block:'nearest',inline:'center'}))
 }
 ;[...$('groups').children].forEach((b,i)=>{
    active(b,i===group)
    if(i===group)b.scrollIntoView({block:'nearest',inline:'nearest'})
 })
 $('work').textContent=groups[group][0].toUpperCase()+'  /  '+(line?ids.length+' MODELS':(ids.indexOf(selected)+1)+' OF '+ids.length)
 $('item').textContent=line?'Side by side':records.get(selected).name
 active($('row'),line);$('row').textContent=line?'Single':'Line up'
}
function gallery(){
 closeMenus();$('toast').hidden=true;keys.clear();show=!show
 active($('collection'),show)
 $('collection').querySelector('span').textContent=show?'Town':'Models'
 $('collection').setAttribute('aria-label',show?'Return to town':'Model gallery')
 $('collection').querySelector('b').hidden=show
 $('hud').classList.toggle('collect',show);$('showroom').hidden=!show
 world.all.visible=!show;hero.root.visible=!show;study.visible=show;rune.visible=false
 renderer.shadowMap.needsUpdate=true
 if(show){
   saved=[az,pitch,zoom];$('area').textContent='Model gallery'
   viewRow()
 }else{
   [az,pitch,zoom]=saved;goalAz=az;goalPitch=pitch;goalZoom=zoom
   $('area').textContent=points[stop][0]
 }
 shade();$('labels').replaceChildren()
}
function step(d){
 let ids=groups[group][1]
 selected=ids[(ids.indexOf(selected)+d+ids.length)%ids.length];line=false;viewRow()
}
function wear(){
 $('weapons').replaceChildren()
 for(const key of hero.options)active(make('weapons',key,()=>equip(key,false)),key===hero.weapon)
 $('accessories').replaceChildren()
 for(const key of ['Headpiece','Ribbons','Cape','Wings','Mask','Wrap','Glow']){
   active(make('accessories',key,()=>{
    if(!hero.equipped.delete(key)){hero.equipped.add(key);if(key==='Glow'&&!hero.mounted&&!['Jian','Dao'].includes(hero.weapon))toast('Glow applies to the Jian and Dao')}
    wear()
   }),hero.equipped.has(key))
 }
 active($('ride'),hero.mounted);$('ride').querySelector('span').textContent=hero.mounted?'Dismount':'Ride'
}
let held='Jian',busy=false
async function equip(key,riding){
 if(show||busy)return
 busy=true
 try{
   if(riding)held=hero.weapon
   await hero.switch(key,riding)
   wear();toast(riding?'Mounted  ·  Jian':key==='Bare'?'Unarmed':key+' equipped')
 }catch(err){console.error(err);toast('Equipment unavailable. Try again.')}
 finally{busy=false}
}
function zoomBy(n){goalZoom=clamp(goalZoom*n,show?modelTarget*.35:.45,show?modelTarget*4:3.46)}
function controls(){
 for(let [i,[name,sub]] of points.entries()){
    const b=make('list',name,()=>jump(i));b.innerHTML='<var>'+String(i+1).padStart(2,'0')+'</var>'+name+'<span>'+sub+'</span>'
 }
 groups.forEach(([key],i)=>make('groups',key,()=>{group=i;selected=groups[i][1][0];viewRow()}))
 $('collection').querySelector('b').textContent=groups.reduce((n,g)=>n+g[1].length,0)
 $('collection').onclick=gallery
 $('location').onclick=()=>{
    if(show)return
    const open=$('stops').hidden;closeMenus();$('stops').hidden=!open;$('location').setAttribute('aria-expanded',open);if(open)[...$('list').children].forEach((b,i)=>active(b,i===stop))
 }
 $('day').onclick=()=>{gl=(gl+1)%3;shade()}
 $('visit').onclick=()=>jump(stop+1)
 $('ride').onclick=()=>{closeMenus();equip(hero.mounted?held:'Jian',!hero.mounted)}
 $('gear').onclick=()=>{const open=$('loadout').hidden;closeMenus();$('loadout').hidden=!open;active($('gear'),open)}
 $('tags').onclick=()=>{labels=!labels;active($('tags'),labels);if(labels)toast('Select a label to inspect its model')}
 $('help').onclick=()=>{closeMenus();$('instructions').showModal()}
 $('close').onclick=()=>$('instructions').close()
 $('plus').onclick=()=>zoomBy(1.2);$('minus').onclick=()=>zoomBy(1/1.2)
 $('reset').onclick=()=>{goalAz=az-Math.atan2(sin(az),cos(az));goalPitch=30}
 $('zoom').onclick=()=>{goalZoom=1;goalPitch=30}
 $('prev').onclick=()=>step(-1);$('next').onclick=()=>step(1)
 $('spin').onclick=()=>{spin=!spin;active($('spin'),spin)}
 $('row').onclick=()=>{line=!line;viewRow()}
 $('map').onclick=e=>{
   const r=e.currentTarget.getBoundingClientRect(),x=((e.clientX-r.left)/r.width-.5)*400/6.9,z=((e.clientY-r.top)/r.height-.5)*400/7.76
   let i=places.findIndex(p=>hypot(p.x-x,p.z-z)<2.04)
   if(i>=0)jump(i);else go(x,z)
 }
 addEventListener('resize',()=>{refs();if(show)viewRow()})
 addEventListener('blur',()=>keys.clear())
 addEventListener('keydown',e=>{
   if(!ready||e.ctrlKey||e.metaKey||e.altKey||$('instructions').open)return
   let key=e.key.toLowerCase()
   if(key==='escape'){route=[];rune.visible=false;closeMenus();if(show)gallery();$('hud').hidden=false;return}
   if(key==='u'&&!e.repeat){$('hud').hidden=!$('hud').hidden;return}
   if(key==='h'&&!e.repeat){$('help').click();return}
   if(show){if(key==='arrowright')step(1);if(key==='arrowleft')step(-1);return}
   if(key==='tab'&&document.activeElement===document.body&&!e.shiftKey){e.preventDefault();if(!e.repeat)jump(stop+1);return}
   if(['a','d','w','s','arrowleft','arrowright','arrowup','arrowdown'].includes(key)){keys.add(key);e.preventDefault();return}
   const k={n:'reset',0:'zoom',e:'gear',m:'ride',l:'tags','+':'plus','-':'minus'}[key]
   if(k&&!e.repeat)$(k).click()
 })
 addEventListener('keyup',e=>keys.delete(e.key.toLowerCase()))
 let touches=new Map(),pinch
 const sep=()=>{const [a,b]=[...touches.values()];return max(1,hypot(a.x-b.x,a.y-b.y))}
 canvas.oncontextmenu=e=>e.preventDefault()
 canvas.onpointerdown=e=>{
   if(!ready)return
   closeMenus();$('hint').hidden=true;canvas.setPointerCapture(e.pointerId)
   touches.set(e.pointerId,e)
   if(touches.size>=2){pinch=sep();drag=null;return}
   drag={x:e.x,y:e.y,az:goalAz,p:goalPitch,moved:false}
 }
 canvas.onpointermove=e=>{
   if(!touches.has(e.pointerId))return
   touches.set(e.pointerId,e)
   if(touches.size>=2){const d=sep();zoomBy(d/pinch);pinch=d;return}
   if(!drag)return
   const dx=e.x-drag.x,dy=e.y-drag.y
   if(hypot(dx,dy)>4){drag.moved=true;canvas.classList.add('drag')}
   if(drag.moved){
      if(spin&&show)$('spin').click()
      goalAz=drag.az-dx*.007;goalPitch=clamp(drag.p+dy*.21,show?-6:19,72)
   }
 }
 canvas.onpointercancel=canvas.onpointerup=e=>{
   touches.delete(e.pointerId);canvas.classList.remove('drag')
   if(drag&&!drag.moved&&e.type==='pointerup'&&!show){
     const ray=new T.Raycaster()
     ray.setFromCamera({x:e.x*2/innerWidth-1,y:1-e.y*2/innerHeight},camera)
     const v=ray.ray.intersectPlane(new T.Plane(V(0,1,0),0),V())
     if(v){
       const plane=new T.Plane(V(0,1,0))
       for(let k=0;k<3;k++){
          plane.constant=-ground(v.x,v.z)
          ray.ray.intersectPlane(plane,v)
       }
       go(v.x,v.z)
     }
   }
   drag=null
 }
 canvas.addEventListener('wheel',e=>{e.preventDefault();zoomBy(Math.exp(clamp(-e.deltaY*.0012,-.45,.45)))},{passive:false})
 wear()
}

function tags(){
 const div=$('labels'),used=[]
 let i=0
 const tag=(name,v,hot)=>{
   v.project(camera)
   if(abs(v.x)>.94||abs(v.y)>.83)return
   const x=(1+v.x)*innerWidth/2,y=(1-v.y)*innerHeight/2
   if(used.some(([a,b])=>abs(x-a)<88&&abs(b-y)<27))return
   used.push([x,y])
   if(!div.children[i])div.append(document.createElement('span'))
   const el=div.children[i++]
   if(el.textContent!==name){
      el.textContent=name;el.className=hot?'hot':''
      el.title='Inspect '+name
      el.setAttribute('role','button');el.tabIndex=0
      el.onclick=()=>{
         const id=data.find(row=>row[1]===name)?.[0]
         if(!id)return
         group=groups.findIndex(row=>row[1].includes(id));selected=id;line=false
         if(show)viewRow();else gallery()
      }
      el.onkeydown=e=>{if(e.key==='Enter'||e.key===' '){e.preventDefault();el.click()}}
   }
   el.style.left=x+'px';el.style.top=y+'px'
 }
 if(!$('hud').hidden){
   if(show&&line)for(const it of viewItems)tag(it.name,V(it.offset+rack.position.x,it.h+.21,0),false)
   else if(labels&&!show)for(const o of world.all.children)if(o.visible&&o.userData.label)
     tag(o.userData.label,o.position.clone().add(V(0,(o.userData.h||1.97)+.14,0)),true)
 }
 while(div.childElementCount>i)div.lastChild.remove()
}
const sight=new T.Ray()
function occlusion(dir){
 const p=hero.root.position
 sight.set(V(p.x,p.y+(hero.mounted?2.2:1.42),p.z),dir)
 for(const o of world.lots){
    const box=o.userData.bounds
    o.visible=!sight.intersectsBox(box)
    if(p.z< -14&&p.x>-.5&&p.x<6.5&&cos(az)>.53&&(o.name==='Watchtower'||o.name==='Courtyard gate')){
      const other=new T.Ray()
      for(const actor of world.actors){
         if(actor.position.z< -13&&actor.position.x>0&&other.set(actor.position.clone().add(V(0,1,0)),dir).intersectsBox(box))o.visible=false
      }
    }
 }
}
let last=0
function render(ms){
 let dt=last?min(.085,(ms-last)/1000):0
 last=ms;time+=dt;tNow.value=time;frame++
 if(show&&spin)goalAz+=dt*.43
 const a=1-Math.exp(-dt*14)
 az=mix(az,goalAz,a);pitch=mix(pitch,goalPitch,a);zoom=mix(zoom,goalZoom,a)
 if(!show){
    advance(dt);world.tick(time,gl===1)
    if(frame%3===1)minimap()
    $('zoom').textContent=Math.round(zoom*100)+'%'
    if(weather.visible){
       weather.position.set(focus.x,0,focus.z)
       const p=weather.geometry.attributes.position
       for(let i=0;i<p.count;i+=2){let h=p.getY(i)-dt*10;if(h<0)h+=18;p.setY(i,h);p.setY(i+1,h-.212)}
       p.needsUpdate=true
    }
 }
 const dir=V(sin(az)*cos(pitch*rad),sin(pitch*rad),cos(az)*cos(pitch*rad))
 if(!show)occlusion(dir)
 const center=show?look:focus
 camera.position.copy(center).addScaledVector(dir,70);camera.lookAt(center)
 camera.right=innerWidth/(120*zoom);camera.left=-camera.right
 camera.top=innerHeight/(120*zoom);camera.bottom=-camera.top
 camera.updateProjectionMatrix();camera.updateMatrixWorld()
 tags();renderer.render(scene,camera)
 if(ready)requestAnimationFrame(render)
}
async function run(){
 init()
 $('progress').textContent='Building roofs, stonework and trees…'
 await new Promise(r=>setTimeout(r,48))
 const [rider]=await Promise.all([player(),prepareScenery(),prepareLand()])
 world=makeWorld(scene)
 $('progress').textContent='Preparing the rider and workshop…'
 const [h,shop,horse]=await Promise.all([rider,world.loaded,world.horseReady])
 hero=h;modelCache={1:shop,63:horse}
 scene.add(hero.root);shadow=world.shadow(0,0,.96,.61)
 grid=new Uint8Array(gridX*gridY)
 for(let i=0;i<grid.length;i++)grid[i]=+world.pass(...pos(i))
 for(const o of world.lots){
    const box=new T.Box3().setFromObject(o)
    const s=box.getSize(V())
    if(s.y>8.4||o.name==='Courtyard gate')box.expandByScalar(.34)
    else box.expandByVector(V(-s.x*.07,-s.y*.035,-s.z*.07))
    o.userData.bounds=box
 }
 for(const o of world.all.children)if(o.userData.label)o.userData.h=new T.Box3().setFromObject(o).max.y
 controls();shade()
 const stops=new Map([['dock',10],['fields',2],['bridge',1],['pavilion',3],['grove',4],['waterfall',8],['winter',7],['market',0]])
 function openStop(){
   if(location.hash==='#trees'){
     group=groups.findIndex(([key])=>key==='Trees');selected=groups[group][1][0];line=true
     if(show)viewRow();else gallery()
     return
   }
   if(location.hash==='#riverbank'){
     if(show)gallery()
     jump(8,[18.76,-7.62,-21,34,(client()?1.24:2.32)/baseZoom()])
     return
   }
   const target=stops.get(location.hash.slice(1))
   if(target!==undefined){if(show)gallery();jump(target)}
   else {if(show)gallery();jump(0)}
 }
 jump(0)
 if(location.hash)openStop()
 addEventListener('hashchange',openStop)
 renderer.shadowMap.needsUpdate=true
 $('progress').textContent='Drawing the village…'
 await new Promise(r=>setTimeout(r,32))
 ready=true;render(performance.now());$('start').hidden=true
 setTimeout(()=>$('hint').hidden=true,8500)
 if(new URLSearchParams(location.search).has('test')){
  const testPaths=places.map(({x,z})=>path(x,z).length)
  window.townCheck=()=>({stop,frame,show,group,selected,line,zoom,az,gl,labels,busy,weapon:hero.weapon,gear:[...hero.equipped],mounted:hero.mounted,pos:hero.root.position.toArray(),camera:camera.position.toArray(),route:route.length,models:groups.flatMap(g=>g[1]),paths:testPaths,world:world.marks.length,draw:renderer.info.render,hidden:world.lots.filter(o=>!o.visible).map(o=>o.name)})
 }
}
run().catch(e=>{
 console.error(e);$('progress').textContent='Unable to open this view. Enable WebGL 2 and reload the page. '+e.message
 $('loader').hidden=true
})