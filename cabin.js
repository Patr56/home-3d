import {windowCuts,pane as glassPane} from './glass.js'
import {hinge} from './yard-doors.js'
import {wallLamp} from './lamps.js'
import * as T from 'three'
import {mergeGeometries} from 'three/addons/utils/BufferGeometryUtils.js'
import {houseDefaults} from './house.js'

// Prefabricated timber cabin. Local +Z is the entrance side, X follows the long wall.
export function cabin({length,width,wallHeight,rise,doorX,windows,ramp,endLamp}) {
  const g=new T.Group()
  g.name='Хозблок '+length+' м'
  const {siding,trim,roof,steel}=houseDefaults
  const frames=new Map()
  function part(color,geometry){
    if(!frames.has(color))frames.set(color,[])
    frames.get(color).push(geometry.index ? geometry.toNonIndexed() : geometry)
  }
  const cuts=windowCuts()
  function box(...args){
    if(args[7])solid(...args)
    else cuts.cut(solid,...args)
  }
  function solid(color,x,y,z,l,h,b,angle=0){
    part(color,new T.BoxGeometry(l,h,b).rotateX(angle).translate(x,y,z))
  }
  const a=length/2,b=width/2, floor=.25, low=floor+wallHeight
  const pitch=Math.atan2(rise,width)
  const timber=0xbe813e
  // Pads and skids.
  const spans=Math.ceil(length/2)
  for(const s of [-1,1]){
    for(let i=0;i<=spans;i++)
      box(0x8e8a82,-a+.28+i*(length-.56)/spans,.065,s*(b-.24),.4,.13,.28)
    box(steel,0,.19,s*(b-.24),length-.1,.12,.15)
  }
  const double=!!ramp, doorH=double?1.91:1.99
  const winY=floor+(double?1.73:1.39), winW=double?.55:.71, winH=double?.55:1.08
  for(const u of windows)cuts.add(false,b,u,winY,winW-.125,winH-.12)
  const doorW=double?ramp.width:.94, leafCount=double?2:1
  const left=doorX-doorW/2,right=doorX+doorW/2
  g.userData.threshold=double?[-doorX,-b]:[-b,doorX]
  const pine=0xe0b57c, pale=0xe0bf98
  // Board floor, lining and the actual opening through both wall layers.
  for(let i=0;i<16;i++)box(i%3?0xb48863:0xad7954,0,floor-.023,(i+.5)*width/16-b,length,.046,width/16-.003)
  box(pale,0,floor+wallHeight/2,-b+.051,length-.04,wallHeight,.07)
  for(const side of [-1,1])box(pale,side*(a-.051),floor+wallHeight/2,0,.07,wallHeight,width-.065)
  const frontHeight=wallHeight+rise
  for(const [l,r] of [[-a+.024,left-.012],[right+.012,a-.024]])box(pale,(l+r)/2,floor+frontHeight/2,b-.051,r-l,frontHeight,.07)
  box(pale,doorX,floor+(frontHeight+doorH)/2,b-.051,doorW,frontHeight-doorH,.07)
  for(const x of [left-.027,right+.027])box(trim,x,floor+doorH/2,b-.02,.054,doorH,.15)
  box(trim,doorX,floor+doorH+.024,b-.02,doorW+.108,.048,.15)
  for(let i=0;i<16;i++){
    box(timber,0,floor+.12+i*.126,-b+.089,length-.16,.006,.008)
    for(const side of [-1,1])box(timber,side*(a-.089),floor+.12+i*.126,0,.008,.006,width-.16)
  }
  // An illustrative storage bay at the rear. Leave the entrance aisle clear.
  const rackX=double?-.93:1.52
  for(const x of [rackX-.93,rackX+.93])for(const z of [-b+.15,-b+.54])
    box(steel,x,floor+.91,z,.049,1.82,.049)
  for(let i=0;i<5;i++){
    const y=floor+.17+i*.39
    box(pine,rackX,y,-b+.35,1.94,.043,.47)
    if(i===4)continue
    for(let j=0;j<3;j++){
      const x=rackX-.59+j*.59
      if((i+j)%4===0)continue
      const color=[0x557672,0x966948,0x496278][(i+j)%3]
      box(color,x,y+.151,-b+.35,.49,.254,.36)
      box(trim,x,y+.281,-b+.35,.51,.025,.38)
      box(0xece1c4,x,y+.168,-b+.163,.135,.062,.015)
    }
  }
  // Warm ceiling lining follows the single slope.
  box(pine,0,low+rise/2-.022,0,length-.15,.032,(width-.14)/Math.cos(pitch),-pitch)
  for(let i=0;i<=length;i++)box(timber,(i/length-.5)*(length-.27),low+rise/2-.075,0,.074,.09,width-.17,-pitch)
  const course=wallHeight/17
  for(const s of [-1,1]){
    const height=wallHeight+(s>0?rise:0)
    const rows=Math.ceil(height/course)
    for(let i=0;i<rows;i++){
      const h=Math.min(course,height-i*course)
      if(h<=.004)continue
      for(const [l,r] of s>0?[[-a+.0125,left-.008],[right+.008,a-.0125]]:[[-a+.0125,a-.0125]])
        box(siding,(l+r)/2,floor+i*course+h/2,s*(b-.009),r-l,h-.004,.018)
      const bottom=Math.max(doorH,i*course),top=i*course+h
      if(s>0 && top-bottom>.004)box(siding,doorX,floor+(bottom+top)/2,b-.009,doorW,top-bottom-.004,.018)
    }
    for(let i=0;i<17;i++)
      box(siding,s*(a-.009),floor+(i+.5)*course,0,.018,course-.004,width-.025)
    const wedge=new T.Shape()
    wedge.moveTo(-b,low);wedge.lineTo(b,low);wedge.lineTo(b,low+rise);wedge.closePath()
    const cheek=new T.ExtrudeGeometry(wedge,{depth:.02,bevelEnabled:false})
    part(siding,cheek.rotateY(-Math.PI/2).translate(s*a+(s<0?.02:0),0,0))
    for(const dir of [-1,1])
      box(trim,dir*(a-.034),floor+height/2,s*(b-.034),.088,height,.088)
    for(const [l,r] of s>0?[[-a,left],[right,a]]:[[-a,a]])
      box(steel,(l+r)/2,floor+.038,s*b,r-l,.076,.022)
    box(steel,s*a,floor+.038,0,.022,.076,width)
  }
  const run=(width+.24)/Math.cos(pitch)
  const mid=low+rise/2
  box(roof,0,mid+.035,0,length+.22,.075,run,-pitch)
  for(const s of [-1,1]){
    box(trim,s*(a+.11),mid,0,.045,.15,run,-pitch)
    box(trim,0,mid+s*(b+.12)*rise/width,s*(b+.12),length+.25,.14,.04)
  }
  for(let i=0;i<=length*4;i++)box(steel,-a+i*.25,mid+.083,0,.025,.031,run,-pitch)
  // Photos 44/54 show the double door on the right when facing the ramp.
  flush(g)
  for(let i=0;i<leafCount;i++){
    const side=double&&!i?-1:1, span=doorW/leafCount-.008
    const leaf=hinge(g,double?2:1,doorX+side*doorW/2,b+.047,side)
    const u=-side*span/2
    box(trim,u,floor+doorH/2,0,span,doorH-.012,.067)
    const plankH=(doorH-.12)/15
    for(let j=0;j<15;j++)
      box(siding,u,floor+.06+(j+.5)*plankH,.041,span-.08,plankH-.006,.019)
    box(pine,u,floor+doorH/2,-.038,span-.084,doorH-.11,.016)
    for(const y of [.23,doorH-.25])box(steel,0,floor+y,.056,.042,.105,.034)
    if(side===1)for(const dir of [-1,1]){
      box(trim,-span+.067,floor+.91,dir*.061,.065,.19,.037)
      box(0xc5c3b8,-span+.114,floor+.94,dir*.093,.145,.028,.05)
    }
    flush(leaf)
  }
  if(double){
    // Sloping wooden ramp with flush bottom and top edges.
    const {width:w,run:r}=ramp
    const alpha=Math.atan2(floor,r), slope=Math.hypot(floor,r)
    const boards=Math.ceil(slope/.12)
    for(let i=0;i<boards;i++){
      const u=(i+.5)/boards
      box(0xb98755,doorX,(1-u)*floor-.017,b+r*u,w,.034,slope/boards-.004,alpha)
    }
    for(const dx of [-.44,0,.44])
      box(steel,doorX+dx*w,.57*floor-.064,b+r*.43,.065,.078,slope*.84,alpha)
    for(const y of [.41,1.05])box(trim,a-.155,floor+y,b+.039,.075,.088,.063)
  }else{
    box(timber,doorX,.095,b+.19,1.04,.15,.365)
    box(steel,doorX,.18,b+.19,1.055,.03,.38)
    box(trim,-a-.012,floor+1.02,0,.04,.084,width-.2)
  }
  for(const u of windows){
    const y=winY,w=winW,h=winH
    box(trim,u,y,b-.096,w,h,.042)
    glassPane(g,false,b,u,y,w-.125,h-.12)
    box(pine,u,y-h/2,b-.146,w+.064,.035,.16)
    box(trim,u,y,b+.031,w,h,.064)
    box(steel,u,y-h/2,b+.065,w+.03,.037,.113)
    if(!double){
      solid(trim,u,y+.015,b+.094,w-.09,.048,.03)
      for(const side of [-1,1])box(trim,u+side*w/2,y-h/2-.04,b+.045,.045,.095,.073)
    }
  }
  for(const u of double?[-1.28,doorX]:windows)
    wallLamp(g,u,floor+wallHeight+rise-.215,b+.045)
  if(endLamp)wallLamp(g,endLamp*(a+.045),mid-.23,0,false,endLamp*Math.PI/2)
  flush(g)
  function flush(parent){
    for(const [color,pieces] of frames){
      const obj=new T.Mesh(mergeGeometries(pieces),new T.MeshStandardMaterial({color,roughness:.79}))
      obj.castShadow=obj.receiveShadow=true
      parent.add(obj)
    }
    frames.clear()
  }
  return g
}
