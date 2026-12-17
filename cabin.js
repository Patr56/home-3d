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
  function box(color,x,y,z,l,h,b,angle=0){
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
  box(timber,0,floor+wallHeight/2,0,length-.03,wallHeight,width-.03)
  const course=wallHeight/17
  for(const s of [-1,1]){
    const height=wallHeight+(s>0?rise:0)
    const rows=Math.ceil(height/course)
    for(let i=0;i<rows;i++){
      const h=Math.min(course,height-i*course)
      if(h>.004)box(siding,0,floor+i*course+h/2,s*(b-.009),length-.025,h-.004,.018)
    }
    for(let i=0;i<17;i++)
      box(siding,s*(a-.009),floor+(i+.5)*course,0,.018,course-.004,width-.025)
    const wedge=new T.Shape()
    wedge.moveTo(-b,low);wedge.lineTo(b,low);wedge.lineTo(b,low+rise);wedge.closePath()
    const cheek=new T.ExtrudeGeometry(wedge,{depth:.02,bevelEnabled:false})
    part(siding,cheek.rotateY(-Math.PI/2).translate(s*a+(s<0?.02:0),0,0))
    for(const dir of [-1,1])
      box(trim,dir*(a-.034),floor+height/2,s*(b-.034),.088,height,.088)
    box(steel,0,floor+.038,s*b,length,.076,.022)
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
  const double=!!ramp, doorH=double?1.91:1.99
  const doorW=double?ramp.width:.94, leafCount=double?2:1
  const plankH=(doorH-.12)/15
  box(trim,doorX,floor+doorH/2,b+.028,doorW,doorH,.07)
  for(let i=0;i<leafCount;i++){
    const u=doorX+(i-(leafCount-1)/2)*doorW/leafCount
    for(let j=0;j<15;j++)
      box(siding,u,floor+.06+(j+.5)*plankH,b+.066,doorW/leafCount-.088,plankH-.006,.019)
    for(const y of [.23,doorH-.25])
      box(steel,u+(double&&!i?-1:1)*(doorW/leafCount/2-.035),floor+y,b+.082,.042,.105,.034)
  }
  const lock=double?doorX:doorX-doorW/2+.055
  box(trim,lock,floor+.91,b+.086,.065,.19,.037)
  box(0xc5c3b8,lock+.047,floor+.94,b+.118,.145,.028,.05)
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
    const y=floor+(double?1.73:1.39)
    const w=double?.55:.71, h=double?.55:1.08
    box(trim,u,y,b+.031,w,h,.064)
    box(0x26373e,u,y,b+.068,w-.125,h-.12,.022)
    box(0x445861,u,y+h*.17,b+.081,w-.145,h*.50,.008)
    box(steel,u,y-h/2,b+.065,w+.03,.037,.113)
    if(!double){
      box(trim,u,y+.015,b+.094,w-.09,.048,.03)
      for(const side of [-1,1])box(trim,u+side*w/2,y-h/2-.04,b+.045,.045,.095,.073)
    }
  }
  for(const u of double?[-1.28,doorX]:windows)
    wallLamp(g,u,floor+wallHeight+rise-.215,b+.045)
  if(endLamp)wallLamp(g,endLamp*(a+.045),mid-.23,0,false,endLamp*Math.PI/2)
  for(const [color,pieces] of frames){
    const obj=new T.Mesh(mergeGeometries(pieces),new T.MeshStandardMaterial({color,roughness:.79}))
    obj.castShadow=obj.receiveShadow=true
    g.add(obj)
  }
  return g
}
