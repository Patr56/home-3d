import {orchard} from './orchard.js'
import {meter} from './exterior.js'
import {hinge} from './yard-doors.js'
import {flagstones} from './flagstone.js'
import {planting} from './planting.js'
import {garden} from './garden.js'
import {plunge} from './plunge.js'
import {addParking} from './parking.js'
import {barbecue} from './bbq.js'
import {bath} from './bath.js'
import {bathLayouts,defaultBath} from './bath-layouts.js'
import { defaultLayout, layoutSpec, workshop } from './workshop.js'
import { carport } from './carport.js'
import { cabin } from './cabin.js'
import { buildHatch, irrigation } from './utilities.js'
import { greenhouse } from './greenhouse.js'
import * as T from 'three'
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js'
import { buildHouse } from './house.js'
import { settings as s, postWidth } from './settings.js'
import survey from './survey.json' with {type:'json'}

export function placedBath(choice){
 const unit=bath(choice)
 unit.rotation.y=-Math.PI/2
 unit.position.set(survey.width-s.bath.streetGap,0,s.bath.northGap+(7-bathLayouts[choice].length)/2)
 return unit
}

export function buildSite(slope,layout=defaultLayout,choice=defaultBath) {
 const root=new T.Group()
 root.name='Дом и участок'
 function group(name){const g=new T.Group();g.name=name;root.add(g);return g}
 const optional=group('assumptions'), dims=group('dimensions')
 dims.visible=false
 const {width:w,depth:d}=survey, {houseX:x,houseZ:z,apron:a,fenceHeight:f}=s
 const house=buildHouse()
 house.position.set(x,0,z);root.add(house)
 const batches=new Map()
 function box(g,c,u,v,b,h,l,y=h/2){
  if(!batches.has(g))batches.set(g,new Map())
  const m=batches.get(g)
  if(!m.has(c))m.set(c,[])
  m.get(c).push(new T.BoxGeometry(b,h,l).translate(u,y,v))
 }
 const ground=group('Участок и отмостка')
 box(ground,0x92755c,w/2,d/2,w,s.fill,d,-s.fill/2-.035)
 box(ground,0x91aa69,w/2,d/2,w,.035,d,-.0175)
 // Pairs of 2:1 pavers turn by 90 degrees in adjacent squares.
 // Use the same origin and colour on both sides of every region boundary.
 const curb=.05, moduleSize=.2, gap=.0018
 const palette=[0xd4a458,0xdbae64,0xd8a961,0xe0b669].map(c=>new T.Color(c))
 const left=x-4-a, right=x+4+a, front=x+7+s.terraceApron
 const ox=left+curb,oz=z-7-a+curb
 function paving(g,beds,regions){
  for(const [l,t,r,b] of beds)box(g,0x938e83,(l+r)/2,(t+b)/2,r-l,.038,b-t)
  const p=[],col=[],y=.043
  for(const [x1,z1,x2,z2] of regions){
   for(let i=Math.floor((x1-ox)/moduleSize);ox+i*moduleSize<x2;i++){
    for(let j=Math.floor((z1-oz)/moduleSize);oz+j*moduleSize<z2;j++){
     const alongX=(i+j)%2===0
     const w=alongX?moduleSize:moduleSize/2,h=alongX?moduleSize/2:moduleSize
     for(let k=0;k<2;k++){
      const u=ox+i*moduleSize+(alongX?0:k*w),v=oz+j*moduleSize+(alongX?k*h:0)
      const l=Math.max(x1,u+gap),r=Math.min(x2,u+w-gap)
      const t=Math.max(z1,v+gap),b=Math.min(z2,v+h-gap)
      if(r-l<1e-6||b-t<1e-6)continue
      const hash=Math.imul(2*i+k,73856093)^Math.imul(j,19349663)
      const c=palette[(hash>>>8)&3]
      p.push(l,y,t,l,y,b,r,y,b,l,y,t,r,y,b,r,y,t)
      for(let n=0;n<6;n++)col.push(c.r,c.g,c.b)
     }
    }
   }
  }
  const geo=new T.BufferGeometry()
  geo.setAttribute('position',new T.Float32BufferAttribute(p,3))
  geo.setAttribute('color',new T.Float32BufferAttribute(col,3));geo.computeVertexNormals()
  const mesh=new T.Mesh(geo,new T.MeshStandardMaterial({vertexColors:true}))
  mesh.receiveShadow=true;mesh.name='Мощение';g.add(mesh)
 }
 const apron=[
  [left,z-7-a,right,z+7+a],
  [right,z-6.29-a,x+5.7+a,z-3.29+a],
  [right,z+1-a,front,z+6+a]
 ]
 paving(ground,apron,apron.map(([l,t,r,b],i)=>[
  i===0 ? l+curb : l-curb,t+curb,r-curb,b-curb
 ]))
 const [p,pw]=s.pedestrian,[v,vw]=s.vehicle,[n,nw]=s.neighbour
 const mid=p+pw/2, half=s.pathWidth/2
 const joint=n+nw/2, west=joint-half, east=joint+half
 // Fill between the two wings and the path, up to the far edge of the gate walk.
 const top=z-3.29+a, shoulder=z+1-a, bottom=z+2.085
 const bay=x+5.7+a
 const paths=[
  [right,top,west,shoulder],
  [front,shoulder,west,bottom],
  [west,0,east,Math.max(bottom,mid+half)],
  [east,mid-half,w,mid+half]
 ]
 // Keep the original path grid and curbs on the lawn only.
 paving(optional,paths,[
  [right-curb,top-curb,bay-curb,shoulder+curb],
  [bay-curb,top+curb,west+curb,shoulder+curb],
  [front-curb,shoulder+curb,west+curb,bottom-curb],
  [west+curb,curb,east-curb,Math.max(bottom,mid+half)-curb],
  [east-curb,mid-half+curb,w-curb,mid+half-curb]
 ])
 // The photo looks along the rear wall toward the south fence. The door faces the house.
 const wc=new T.Group()
 wc.name='Уличный туалет'
 optional.add(wc)
 const {setback,width:W,depth:D,height:H}=s.toilet
 // Measure from fence lines to outer corner trim and side boards, excluding roof overhang.
 const wcX=setback+D/2+.030, wcZ=d-s.toilet.sideSetback-W/2-.011
 wc.position.set(wcX,0,wcZ)
 const wood=0xb17a4b, edge=0x67343a, dark=0x302a2c, rise=.13
 const frontX=D/2
 box(wc,dark,0,0,D,.10,W,.07)
 wc.userData.threshold=[frontX,0]
 const halfLeaf=.34, header=H-.39
 const wcDoor=hinge(wc,4,frontX+.032,-halfLeaf,1)
 box(wc,edge,-frontX+.02,0,.032,H-rise-.12,W-.01,(H-rise+.12)/2)
 for(const side of [-1,1])box(wc,edge,0,side*(W/2-.022),D,H-rise-.12,.03,(H-rise+.12)/2)
 for(let i=0;i<8;i++)box(wc,wood,(i+.5)*D/8-frontX,0,D/8-.005,.022,W-.055,.126)

 // Illustrative wood-clad bench and seat, with an open standing area.
 box(wc,wood,-.34,0,.44,.385,W-.082,.33)
 box(wc,0xe0b57c,-.34,0,.48,.037,W-.082,.54)
 for(const [color,r,y] of [[0xf4eee2,.199,.582],[0x453731,.141,.605]]){
   const rim=new T.Mesh(new T.CylinderGeometry(r,r,.044,40),new T.MeshStandardMaterial({color}))
   rim.position.set(-.33,y,0)
   wc.add(rim)
 }
 box(wc,0xe0b57c,-.462,0,.18,.035,W-.11,1.52)
 box(wc,dark,.08,.455,.14,.12,.064,.83)
 box(wc,0xf3edda,.08,.384,.115,.115,.107,.82)
 const boards=[0xb17a4b,0xb98555,0xad7549,0xc08d60]
 const pitch=(H-rise-.12)/16
 for(let i=0;i<16;i++){
  const y=.12+pitch*(i+.5)
  for(const sign of [-1,1]){
   box(wc,boards[i%4],0,sign*W/2,D,pitch-.004,.022,y)
   const top=Math.min(header,.12+pitch*(i+1))
   const bottom=.12+pitch*i
   if(top>bottom+.004)box(wc,boards[i%4],frontX,sign*(W/2+halfLeaf)/2,.038,top-bottom-.004,W/2-halfLeaf,(top+bottom)/2)
  }
  box(wc,boards[i%4],-frontX,0,.022,pitch-.004,W,y)
 }
 for(const sign of [-1,1]){
  for(const side of [-1,1]){
   const h=side>0?H:H-rise
   box(wc,edge,side*frontX,sign*(W/2-.022),.06,h-.075,.06,(h+.075)/2)
  }
  box(wc,edge,frontX+.035,sign*(halfLeaf+.034),.062,header-.08,.058,(header+.08)/2)
 }
 // Three round vents cut through the board above the door.
 const board=new T.Shape()
 board.moveTo(-W/2,header);board.lineTo(W/2,header);board.lineTo(W/2,H);board.lineTo(-W/2,H);board.closePath()
 for(const u of [-.26,0,.26]){
   const hole=new T.Path()
   hole.absarc(u,H-.182,.044,0,Math.PI*2,true)
   board.holes.push(hole)
 }
 const vents=new T.Mesh(new T.ExtrudeGeometry(board,{depth:.036,bevelEnabled:false}).rotateY(Math.PI/2),new T.MeshStandardMaterial({color:wood}))
 vents.name='Три отдушины'
 vents.position.x=frontX-.018
 vents.castShadow=vents.receiveShadow=true
 wc.add(vents)
 box(wc,edge,frontX+.035,0,.074,.054,2*halfLeaf+.18,header+.023)
 box(wc,edge,frontX+.009,0,.06,.054,W,H-.027)
 for(const y of [H-.11,H-.25])box(wc,0x875338,frontX+.019,0,.004,.004,W-.06,y)
 const plank=2*halfLeaf/5
 box(wcDoor,0x604129,-.021,halfLeaf,.024,header-.132,2*halfLeaf-.01,(header+.12)/2)
 for(let i=0;i<5;i++){
  box(wcDoor,boards[(2+i*3)%4],0,plank*(i+.5),.032,header-.132,plank-.004,(header+.12)/2)
  for(let n=0;n<3;n++){
   const knot=new T.Mesh(new T.SphereGeometry(.014,8,6),new T.MeshStandardMaterial({color:0x805436}))
   knot.scale.set(.32,.68,1)
   knot.position.set(.015,(.22+((17*i+31*n)%76)*.019),plank*(i+.5+.28*Math.sin(i+3*n)))
   wcDoor.add(knot)
  }
 }
 for(const y of [.37,header-.39]){
  box(wcDoor,dark,.027,.121,.022,.053,.27,y)
  box(wcDoor,dark,.026,0,.042,.084,.035,y)
  box(wcDoor,dark,.028,.25,.021,.054,.054,y)
  for(const u of [.05,.15,.25])box(wcDoor,0x82766c,.041,u,.009,.012,.012,y)
 }
 for(const side of [-1,1]){
  box(wcDoor,dark,side*.063,.59,.024,.15,.021,.96)
  for(const y of [.89,1.03])box(wcDoor,dark,side*.037,.59,.06,.02,.023,y)
 }
 box(wcDoor,0x766361,.045,.663,.04,.034,.138,.99)
 box(wcDoor,0xc3ac87,.032,halfLeaf,.032,.144,.33,header-.205)
 for(const u of [.2,.48])box(wcDoor,dark,.051,u,.007,.012,.012,header-.205)
 const angle=Math.atan(rise/D)
 for(const sign of [-1,1]){
  const gable=new T.BufferGeometry()
  const zSide=sign*W/2
  gable.setAttribute('position',new T.Float32BufferAttribute([-frontX,H-rise,zSide,frontX,H-rise,zSide,frontX,H,zSide],3))
  gable.computeVertexNormals()
  const face=new T.Mesh(gable,new T.MeshStandardMaterial({color:wood,side:T.DoubleSide}))
  face.castShadow=face.receiveShadow=true
  wc.add(face)
 }
 const lid=new T.Mesh(new T.BoxGeometry((D+.16)/Math.cos(angle),.055,W+.15),new T.MeshStandardMaterial({color:dark}))
 lid.rotation.z=angle
 lid.position.y=H-rise/2+.025
 lid.castShadow=lid.receiveShadow=true
 wc.add(lid)
 // Ribbed galvanised compost bin, on the south side of the WC.
 const bin=new T.Group()
 bin.name='Компостер'
 const {size,height}=s.compost, binHalf=size/2
 bin.position.set(s.compost.x,0,s.compost.z)
 optional.add(bin)
 const zinc=0xa9b8bf, rim=0x76888f
 for(const sign of [-1,1]){
  for(const side of [-1,1])
   box(bin,rim,sign*(binHalf-.023),side*(binHalf-.023),.046,height,.046)
  for(const along of [false,true]){
   function strip(color,offset,span,h,t,y){
    const u=sign*(binHalf-offset)
    box(bin,color,along?0:u,along?u:0,along?span:t,h,along?t:span,y)
   }
   strip(zinc,.029,size-.085,height-.02,.012,height/2)
   for(let i=0;i<8;i++){
    const y=height*(i+.5)/8
    strip(0xb9c6ca,.016,size-.09,.038,.016,y)
   }
   for(const y of [.018,height/2,height-.018])
    strip(rim,.021,size-.092,.036,.042,y)
  }
 }
 // Uneven fill, recessed beneath the folded steel rim.
 const soil=new T.PlaneGeometry(size-.065,size-.065,16,16).rotateX(-Math.PI/2)
 const pos=soil.attributes.position
 for(let i=0;i<pos.count;i++){
  const u=pos.getX(i),v=pos.getZ(i)
  pos.setY(i,height*.79-.21*(u*u+v*v)+.024*Math.sin(i*37.31))
 }
 soil.computeVertexNormals()
 const fill=new T.Mesh(soil,new T.MeshStandardMaterial({color:0x58402c,roughness:1,flatShading:true}))
 fill.receiveShadow=true
 bin.add(fill)
 for(let i=0;i<28;i++){
  const u=.408*Math.sin(i*2.88),v=.41*Math.cos(i*13.4)
  box(bin,i%3?0x765034:0x998253,u,v,.052,.016,.028,height*.79-.21*(u*u+v*v)+.011)
 }
 meter(optional,box,w-5,d-.19,false)
 meter(optional,box,n+nw+1.25,.2,true)
 const metal=0x878b89
 const gateStart=v-postWidth/2, gateEnd=v+vw+postWidth/2
 const walkStart=p-postWidth/2, walkEnd=p+pw+postWidth/2
 const posts=new T.Group()
 posts.name='Столбы въезда'
 optional.add(posts)
 for(const z of [walkStart,walkEnd,gateStart,gateEnd]){
  if(posts.children.some(post=>Math.abs(post.position.z-z)<1e-6))continue
  const post=new T.Mesh(new T.BoxGeometry(postWidth,f+.07,postWidth),new T.MeshStandardMaterial({color:metal}))
  post.position.set(w,(f+.07)/2,z)
  post.castShadow=true
  posts.add(post)
  const cap=new T.Mesh(new T.BoxGeometry(postWidth,.027,postWidth),new T.MeshStandardMaterial({color:0xbcbeb9}))
  cap.position.y=(f+.07)/2+.0135
  post.add(cap)
 }
 const lines=[],seen=new Set()
 const uprights=new T.Group()
 uprights.name='Стойки забора'
 optional.add(uprights)
 // Estimated span counts between fixed corners and gate jambs.
 function upright(x,z){
  const key=x.toFixed(4)+','+z.toFixed(4)
  if(seen.has(key))return
  seen.add(key)
  box(uprights,metal,x,z,.06,f+.035,.06)
  box(uprights,0x515754,x,z,.067,.024,.067,f+.047)
  for(const y of [.15,f*.5,f-.1])box(uprights,0x636868,x,z,.065,.016,.065,y)
 }
 function fence(x1,z1,x2,z2,gate=false,side=0,spans=1){
  const L=Math.hypot(x2-x1,z2-z1),along=x1!==x2
  const count=gate?1:spans
  const street=x1===w && x2===w
  const moving=side!==0
  const leaf=moving?new T.Group():optional
  const pivot=moving?(side===1?gateStart:gateEnd):0
  const wire=moving?[]:lines
  if(moving){
   leaf.name='Створка '+side
   leaf.position.set(w,0,pivot)
   optional.add(leaf)
  }
  function beam(t,y,len,h,thick){
   box(leaf,gate?0x9ca6a3:metal,x1+(x2-x1)*t-leaf.position.x,z1+(z2-z1)*t-pivot,along?len:thick,h,along?thick:len,y)
  }
  for(let i=0;i<=count;i++){
   if(street && !gate && (i===0||i===count) && posts.children.some(post=>Math.abs(post.position.z-(i===0?z1:z2))<1e-6))continue
   if(gate)beam(i/count,f/2,.035,f,.035)
   else upright(x1+(x2-x1)*i/count,z1+(z2-z1)*i/count)
  }
  for(const y of [.09,f-.04])beam(.5,y,L,gate?.045:.007,gate?.035:.007)
  if(gate){
   beam(.5,f*.465,L,.04,.032)
   if(!moving){
    const u=along?x2-.075:x1-.044,t=along?z1+.044:z2-.075
    box(leaf,0x444443,u,t,along?.08:.044,.15,along?.044:.08,.94)
    box(leaf,metal,u-.026,t-.026,along?.16:.06,.022,along?.06:.16,.966)
   }
  }
  for(let i=0;i<L+f-.14;i+=.079){
   for(const side of [1,-1])for(const u of [Math.max(0,i-f+.14),Math.min(L,i)]){
    const t=u/L
    wire.push(x1+(x2-x1)*t-leaf.position.x,side===1?.09+i-u:f-.05-i+u,z1+(z2-z1)*t-pivot)
   }
  }
  if(moving){
   const grid=new T.BufferGeometry()
   grid.setAttribute('position',new T.Float32BufferAttribute(wire,3))
   leaf.add(new T.LineSegments(grid,new T.LineBasicMaterial({color:0x596165,transparent:true,opacity:.27,depthWrite:false})))
  }
 }
 const run=(x,z,X,Z,count)=>fence(x,z,X,Z,false,0,count)
 run(0,0,0,d,13)
 run(0,d,w,d,12)
 run(0,0,n-.03,0,9)
 fence(n+.025,0,n+nw-.025,0,true)
 run(n+nw+.03,0,w,0,3)
 // The measured vehicle opening is the clear span between the inner post faces.
 run(w,0,w,Math.min(walkStart,gateStart),4)
 const betweenStart=Math.min(walkEnd,gateEnd),betweenEnd=Math.max(walkStart,gateStart)
 if(betweenEnd-betweenStart>1e-6)fence(w,betweenStart,w,betweenEnd)
 fence(w,p+.025,w,p+pw-.025,true)
 fence(w,v+.025,w,v+vw/2-.021,true,1)
 fence(w,v+vw/2+.021,w,v+vw-.025,true,-1)
 run(w,Math.max(gateEnd,walkEnd),w,d,7)
 // Show the three openings even when the mesh is edge-on in plan view.
 for(const [u,t,b,l] of [[w,mid,.22,pw],[w,v+vw/2,.22,vw],[n+nw/2,0,nw,.22]]){
  const marker=new T.Mesh(new T.BoxGeometry(b,.05,l),new T.MeshBasicMaterial({color:0x168875}))
  marker.position.set(u,f+.04,t)
  marker.name='Проём на плане'; marker.userData.estimated=true;dims.add(marker)
 }
 const mesh=new T.BufferGeometry();mesh.setAttribute('position',new T.Float32BufferAttribute(lines,3))
 optional.add(new T.LineSegments(mesh,new T.LineBasicMaterial({color:0x596165,transparent:true,opacity:.27,depthWrite:false})))
 for(const [g,m] of batches)for(const [color,arr] of m){
  const obj=new T.Mesh(mergeGeometries(arr),new T.MeshStandardMaterial({color}))
  obj.castShadow=obj.receiveShadow=true;g.add(obj)
 }
 function label(txt,u,v,y=1.95){
  if(typeof document==='undefined')return
  const c=document.createElement('canvas');c.width=512;c.height=100
  const ctx=c.getContext('2d');ctx.font='bold 46px sans-serif';ctx.textAlign='center'
  const width=ctx.measureText(txt).width+44
  ctx.fillStyle='#153936';ctx.beginPath();ctx.roundRect(256-width/2,6,width,86,24);ctx.fill()
  ctx.fillStyle='#fff';ctx.fillText(txt,256,66)
  const map=new T.CanvasTexture(c);map.colorSpace=T.SRGBColorSpace
  const sprite=new T.Sprite(new T.SpriteMaterial({map,depthTest:false,depthWrite:false}))
  sprite.scale.set(8,1.56,1);sprite.position.set(u,y,v);sprite.renderOrder=10;dims.add(sprite)
 }
 label('≈ '+w.toFixed(1)+' м',w/2,d);label('≈ '+d.toFixed(1)+' м',0,d/2)
 label('Отмостка '+a+' м',x,z+7+a,.75)
 label('Компостер',s.compost.x,s.compost.z,height+.33)
 if(typeof document!=='undefined')dims.children.at(-1).userData.estimated=true
 label('Туалет',wcX,wcZ,H+.55)
 dims.children.at(-1)?.isSprite && (dims.children.at(-1).userData.estimated=true)
 for(const spec of s.utilities){
  const hatch=buildHatch(spec)
  const offset=spec.setback+(spec.toCenter?0:spec.diameter/2)
  const hz=spec.side==='north' ? offset : d-offset
  hatch.position.set(w-offset,0,hz)
  optional.add(hatch)
  label(spec.name,w-offset-(spec.septic?3.8:3.2),hz,.6)
  if(typeof document!=='undefined')dims.children.at(-1).userData.estimated=true
 }
 optional.add(irrigation(s.irrigation))
 const {lid:wellLid}=s.irrigation
 label('≈ Кессон',wellLid.x,wellLid.z,.68)
 if(typeof document!=='undefined')dims.children.at(-1).userData.estimated=true
 optional.add(flagstones())
 root.add(barbecue(),planting(),orchard())
 const sauna=placedBath(choice)
 root.add(sauna,plunge(west),garden(layout,choice))
 root.getObjectByName("К барбекю").visible=false
 label('Баня',sauna.position.x-2.5,s.bath.northGap+3.5,4)
 if(typeof document!=='undefined')dims.children.at(-1).userData.bath=true
 let previousEdge=d
 for(const spec of s.cabins){
  const unit=cabin(spec)
  const {length,width,alongFence,setback}=spec
  unit.rotation.y=alongFence ? -Math.PI/2 : Math.PI
  const halfZ=(alongFence?length:width)/2
  const space=spec.sideSetback ?? spec.gap
  const centerZ=previousEdge-space-halfZ
  const guideX=w-setback-1.6
  const edge=centerZ+halfZ
  const ticks=[[guideX,edge],[guideX,previousEdge]]
  for(const z of [edge,previousEdge])ticks.push([guideX-.2,z],[guideX+.2,z])
  const guide=new T.LineSegments(new T.BufferGeometry().setFromPoints(
    ticks.map(([u,t])=>new T.Vector3(u,.09,t))),
    new T.LineBasicMaterial({color:0x153936,depthTest:false}))
  guide.renderOrder=6
  guide.userData.estimated=true
  dims.add(guide)
  label(String(+space.toFixed(2)).replace('.',',')+' м',guideX,(previousEdge+edge)/2,.1)
  if(typeof document!=='undefined')dims.children.at(-1).userData.estimated=true
  previousEdge=centerZ-halfZ
  unit.position.set(w-setback-(alongFence?width:length)/2,0,centerZ)
  optional.add(unit)
  if(alongFence){
   const studio=workshop(s.workshop,layout)
   studio.rotation.y=Math.PI
   studio.position.set(w-setback-width-s.workshop.gap,0,d-s.workshop.setback)
   root.add(studio)
   label('Мастерская',studio.position.x-layoutSpec(layout).room/2,studio.position.z-1.8,4)
   if(typeof document!=='undefined')dims.children.at(-1).userData.workshop=true
  }
  if(spec.ramp){
   const canopy=carport(s.carport,slope ?? spec.rise/spec.width)
   canopy.position.set(w-s.carport.depth/2,0,previousEdge-s.carport.width/2)
   root.add(canopy)
   addParking(root,canopy)
   label('Навес '+s.carport.width+' × '+s.carport.depth+' м',canopy.position.x,canopy.position.z+1.5,4.1)
   if(typeof document!=='undefined')dims.children.at(-1).userData.carport=true
  }
  label(unit.name,unit.position.x,unit.position.z,3)
  if(typeof document!=='undefined')dims.children.at(-1).userData.estimated=true
 }
 function measurement(x1,z1,x2,z2){
  const [dx,dz]=x1===x2?[.2,0]:[0,.2]
  const points=[[x1,z1],[x2,z2]]
  for(const [u,t] of points.slice())points.push([u-dx,t-dz],[u+dx,t+dz])
  const ruler=new T.LineSegments(new T.BufferGeometry().setFromPoints(
    points.map(([u,t])=>new T.Vector3(u,.08,t))),
    new T.LineBasicMaterial({color:0x153936,depthTest:false}))
  ruler.renderOrder=6
  ruler.userData.estimated=true
  dims.add(ruler)
  const distance=+Math.hypot(x2-x1,z2-z1).toFixed(3)
  label(String(distance).replace('.',',')+' м',(x1+x2)/2,(z1+z2)/2,.08)
  if(typeof document!=='undefined')dims.children.at(-1).userData.estimated=true
 }
 measurement(east,mid-half-.5,w,mid-half-.5)
 // Measure to the cabin wall from the outer (left) curb, including the path.
 const guideX=w-s.cabins[1].setback-s.cabins[1].length+.65
 measurement(guideX,mid-half,guideX,previousEdge)
 const gh=s.greenhouses
 for(let i=0;i<2;i++){
  const unit=greenhouse(gh,i)
  unit.name='Теплица '+(i+1)
  unit.position.set(gh.setback+gh.length/2,0,gh.startZ+gh.width/2+i*(gh.width+gh.gap))
  optional.add(unit)
  label(unit.name,unit.position.x,unit.position.z,gh.height+.35)
  if(typeof document!=='undefined')dims.children.at(-1).userData.estimated=true
 }
 const shift=v>p?1:-1
 label('К соседям',n+nw/2,0);label('Калитка',w,mid-shift*.65);label('Ворота',w,v+vw/2+shift*.65)
 for(const obj of dims.children.slice(-3))obj.userData.estimated=true
 const outline=new T.BufferGeometry().setFromPoints(survey.outline.map(([x,z])=>new T.Vector3(x,.07,z)))
 const contour=new T.LineLoop(outline,new T.LineBasicMaterial({color:0xff7822,depthTest:false}))
 contour.renderOrder=5;dims.add(contour)
 return root
}
