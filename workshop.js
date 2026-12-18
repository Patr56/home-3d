import {windowCuts,pane as glassPane} from './glass.js'
import {pivotDoor,threshold} from './yard-doors.js'
import * as T from 'three'
import {mergeGeometries} from 'three/addons/utils/BufferGeometryUtils.js'
import {houseDefaults} from './house.js'
import {workroom} from './workroom.js'
import {wallLamp} from './lamps.js'

// Origin at the back corner nearest the six-metre cabin. +X runs into the yard,
// +Z faces the house. The anchor stays fixed when the veranda changes sides.
export const sizes={
  '3x6':{width:3,room:6,split:3.35},
  '4x6':{width:4,room:6,split:3.35},
  '4x8':{width:4,room:8,split:4.35}
}
export const defaultLayout='4x8-front'
export function layoutSpec(layout){
  const [size,side]=layout.split('-')
  const along=side==='front'
  return {...sizes[size],size,side,along,porch:along?1.5:2}
}

export function workshop({pitch},layout=defaultLayout){
  const root=new T.Group()
  root.name='Мастерская'
  const {room,width,split,porch,along}=layoutSpec(layout)
  const length=along?room:room+porch, depth=along?width+porch:width
  const {trim,roof,steel}=houseDefaults
  const wood=0x885738, honey=0xb48863, base=0x938c7f
  const cedar=[0xa07251,0xa97b59,0x966848,0xa47656,0x986c4c,0xaf805e,0x9e7051]
  const shell=new T.Group()
  shell.name='Крыша и съёмные стены'
  root.add(shell)
  const floor=.30, eave=2.80, over=.24
  const angle=T.MathUtils.degToRad(pitch), slope=Math.tan(angle)
  const ridge=eave+depth/2*slope
  const height=z=>ridge-Math.abs(z-depth/2)*slope
  const parts=new Map()
  function add(color,geo){
    if(!parts.has(color))parts.set(color,[])
    parts.get(color).push(geo)
  }
  const cuts=windowCuts()
  let cutting=false
  function box(...args){
    if(cutting&&!args[7])cuts.cut(solid,...args)
    else solid(...args)
  }
  function solid(color,x,y,z,l,h,w,rx=0){
    add(color,new T.BoxGeometry(l,h,w).rotateX(rx).translate(x,y,z))
  }
  function group(name,parent=root){
    const g=new T.Group()
    g.name=name
    for(const [color,pieces] of parts){
      const obj=new T.Mesh(mergeGeometries(pieces),new T.MeshStandardMaterial({
        color,roughness:color===roof?.52:.78,metalness:color===roof?.18:0
      }))
      obj.castShadow=obj.receiveShadow=true
      g.add(obj)
    }
    parts.clear()
    parent.add(g)
  }

  // Floor beams, piers and a continuous timber deck under the open bay.
  for(const z of [.16,depth-.16,...(along?[width-.12]:[])]){
    const spans=Math.ceil(length/2)
    for(let i=0;i<=spans;i++)
      box(base,.2+i*(length-.4)/spans,.066,z,.32,.132,.30)
    box(steel,length/2,.196,z,length-.08,.128,.13)
  }
  box(steel,room/2,.228,width/2,room,.104,width)
  const plankCount=Math.ceil(porch/.13)
  for(let i=0;i<plankCount;i++){
    const offset=(i+.5)*porch/plankCount, board=porch/plankCount-.005
    box(i%3===0?0xad7954:honey,along?room/2:room+offset,floor-.02,along?width+offset:width/2,
        along?room:board,.04,along?board:width)
  }
  box(wood,length/2,floor-.0945,depth-.025,length,.109,.05)
  for(const x of [.025,length-.025])box(wood,x,floor-.0945,depth/2,.05,.109,depth-.10)
  const art=along?split+.64:room-split-.64
  const entry=along?split/2:room+porch/2
  // In the shallow room the end doorway would otherwise face the vise.
  const endDoor=width/2+(width===3?.405:0)
  for(const dx of [-.57,.57])box(steel,entry+dx,.063,depth+.17,.085,.126,.31)
  for(const z of [.095,.27])box(honey,entry,.14,depth+z,1.52,.04,.17)
  for(const dx of [-.38,.38])box(steel,art+dx,.063,depth+.17,.085,.126,.31)
  for(const z of [.095,.27])box(honey,art,.14,depth+z,1.18,.04,.17)
  group('Настил и основание')

  // Cutaway retains the two far walls and the full floor plan.
  // The double door serves the woodworking room.
  const inside=workroom(room,width,split,along)
  if(!along){
    inside.scale.x=-1
    inside.position.x=room
  }
  inside.position.y=floor
  root.add(inside)
  const n=Math.ceil(width/.14)
  for(let i=0;i<n;i++)
    box([0xc3a080,0xb98d66,0xbd9671][i%3],room/2,floor-.01,(i+.5)*width/n,room,.02,width/n-.003)
  const openings=along?[[entry-.825,entry+.825],[art-.45,art+.45]]:[[art-.45,art+.45]]
  function spans(end,fn){
    let start=0
    for(const [lo,hi] of end?(along?[]:[[endDoor-.825,endDoor+.825]]):openings){
      fn(start,lo)
      start=hi
    }
    fn(start,end?width:room)
  }
  spans(false,(a,b)=>box(wood,(a+b)/2,floor+.047,width-.05,b-a,.094,.1))
  spans(true,(a,b)=>box(wood,room-.05,floor+.047,(a+b)/2,.1,.094,b-a))
  group('Пол из досок')
  // 100 mm partition, 900 mm passage. Keep the low section in the cutaway.
  const divider=along?split:room-split, middle=width/2
  const opening=.90, ledge=1.05, doorHeight=2.08
  for(const s of [-1,1]){
    const z=middle+s*(middle+opening/2-.09)/2, w=middle-opening/2-.09
    box(0xc3a17e,divider,floor+ledge/2,z,.10,ledge,w)
    box(wood,divider,floor+ledge,z,.11,.025,w)
    box(wood,divider,floor+ledge/2,middle+s*(opening/2+.033),.12,ledge,.066)
  }
  group('Перегородка и проход 90 см')
  // In the cutaway the leaf swings open into the woodworking room.
  const swing=along?-1:1, hinge=middle+opening/2
  box(0x926142,divider+swing*.44,floor+.51,hinge,.88,1.0,.046)
  box(0xbb8b61,divider+swing*.44,floor+.5,hinge,.72,.82,.057)
  box(steel,divider+swing*.79,floor+.89,hinge,.055,.09,.16)
  for(const s of [-1,1])box(steel,divider+swing*.75,floor+.89,hinge+s*.088,.15,.035,.025)
  group('Открытая дверь в разрезе')
  root.children.at(-1).visible=false
  const ceiling=eave-floor
  for(const s of [-1,1]){
    const z=middle+s*(middle+opening/2-.09)/2
    box(0xc3a17e,divider,floor+(ceiling+ledge)/2,z,.10,ceiling-ledge,middle-opening/2-.09)
    box(wood,divider,floor+(doorHeight+ledge)/2,middle+s*(opening/2+.033),.12,doorHeight-ledge,.066)
  }
  box(0xc3a17e,divider,floor+(doorHeight+ceiling)/2,middle,.10,ceiling-doorHeight,opening)
  box(wood,divider,floor+doorHeight,middle,.125,.076,opening+.14)
  group('Верх перегородки',shell)
  box(0xa6724f,divider,floor+doorHeight/2,middle,.046,doorHeight-.025,opening-.018)
  box(steel,divider,floor+1,middle+.33,.185,.045,.045)
  group('Дверь между комнатами',shell)
  pivotDoor(shell.children.at(-1),512,divider,hinge,-swing*Math.PI/2)
  threshold(root,512,divider,middle,'Мастерская')
  box(0xdac6a9,room/2,eave-.035,width/2,room-.12,.06,width-.12)
  group('Потолок',shell)
  cutting=true
  function windowUnit(end,u,w,h,sill,panes){
    const y=floor+sill+h/2
    const part=(...args)=>detail(end,...args)
    const pane=(w-.06)/panes
    for(let i=0;i<panes;i++){
      const v=u-w/2+.03+pane*(i+.5)
      cuts.add(end,end?room:width,v,y,pane-.048,h-.10)
      glassPane(shell,end,(end?room:width)+.07,v,y,pane-.048,h-.10)
    }
    part(trim,u,y,.035,w+.12,h+.12,.075)
    part(0xf0e4ce,u,y,.078,w,h,.032)
    part(steel,u,y-h/2-.055,.085,w+.18,.042,.20)
  }
  if(along){

    windowUnit(true,width/2,1.48,.78,1.22,2)
    windowUnit(false,split-.51,.65,.82,1.22,1)
  }else{

    windowUnit(false,room-split/2,2.10,1.04,1.02,3)
  }
  const center=(split+1.23+room-.13)/2
  windowUnit(false,along?center:room-center,room-split-1.46,1.21,.95,room===8?3:2)
  group('Окна',shell)
  const course=.132
  for(const near of [false,true]){
    const z=near?width:0, x=near?room:0, dir=near?1:-1
    const h=height(z)-floor
    if(near){
      for(const end of [false,true]){
        const top=end?eave:height(width)
        spans(end,(a,b)=>{
          const l=Math.max(a,.035),r=Math.min(b,(end?width:room)-.035)
          detail(end,0xcbb293,(l+r)/2,(floor+top)/2,-.061,r-l,top-floor,.073)
        })
        detail(end,0xcbb293,(end?width:room)/2,(floor+2.12+top)/2,-.061,(end?width:room)-.07,top-floor-2.12,.073)
      }
    }else{
    box(0xcbb293,room/2,floor+h/2,z-dir*.061,room-.04,h,.073)
    box(0xcbb293,x-dir*.06,(eave+floor)/2,width/2,.073,eave-floor,width-.04)
    }
    for(let i=0;i*course<h-.006;i++){
      const y=floor+i*course,step=Math.min(course,height(z)-y)
      if(near && i<16){
        spans(false,(a,b)=>detail(false,cedar[i%7],(a+b)/2,y+step/2,-.012,b-a,step-.005,.024))
        continue
      }
      box(cedar[i%7],room/2,y+step/2,z-dir*.012,room-.01,step-.005,.024)
      // Fine streaks follow the grain along the horizontal boards.
      for(let j=0;j<4;j++){
        const w=.41+((i*71+j*97)%109)*.007, u=w/2+.05+((i*97+j*59)%101)/101*(room-w-.1)
        if(step>.119)box(j%2?0x916244:0xb68b68,u,y+.022+j*.026,z+dir*.001,w,.003,.002)
      }
    }
    for(let i=0;i*course<eave-floor-.006;i++){
      const y=floor+i*course,step=Math.min(course,eave-y)
      if(near && !along && i<16){
        spans(true,(a,b)=>detail(true,cedar[(i+2)%7],(a+b)/2,y+step/2,-.012,b-a,step-.004,.024))
        continue
      }
      box(cedar[(i+2)%7],x-dir*.012,y+step/2,width/2,.028,step-.004,width-.025)
    }
    for(const end of [0,width]){
      const high=near?height(end)-floor:eave-floor
      box(trim,x-dir*.034,floor+high/2,end===0?.034:end-.034,.094,high,.094)
    }
    group(near?'Фасад и торец':'Задняя и боковая стены',near?shell:root)
    // Taper each course at the rafters to avoid a stair-stepped gable edge.
    for(let i=0;i*course<ridge-eave-.006;i++){
      const y=eave+i*course,step=Math.min(course,ridge-y)
      const lo=(y-eave)/slope, hi=(y+step-.004-eave)/slope
      const shape=new T.Shape()
      shape.moveTo(lo,y)
      shape.lineTo(Math.min(width,depth-lo),y)
      shape.lineTo(Math.min(width,depth-hi),y+step-.004)
      shape.lineTo(hi,y+step-.004)
      shape.closePath()
      const geo=new T.ExtrudeGeometry(shape,{depth:.052,bevelEnabled:false})
      add(cedar[i%7],geo.rotateY(-Math.PI/2).translate(near?room:.052,0,0))
    }
    if(!near && along)box(trim,.034,(height(width)+eave)/2,width-.034,.094,height(width)-eave,.094)
    group('Фронтон',shell)
  }

  // A local facade coordinate system lets the doors open onto either veranda.
  function detail(end,c,u,y,out,w,h,d){
    if(end)box(c,room+out,y,u,d,h,w)
    else box(c,u,y,width+out,w,h,d)
  }
  cuts.add(false,width,art,floor+1.40,.68,1.10)
  detail(false,trim,art,floor+1.06,.02,.98,2.12,.08)
  detail(false,wood,art,floor+1.03,.076,.86,2.05,.05)
  for(const y of [.22,.52])detail(false,honey,art,floor+y,.11,.68,.26,.025)
  detail(false,steel,art+(along?.31:-.31),floor+1,.15,.13,.04,.06)
  group('Вход в художественную',shell)
  cutting=false
  glassPane(shell.children.at(-1),false,width+.076,art,floor+1.40,.68,1.10)
  pivotDoor(shell.children.at(-1),256,art+(along?-.45:.45),width+.07,(along?-1:1)*Math.PI/2)
  threshold(root,256,art,width,'Художественная')
  wallLamp(shell,art,2.59,width+.052)
  const door=along?entry:endDoor
  function doorPart(c,u,y,out,w,h,d){
    detail(!along,c,door+u,floor+y,out,w,h,d)
  }
  threshold(root,128,along?door:room,along?width:door,'Столярная')
  for(const sign of [-1,1]){
    doorPart(trim,sign*.414,1.06,.046,.82,2.12,.10)
    for(let i=0;i<6;i++)doorPart(0x986646,sign*(.073+i*.125),1.04,.105,.119,1.99,.028)
    doorPart(trim,sign*.383,1.63,.127,.65,.60,.036)
    doorPart(0x395561,sign*.383,1.63,.151,.55,.49,.022)
    for(const y of [.23,1.18,1.98])doorPart(steel,sign*.673,y,.136,.18,.042,.032)
    doorPart(0xc9c3b4,sign*.083,1.02,.16,.025,.225,.045)
    group('Створка столярной '+sign,shell)
    const jamb=door+sign*.825
    pivotDoor(shell.children.at(-1),128,along?jamb:room+.09,along?width+.09:jamb,(along?sign:-sign)*Math.PI/2)
  }
  if(along)wallLamp(shell,door,2.62,width+.052)
  else wallLamp(shell,room+.052,2.62,door,false,Math.PI/2)

  // Open veranda with timber posts, header, knee braces and exposed rafters.
  const posts=along?[.09,split,room-.09]:[.09,width-.09]
  for(const u of posts){
    const x=along?u:length-.09,z=along?depth-.09:u
    box(wood,x,(floor+eave)/2,z,.135,eave-floor,.135)
    box(steel,x,floor+.07,z,.143,.14,.143)
    for(const dir of [-1,1]){
      if((dir<0 && u===posts[0])||(dir>0 && u===posts.at(-1)))continue
      const brace=new T.BoxGeometry(.61,.085,.09).rotateZ(dir*Math.PI/4)
      if(!along)brace.rotateY(-Math.PI/2)
      add(wood,brace.translate(x+(along?dir*.25:0),eave-.37,z+(along?0:dir*.25)))
    }
  }
  if(along)box(steel,length/2,eave-.066,depth-.09,length,.17,.15)
  else box(steel,length-.09,eave-.066,depth/2,.15,.17,depth)
  const run=depth/2+over, span=run/Math.cos(angle)
  for(const s of [-1,1]){
    const z=depth/2+s*run/2,y=ridge-run*slope/2
    const count=Math.ceil(length/.75)
    for(let i=0;i<=count;i++)
      box(wood,.09+(length-.18)*i/count,y-.045,z,.086,.13,span,s*angle)
  }
  group('Веранда и стропила',shell)
  for(const s of [-1,1]){
    const z=depth/2+s*run/2,y=ridge-run*slope/2
    box(roof,length/2,y+.065,z,length+2*over,.085,span,s*angle)
    const ribs=Math.ceil(length/.28)
    for(let i=0;i<=ribs;i++)
      box(0x604f4b,length*i/ribs,y+.12,z,.027,.035,span,s*angle)
    for(const x of [-over,length+over])box(trim,x,y+.01,z,.046,.20,span,s*angle)
    box(trim,length/2,height(z+s*run/2),z+s*run/2,length+2*over,.18,.05)
  }
  box(trim,length/2,ridge+.12,depth/2,length+2*over+.06,.09,.19)
  group('Крыша мастерской',shell)
  return root
}
