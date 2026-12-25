import {T,PI,TAU,sin,cos,mix,abs,pow,min,max,col,wood,dark,brass,iron,light,ink,stone,slate,red,cream,teal,oct} from './shape.js'
const tile=0x335353,edge=0x919890,post=0x6e3526,wall=0xb2a796,black=0x302925
function pillar(m,x,z,y,h,r=.095){
 m.kind=1;m.rod(post,[x,y,z],[x,y+h,z],r*1.08,12,r)
 for(const [a,w,c] of [[.05,1.72,stone],[.13,1.38,edge],[.19,1.15,stone],[h-.2,1.12,brass],[h-.11,1.35,dark],[h-.035,1.62,post]])m.rod(c,[x,y+a-.035,z],[x,y+a+.035,z],w*r,12)
}
function row(m,y,z,w,h,c,rows=5,cols=8,expand=0){
 m.kind=2
 for(let j=0;j<rows;j++){
   let u=-.5*w,y1=y+h*(j+.5)/rows
   while(u<w*.5-.005){
     const l=min(w*.5-u,w*(j%2&&u===-w*.5?.47:1)/cols)
     m.box(col(c,m.r(.76,1.15)),u+l*.5,y1,z+expand*(1-(j+.5)/rows),l-.009,h/rows-.009,.086)
     u+=l
   }
 }
}
// Curved clay pan tiles. A rib follows each seam and a raised lip overlaps the next course.
export function roof(m,y,w,d,rise,step=.215,c=tile){
 m.kind=2
 let n=Math.ceil(w/step),nr=10,unit=w/n
 for(let side of [0,PI])m.at(0,y,0,side,()=>{
   const at=(u,t,a=0)=>[(u-.5)*w,rise*(1-t)**1.63+pow(abs(2*u-1),5)*(.09+.3*t)+a,d*t/2]
   m.grid(black,n,nr,(u,t)=>at(u,t,-.06))
   for(let i=0;i<n;i++){
    const tone=col(c,m.r(.69,1.28)),k=m.r(.9,1.08)
    const courses=Array.from({length:nr+1},()=>m.r(.75,1.32))
    m.grid(c,6,nr*3,(u,t,a,b)=>{
      const v=(i+u)/n,j=b%3
      return [...at(v,t,.034*cos(u*TAU)+.017*j),k*courses[Math.floor(b/3)]*(a===3?.43:a===2?.62:a===1?1.76:1)*(j===0?.51:j===2?1.56:1),a===0?0x879389:tone]
    })
    let [x,b,z]=at(i/n,1,.024)
    m.rod(col(c,.66),[x,b,z-.09],[x,b,z+.042],unit*.29,8)
    m.rod(col(c,1.35),[x,b,z+.042],[x,b,z+.054],unit*.21,8)
    m.rod(black,[x,b,z+.054],[x,b,z+.06],unit*.12,7)
    if(i%2===0)m.beam(wood,at(i/n,.67,-.16),at(i/n,1,-.139),.078,.075)
   }
   for(const u of [0,1]){
     const points=Array.from({length:11},(_,i)=>at(u,i/10,.066))
     points.push([w*(u-.5),.55,d*.54],[w*(u-.5),.62,d*.56])
     m.tube(edge,points,.076,8)
     m.face(wall,[at(u,0,-.11),at(u,.25,-.11),at(u,.5,-.11),at(u,.83,-.11),[w*(u-.5),-.11,0]])
   }
   for(const [h,t] of [[-.09,black],[-.18,post]])m.tube(t,Array.from({length:13},(_,i)=>at(i/12,1,h)),.058,7)
 })
 m.box(edge,0,y+rise+.09,0,w,.16,.18)
 for(let a of [-1,1]){
   m.tube(edge,[[a*w*.41,y+rise+.08,0],[a*w*.495,y+rise+.19,0],[a*w*.526,y+rise+.36,0]], [.1,.09,.045])
   for(let j=0;j<4;j++)m.oval(edge,a*w*(.27+.054*j),y+rise+.19,0,.05,.09,.055,-.5*a,6,4)
 }
}
function lattice(m,w,y,h,clr=post,steps=8){
 for(let a of [0,.11,.89,1])m.box(clr,0,y+h*a,0,w,.044,.068)
 for(let j=0;j<steps;j++){
   let x=w*((j+.5)/steps-.5),d=w/steps*.38
   m.box(clr,x,y+.5*h,0,.025,h,.034)
   for(let s of [-1,1]){
    m.box(clr,x+s*d*.49,y+h*(.5+s*.133),0,d,.024,.03)
    m.box(clr,x+s*d,y+h*(.5+s*.25),0,.021,h*.28,.03)
   }
 }
}
function pavilion(m){
 m.kind=2
 let n=6,a=TAU/n
 for(const [h,w,r,c] of [[.08,2.19,.17,slate],[.19,2.13,.09,stone],[.29,2.04,.118,0x938977],[.38,2.02,.066,0xafa58d]])m.rod(c,[0,h-r/2,0],[0,h+r/2,0],w,6)
 m.lathe(0x69554a,0,.419,0,[[0,2.017],[.016,2.013],[.017,0]],6)
 for(let t of [.41,.485,1.414,1.56])m.ring(0x927f65,0,.44,0,t,0,.011,24,t)
 for(let j=0;j<6;j++)m.at(0,0,0,a*j,()=>{
   pillar(m,0,1.83,.4,2.77,.118)
   m.oval(stone,0,.45,1.83,.16,.09,.16,0,8,4)
   m.at(0,0,0,a/2,()=>{
     m.box(post,0,3.04,1.57,1.89,.21,.16)
     m.box(teal,0,2.94,1.57,1.68,.22,.161)
     for(let k of [-1,1]){
       m.beam(dark,[.835*k,2.55,1.57],[.32*k,3.06,1.57],.12,.16)
       m.oval(brass,.60*k,2.885,1.664,.074,.036,.011)
       m.box(brass,0,2.95+k*.079,1.668,.96,.012,.015)
     }
     m.at(0,0,1.68,0,()=>lattice(m,1.03,2.88,.14,0xa87947,9))
     if(j%3!==0)m.at(0,0,1.57,0,()=>lattice(m,1.78,.48,.45,0x7b3622,9))
     else for(let i=0;i<3;i++)oct(m,stone,0,.055+.106*i,2.21-.156*i,1.8,.114,.32,.038)
     for(let k=0;k<7;k++)m.beam(wood,[(k-3)*.29,3.1,1.56],[(k-3)*.4,3.26,2.32],.06)
   })
 })
 m.kind=2
 for(let j=0;j<8;j++)m.at(0,0,0,j*PI/4,()=>{
   const radius=2.89,at=(u,t,h=0)=>[(2*u-1)*radius*.38268*t,3.25+1.87*(1-t)**1.58+.45*t**3*(2*u-1)**4+h,radius*.92388*t]
   m.grid(dark,12,18,(u,t)=>at(u,t,-.06))
   for(let i=0;i<10;i++){
     let c=col(tile,m.r(.72,1.39)),rows=Array.from({length:13},()=>m.r(.72,1.47))
     m.grid(c,6,36,(u,t,k,l)=>[...at((i+u)/10,t,.038*cos(u*TAU)*t+.014*(l%3)),rows[Math.floor(l/3)]*(k===3?.43:k===1?1.52:1)*(l%3===0?.42:l%3===2?1.73:.92),k===0?0x84938c:c])
     let [x,y,z]=at(i/10,1,.01)
     m.rod(0x293f3a,[x,y,z-.06],[x,y,z+.045],.058)
     m.rod(0x557168,[x,y,z+.045],[x,y,z+.054],.043)
   }
   const rib=Array.from({length:16},(_,i)=>at(0,i/15,.072))
   rib.push([-1.12,3.91,2.71],[-1.14,4.013,2.79])
   m.tube(0x464647,rib,.086,8);m.tube(edge,rib.map(([x,y,z])=>[x,y+.066,z]),.045,7)
   for(let l=0;l<6;l++)m.oval(edge,...rib[5+l*2],.073,.087,.073,0,6,4)
   m.tube(black,Array.from({length:17},(_,i)=>at(i/16,1,-.082)),.067,8)
 })
 m.lathe(edge,0,5.04,0,[[0,.23],[.11,.21],[.16,.096],[.24,.145],[.31,.07],[.45,.06]])
 m.oval(0xb4a984,0,5.51,0,.13)
}
function gate(m){
 roof(m,3.28,6.37,3.18,1.28,.194,0x34554e)
 for(let i of [-1,1]){
   m.at(i*2.48,0,0,i*PI/2,()=>{
     for(let j of [-1,1])pillar(m,.92*j,0,0,3.39,.126)
     m.box(wall,0,1.57,.14,1.88,3.14,.24)
     m.box(dark,0,3,.11,2.24,.23,.31)
     m.box(wall,0,1.13,1.02,.35,2.26,1.63)
     m.box(iron,0,.27,1.05,.46,.54,1.82)
     for(let k of [0,PI])m.at(0,0,0,k,()=>row(m,.06,(k?.0:0)+.31,1.92,.49,0x746f63,4,5))
     m.at(0,2.48,1.04,PI/2,()=>roof(m,0,1.85,1.1,.31,.156))
     oct(m,stone,0,.125,-.39,.51,.25,.46,.07)
     for(let k of [-1,1])m.beam(wood,[k*.93,2.84,0],[k*1.39,3.28,0],.115)
   })
   m.box(post,0,3.04,i*.91,5.16,.27,.2)
   m.box(dark,0,3.25,i*.91,5.89,.18,.24)
 }
}
function tower(m){
 m.kind=2
 for(let j=0;j<14;j++)for(let side=0;side<4;side++)m.at(0,0,0,side*PI/2,()=>{
  let z=1.934-.032*j
  row(m,j*.194,z,z*2,.194,0x857f6c,1,j%2?7:8)
 })
 oct(m,slate,0,.1,0,4.13,.24,4.13,.07)
 m.box(wall,0,4.56,0,2.94,3.96,2.94)
 for(let a=0;a<4;a++)m.at(0,0,0,a*PI/2,()=>{
   for(let j=0;j<16;j++)m.box(col(wood,m.r(.84,1.23)),(j-7.5)*.185,2.994,1.49,.178,.7,.085)
   for(let h of [2.68,3.31,6.21,6.53])m.box(dark,0,h,1.49,3.04,.084,.126)
   for(let s of [-1,1]){
    m.box(0x978871,1.28*s,5.46,1.48,.33,1.54,.04)
    for(let i=0;i<11;i++)m.box(slate,1.28*s,4.88+i*.115,1.51,.186,.025,.02,0,i%2?.51:-.51)
    m.box(wood,s*1.46,4.54,1.46,.074,3.9,.082)
   }
   if(a%2===0){
    m.box(teal,0,5.37,1.51,.94,1.39,.092)
    for(let s of [-1,1]){
     m.box(brass,.407*s,5.37,1.565,.027,1.27,.03)
     m.box(brass,0,5.37+s*.62,1.565,.84,.028,.03)
     for(let j=0;j<3;j++)m.box(brass,0,5.37+s*.275+(j-1)*.126,1.567,.35,.028,.02)
     m.box(brass,0,5.37+s*.275,1.57,.033,.48,.03,0,s*.25)
    }
   }else{m.box(black,0,5.41,1.49,.49,1.07,.11);latticeAt(m,0,4.93,1.56,.45,.97)}
   for(let i=-2;i<=2;i++)m.beam(dark,[i*.62,6.23,1.46],[i*.62,6.92,1.99],.12)
   m.box(wood,0,6.92,1.82,3.94,.16,.46)
   for(let i=-3;i<=3;i++)m.box(wood,i*.65,7.31,1.943,.082,.69,.082)
   for(let h of [7.07,7.43,7.63])m.box(light,0,h,1.95,4,.066,.088)
   m.box(dark,0,7.88,1.28,2.64,1.84,.13)
   for(let i=-2;i<=2;i++)m.box(post,i*.63,7.88,1.37,.067,1.85,.073)
   for(let i=-14;i<=14;i++)m.box(wood,i*.084,8.11,1.35,.042,1.1,.03)
   for(let h of [7.56,7.94,8.52])m.box(wood,0,h,1.38,2.65,.058,.073)
 })
 m.box(dark,0,6.88,0,3.85,.14,3.85)
 roof(m,8.67,4.87,4.13,1.31,.238)
}
function latticeAt(m,x,y,z,w,h){m.at(x,y,z,0,()=>lattice(m,w,y-y,h,dark,5))}
export function fence(m){
 m.kind=1
 for(let j of [-1,0,1]){
    const u=j*1.67
    for(let k of [.238,.699])for(let s of [-1,1])m.beam(0xbaa178,[u+s*.11,k+.12,.119],[u-s*.11,k-.11,.119],.023)
    if(j===0)m.box(wood,0,.483,0,.126,.96,.143,0,-.085)
 }
 for(let a of [-1,1]){
   m.box(wood,1.68*a,.461,0,.128,.922,.149,0,.059*a)
   m.box(light,1.655*a,.934,0,.12,.029,.147)
   for(let j of [.217,.31,.685,.767])m.box(dark,a*1.676,j,0,.184,.049,.232)
   const t=.455+a*.225
   for(let side of [-1,1]){
     const mid=[0,t+.008,.042],end=[1.931*side,t+.052*side,.021]
     const knot=[.96*side,t+.021*side-.043,.027]
     m.beam(wood,mid,knot,.076,.071);m.beam(wood,knot,end,.076,.071)
     for(let k of [mid,knot,end])k[1]+=.038
     m.beam(0xa38155,mid,knot,.011,.073);m.beam(0xa38155,knot,end,.011,.073)
   }
 }
}
export function deck(m,dock=false){
 const r=m.r,w=dock?10.69:9.65,d=dock?3.28:1.42
 m.kind=1
 for(let s of [-1,1]){
   m.box(dark,0,.144,s*d*.39,w,.22,.14)
   for(let i=-2;i<=2;i++){
    const x=i*w*.229,z=s*d*.436
    m.rod(dark,[x,dock?-1.18:-.517,z],[x,.62,z],.083)
    for(let j=0;j<3;j++)m.rod(light,[x,.418+j*.048,z],[x,.45+j*.048,z],.088)
    m.box(wood,x,.207,0,.112,.109,d+.32)
   }
 }
 if(dock){
   for(let i=-23;i<=23;i++)m.box(col(0x766451,r(.61,1.19)),w*i/47,.308+r(-.016,.016),0,w/47-.016,.093,d+r(-.11,.12))
   for(let i=0;i<27;i++)m.box(col(0x857058,r(.68,1.12)),4.29,.31+r(-.01,.01),d/2+.094+i*.191,2.124,.082,.181)
   for(let i of [3.33,5.21])for(let j of [1.9,4.08,6.52])m.rod(wood,[i,-.48,j],[i,.59,j],.093)
 }
 else for(let j=-3;j<=3;j++)for(let i=-1;i<=1;i++){
   const x=i*w/3+r(-.09,.09),z=j*d/7
   m.box(col(0x71695b,r(.51,1.33)),x,.314+r(-.016,.011),z,w/3+r(-.22,.06),.092,.183,r(-.023,.023))
   for(let s of [-1,1])m.oval(iron,x+s*1.42,.365,z,.018,.008,.018,0,5,3)
 }
}
export function steps(m){
 m.kind=5
 for(let i=0;i<6;i++){
    oct(m,col(0x7a786f,m.r(.63,1.15)),m.r(-.066,.05),.069*(6-i),.379*(i-2.5),1.22+m.r(0,.16),.138*(6-i),.426,.092)
    for(let k=0;k<15;k++)m.oval(col(0x5d7423,m.r(.43,1.44)),m.r(.26,.576)*cos(i*PI),.139*(6-i),.379*(i-2.5)+m.r(-.14,.174),m.r(.02,.104),.009,.038,0,5,4)
 }
}
function city(m){
 cityBase(m)
}
function cityBase(m){
 m.kind=2;m.box(slate,0,1.98,0,8.96,3.96,2.15)
 for(let a of [0,PI])m.at(0,0,0,a,()=>{
   row(m,0,1.08,8.94,3.96,0x666669,14,12)
   m.box(stone,0,3.97,1.05,9,.18,.31)
 })
 for(let j=-4;j<=4;j++){
  for(let k=-1;k<=1;k++)oct(m,col(slate,m.r(.9,1.52)),j,4.006,k*.65,.983,.093,.631,.039)
  m.box(0x898780,j,4.26,-.861,.68,.46,.42);m.box(stone,j,4.51,-.861,.72,.072,.49)
  m.box(stone,j,4.134,.91,.85,.161,.36)
 }
}
export function house(m,wide=5.7){
 m.kind=1;m.box(wall,0,1.55,0,wide,2.98,3.76)
 for(let a of [0,PI,PI/2,-PI/2])m.at(0,0,0,a,()=>{
   let w=a===0||a===PI?wide:3.76,z=w===wide?1.89:wide/2
   row(m,0,z,w,.45,slate,3,10)
   for(let h of [.48,2.7,2.99])m.box(wood,0,h,z,w+.13,.15,.143)
   for(let i=-2;i<=2;i++)m.box(dark,i*w/4,1.62,z,.132,2.74,.162)
   for(let s of [-1,1]){
     m.box(black,w*s*.349,1.69,z+.028,.84,1.25,.108);latticeAt(m,w*s*.349,1.07,z+.11,.87,1.26)
     if(a===0||a===PI){
       m.box(wood,s*.527,1.403,z+.114,1.01,2.53,.094)
       latticeAt(m,s*.527,1.19,z+.177,.95,1.41);m.ring(brass,s*.13,1.157,z+.201,.061,.065,.013)
     }
   }
 })
 m.box(dark,0,3,0,wide+.99,.2,4.41);roof(m,3.19,wide+1.13,5.11,1.63,.23)
}
export function building(m,id){
 if(id===2)pavilion(m)
 if(id===3)gate(m)
 if(id===4)fence(m)
 if(id===5)steps(m)
 if(id===6||id===7)deck(m,id===7)
 if(id===8)tower(m)
 if(id===10)oct(m,0x51575b,0,.005,0,.751,.026,.751,.024)
 if(id===11){row(m,0,0,4.2,1.45,0x4a4940,5,9);m.box(0x3e3c34,0,.696,-.326,4.23,1.38,.64)}
 if(id===12)city(m)
 if(id===14)m.kind=2
 if(id===14)for(let i=-2;i<=2;i++)for(let j=-2;j<=2;j++)oct(m,col(0x666866,m.r(.67,1.31)),i*.706,.01,j*.706,.678,.061,.678,.027)
 if(id===110)house(m)
}
