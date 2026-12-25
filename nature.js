import {T,PI,TAU,sin,cos,mix,abs,pow,min,max,clamp,col,wood,dark,brass,iron,light,ink,stone,slate,red,cream,teal,oct} from './shape.js'
export function rock(m,x,y,z,w,h,d,c=0x747064,a=0){
 const r=m.r,n=7,bias=r(-.18,.15)
 m.kind=5
 const off=Array.from({length:n},()=>r(.73,1.22))
 m.at(x,y,z,a,()=>{
   const rows=[[-.045,.93],[.23,1],[.77,.83],[.94,.62],[1,.28],[1.02,0]]
   const points=rows.map(([v,s],j)=>off.map((a,i)=>{
     const k=TAU*i/n,e=j===5?0:r(-.091,.091),t=s*a
     return [w*(t*cos(k)+bias*v),h*(v+e),d*(t*sin(k)-.1*v)]
   }))
   for(let j=0;j<rows.length-1;j++)for(let i=0;i<n;i++){
    const k=(i+1)%n,lo=points[j],hi=points[j+1],f=col(c,r(.58,1.41))
    m.face(f,[lo[i],hi[i],hi[k]],[.31+.18*j,.98+.092*j,1.07+.085*j])
     m.face(f,[lo[i],hi[k],lo[k]],[.27+.14*j,.85+.066*j,.45+.117*j])
   }
 })
}
export function grass(m,x,z,w,h,c,y=0,n=10){
 const r=m.r
 for(let i=0;i<n;i++){
  let a=r(0,TAU),u=cos(a),v=sin(a),l=w*r(.12,1),d=r(.014,.043)*min(2,h*3),p=x+r(-w*.25,w*.25),q=z+r(-w*.28,w*.28),t=h*r(.45,1.13)
  m.face(col(c,r(.58,1.22)),[[p-v*d,y,q+u*d],[p+v*d,y,q-u*d],[p+.41*l*u+v*d*.7,y+.76*t,q+.41*l*v-u*d*.7],[p+u*l,y+t,q+v*l],[p+.4*l*u-v*d*.7,y+.76*t,q+.41*l*v+u*d*.7]],[.36,.36,.73,1.17,.91])
 }
}
function leaf(m,x,y,z,w,h,d,a,c){
 const u=cos(a),v=sin(a)
 m.face(c,[[x-u*w,y,z-v*w],[x-d*v,y+h*.36,z+d*u],[x+u*w,y+h,z+v*w],[x+d*v,y+h*.35+.028,z-d*u]],[.72,.79,1.27,.82])
}
function tuft(m,x,y,z,w,h,d,c,n=124,snow=false){
 const r=m.r
 m.oval(col(c,.42),x,y-h*.12,z,w*.74,h*.72,d*.72,0,8,5)
 for(let i=0;i<n;i++){
   const a=r(0,TAU),b=r(-1,1),dist=r(.68,1.12),k=Math.sqrt(1-b*b)*dist
   const u=x+w*k*cos(a),v=y+h*b,t=z+d*k*sin(a),s=r(.047,.133)*min(1.4,.5+w)
   const color=col(snow&&b>-.23?0xbac8d2:c,r(.61,1.66)*(.947+b*.57))
   leaf(m,u,v,t,s,r(-s,s*.62),s*r(.35,.75),a+r(-1,1),color)
   if(i%4===0)leaf(m,u,v,t,s*.9,s*.37,s*.44,a+.9,col(color,.84))
 }
}
function tree(m,snow=false,distant=false){
 const r=m.r
 m.kind=1
 const bark=snow?0x847c70:0x493c2e
 for(let j=0;j<11;j++){
   let a=j*TAU/11,u=cos(a),v=sin(a),d=r(.85,1.84)
   m.tube(col(bark,r(.63,1.25)),[[u*d,.009,v*d],[u*d*.63,.157,v*d*.6],[.31*u,.55,.3*v],[.12*u,1.53,.12*v],[.25,2.63,.09]],[.028,.116,.21,.19,.143],7)
 }
 m.kind=0
 for(let i=0;i<28;i++){
   const a=TAU*i/28,w=.31+i%5*.27
   grass(m,cos(a)*w,sin(a)*w,.377,.24,snow?0xbbc6c7:0x556d29,.003,6)
 }
 m.tube(bark,[[0,0,0],[-.08,1.2,.07],[.247,2.3,.14],[-.19,3.51,.22],[.21,5.01,0],[0,6.35,0]],[.54,.41,.335,.261,.153,.075],12)
 for(let j=0;j<16;j++){
  let a=2.399*j+1,u=cos(a),v=sin(a),h=2.86+j*.258+r(-.18,.28),d=(j>11?(16-j)*.53:r(2.13,3.38)),x=u*d,z=v*d
  let start=[.14*sin(h),h-1.52,.08],knot=[x*.41,h-.65,z*.39]
  m.tube(col(bark,r(.76,1.18)),[start,knot,[x*.74,h-.46,z*.72],[x,h-.02,z]],[.18,.129,.084,.041],7)
  for(let i=-1;i<=1;i++){
    let xx=x*.91+i*v*.7,zz=z*.91-i*u*.78,yy=h+r(-.3,.45)
    m.tube(bark,[knot,[xx*.7,yy-.42,zz*.71],[xx,yy,zz]],[.074,.046,.014],5)
    if(!snow&&i===1&&j%3===0)for(let k=0;k<4;k++)m.rod(0x58442d,[xx+.044*k,yy,zz],[xx+.044*k,yy-r(.79,2.46),zz],.013,4,.005)
    const c=[0x295933,0x407842,0x266549,0x427636,0x315e39][(j+5+i)%5]
    tuft(m,xx,yy*1.045,zz,r(.84,1.26),r(.412,.699),r(.79,1.24),col(snow?0xd6dfed:c,.84+j*.044),distant?37:snow?167:197,snow)
  }
 }
}
function bamboo(m){
 const r=m.r
 for(let j=0;j<5;j++){
  const x=r(-1.45,-1.12),z=r(-.21,.22),h=4.12+j*.371+r(-.151,.16),dx=.143+j*.049+r(-.032,.041)
  for(let i=0;i<11;i++){
   const y=h*i/11,b=h*(i+1)/11,p=[x+y*dx,y,z],e=[x+b*dx,b,z]
   m.rod(col(0x658037,r(.73,1.1)),p,e,.048-i*.002,7)
   m.rod(0x9ab454,e,[e[0],e[1]+.024,e[2]],.05-i*.002,7)
   if(i<(j<2?5:7))continue
   let a=i*2.399+j,w=r(.687,1.34),u=cos(a)>0?w*(1.27+.52*cos(a)):w*.613*cos(a),v=w*.877*sin(a)
   m.tube(0x577134,[p,[p[0]+u*.58,y+.43,z+v*.63],[p[0]+u,y+.36,z+v]],[.025,.015,.003],5)
   for(let k=0;k<26;k++){
     let t=r(.33,1.13)
     leaf(m,p[0]+t*u,y+.37+r(-.156,.17),z+t*v,r(.135,.324),r(-.416,.174),.035,a+r(-1.4,1.4),col(0x689338,r(.43,1.28)))
   }
  }
 }
}
export function vine(m,x,h,z,s=1){
 const r=m.r
 for(let i=0;i<12;i++){
   let a=x+r(-.72,.72)*s,l=r(.59,1.98)*s,b=r(-.31,.31)
   const curve=t=>[a+b*sin(t*3)*s,h-l*t,z+.11*cos(t*4)]
   m.tube(0x474d23,[curve(0),curve(.35),curve(.7),curve(1)],.013,4)
   for(let j=0;j<16;j++){
    const t=j/16,p=curve(t);leaf(m,p[0]+(j%2?.043:-.043),p[1],p[2],.126*(1-t*.54)*s,-.093,.082*s,r(0,TAU),col(0x49751e,r(.51,1.43)))
   }
 }
}
function cliff(m,x=0,y=0,z=0,n=6,s=1){
 for(let i=0;i<n;i++){
  let u=x+(i-n/2+.5)*1.11*s,h=m.r(4.15,5.83)*s
  rock(m,u,y,z,.934*s,h,1.147*s,0x666458,.05)
  rock(m,u+.24,y,z+.64,.62*s,h*m.r(.45,.96),.65*s,0x777062)
  rock(m,u-.11,y+h*.88,z-.43,.81*s,h*.177,.93*s,0x586039)
  for(let j=0;j<5;j++)rock(m,u+m.r(-.58,.58)*s,y,z+m.r(.68,1.63)*s,m.r(.17,.49)*s,m.r(.28,1.01)*s,.46*s)
  if(i%2===1)vine(m,u,h+y-.05,z+.89,s*.8)
 }
}
function cave(m){
 m.kind=2
 m.face(0x141411,[[-2,0,-1],[-2,1.2,-1],[-1.4,2.94,-1],[0,3.64,-1],[1.41,2.97,-1],[2.22,1.1,-1],[2.22,0,-1]])
 for(let i=0;i<13;i++){
  let t=i*PI/12
  rock(m,2.43*cos(t),2.91*sin(t)-.24,-.01,.932,1.636,1.78,0x544437,t)
 }
 for(let s of [-1,1])for(let i=0;i<4;i++){
  let x=s*(2.76+i*.55)
  rock(m,x,0,0,1.1,4.03+i*.32,1.24,0x716450)
  for(let j=0;j<4;j++)rock(m,x+m.r(-.53,.53),0,m.r(.7,1.91),.66,m.r(.43,2.15),.63)
  const a=i%2?7.52:6.71
  for(let j=0;j<10;j++)m.tube(0x493c2c,[[x-.25*s+.05*j,a,-.52],[x-.49*s+.082*j,4.76,.34],[x-.67*s+.17*j,2.21,1.11],[x+s*(j-4)*.29,.1,2.41]],[.195,.18,.114,.035],6)
  for(let j=0;j<5;j++)tuft(m,x+m.r(-.97,.95),a+m.r(-.76,1.58),m.r(-1.6,1.24),1.15,1.31,1.16,0x3b5223,125)
  vine(m,x,a,1.18,1.43)
 }
 for(let s of [-1,1]){
  for(let i=0;i<15;i++){
    const a=i*.271,dx=i*.046
    m.tube(col(0x695640,m.r(.54,1.29)),[[s*(.54+a),6.56,0],[s*(.11+dx),4.64,1.19],[s*(1.25+dx),3.61+.12*sin(a),1.71],[s*(1.86+dx+.12*cos(a)),2.58,1.92],[s*(2.36+dx),1.67,2.02],[s*(2.72+dx*2.3),.67,2.489],[s*(2.381+dx*4),.051,3.13]],[.29,.28,.19,.16,.13,.092,.029],6)
  }
  for(let j=0;j<7;j++)grass(m,s*m.r(2,4.1),m.r(2,2.96),.51,.69,0x52602b,0,13)
 }
 for(let j=0;j<8;j++)tuft(m,m.r(-2,2),m.r(5.31,8.54),m.r(-1.66,.57),1.95,1.17,1.65,0x46552b,156)
}
export function nature(m,id){
 const r=m.r
 if(id===9)cave(m)
 if(id===16)cliff(m,0,0,0,5,.955)
 if(id===17){
  rock(m,0,0,0,.967,3.19,.89,0x837864,.36)
  rock(m,-.473,0,.33,.694,2.24,.792,0x716951)
  for(let j=0;j<13;j++)rock(m,r(-.97,.97),0,r(.44,1.13),r(.076,.397),r(.15,.68),.319)
  for(let j=0;j<14;j++)grass(m,r(-1.06,1.06),r(-.6,1.21),.33,r(.21,.53),0x68682a)
 }
 if([18,24,118,124].includes(id))tree(m,id===24||id===124,id>100)
 if(id===19)bamboo(m)
 if(id===20)for(let i=0;i<11;i++){
   const x=r(-.668,.639),z=r(-.43,.54),h=r(.51,1.77)
   m.rod(0x5c4728,[0,0,0],[x,h,z],.029,6)
   tuft(m,x,h,z,.397,.423,.349,col(0x537e14,r(.61,1.18)),62)
 }
 if(id===21){
  for(let j=0;j<17;j++){
   const a=r(0,TAU),w=r(.28,.816),h=r(.626,1.496)
   m.tube(col(0x486928,r(.58,1.11)),[[0,0,0],[w*.34*cos(a),h*.731,w*.39*sin(a)],[w*.77*cos(a),h,w*.731*sin(a)],[w*cos(a),h*.922,w*sin(a)]],[.021,.027,.015,.001],4)
  }
  for(let s of [-1,1]){
   m.tube(0x827741,[[0,0,0],[.151*s,.97,.08],[.38*s,1.96,0]],.012,5)
   m.rod(0xd7d29d,[.38*s,1.96,0],[.44*s,2.32,0],.04,6,.012)
  }
 }
 if(id===22)for(let j=-8;j<=8;j++)for(let k=-6;k<=6;k++){
    let x=j*.179+r(-.04,.04),z=k*.194,h=r(.552,1.159)
    grass(m,x,z,.29,h,col(0x9c963f,r(.78,1.34)),0,5)
    m.tube(0xb29546,[[x,0,z],[x+.041,h,z],[x+.112,h+.1,z],[x+.195,h+.013,z]],[.012,.014,.035,.017],4)
 }
 if(id===23){vine(m,0,2.71,0,1.33);for(let i=0;i<m.pos.length;i+=3){m.pos[i]*=.814;m.pos[i+1]*=1.092}}
 if(id===13)m.box(0x777052,0,-.02,0,1.067,.029,2.08)
 if(id===13)for(let i=0;i<80;i++)grass(m,r(-.5,.5),r(-.99,.99),.082,.093,col(0x687728,r(.7,1.28)),0,3)
 if(id===115)for(let i=0;i<50;i++)grass(m,r(-.78,.78),r(-.72,.72),.159,r(.13,.37),col(0x687632,r(.72,1.21)),0,6)
}
