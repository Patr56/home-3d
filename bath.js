import {windowCuts,pane as glassPane} from './glass.js'
import {pivotDoor,threshold} from './yard-doors.js'
import * as T from 'three'
import {mergeGeometries} from 'three/addons/utils/BufferGeometryUtils.js'
import {RoundedBoxGeometry} from 'three/addons/geometries/RoundedBoxGeometry.js'
import {wallLamp} from './lamps.js'
import {bathLayouts,defaultBath} from './bath-layouts.js'

export function bath(layout=defaultBath){
  const {rooms,walls,length,entry}=bathLayouts[layout]
  const garden=layout==='garden', dining=garden||layout==='guests'
  const family=garden||layout==='family', guests=layout==='guests', compact=layout==='compact'
  const half=length/2
  const root=new T.Group()
  root.userData.layout=layout
  root.name='Баня'
  const floor=.30
  const shell=new T.Group()
  shell.name='Верх бани'
  root.add(shell)
  const timber=0xbe8a5c, oak=0xa57048, pine=0xe0b57c, pale=0xebd2a7
  const charcoal=0x343238, trim=0x493a31, steel=0x57595a, brass=0xb8874a
  const linen=0xf2eee3, sage=0x52776c, aqua=0x90b4ae, slate=0x495f67
  const tile=0xbac7c2, blue=0x385460, rust=0xba623b
  const pieces=new Map()
  function part(c,geo,x,y,z){
    if(!pieces.has(c))pieces.set(c,[])
    pieces.get(c).push(geo.translate(x,y,z))
  }
  const cuts=windowCuts()
  let cutting=false
  function box(...args){
    if(cutting&&!args[7])cuts.cut(solid,...args)
    else solid(...args)
  }
  function solid(c,x,y,z,w,h,d,rx=0){
    part(c,new T.BoxGeometry(w,h,d).rotateX(rx),x,y,z)
  }
  function soft(c,x,y,z,w,h,d,r=.04){
    part(c,new RoundedBoxGeometry(w,h,d,2,r),x,y,z)
  }
  function disk(c,x,y,z,r,h,rz=0){
    part(c,new T.CylinderGeometry(r,r,h,24).rotateZ(rz),x,y,z)
  }
  function batch(name,parent=root){
    const group=new T.Group()
    group.name=name
    group.position.y=floor
    for(const [color,geos] of pieces){
      const mesh=new T.Mesh(mergeGeometries(geos.map(g=>g.index?g.toNonIndexed():g)),new T.MeshStandardMaterial({color,roughness:.72}))
      mesh.castShadow=mesh.receiveShadow=true
      group.add(mesh)
    }
    pieces.clear()
    parent.add(group)
  }
  box(0x736b60,half,-.165,2.5,length-.06,.27,4.94)
  box(trim,half,-.034,2.5,length,.055,5)
  // Recessed floor finishes meet at the door thresholds.
  for(const [room,l,t,r,b] of rooms){
    const wet=room==='Душевая'||room==='Туалет'
    const nx=wet?Math.ceil((r-l)/.40):1, nz=Math.ceil((b-t)/(wet?.40:.142))
    const dx=(r-l)/nx, dz=(b-t)/nz
    for(let i=0;i<nx;i++)for(let j=0;j<nz;j++){
      const c=wet?[tile,0xc1cfca,0xb6c4be][(i+j)%3]:[0xd7ae7d,0xc99c6b,0xd1a471,pine][j%4]
      box(c,l+dx*(i+.5),-.01,t+dz*(j+.5),dx-.003,.02,dz-.004)
    }
  }
  batch('Пол бани')
  // The deep part occupies only the garden half of the north gable. Return
  // along the facade to meet the door; the steps descend parallel to the path.
  const end=entry+.74, outer=5.88, back=2.55, left=-2.2
  root.userData.deckEnd=end
  for(const [x0,x1,z0,z1] of [[left,-.035,back,5.04],[left,end,5.04,outer]]){
    const count=Math.ceil((z1-z0)/.13), dz=(z1-z0)/count
    for(let i=0;i<count;i++)box(i%3?timber:oak,(x0+x1)/2,-.022,z0+(i+.5)*dz,x1-x0,.044,dz-.005)
    for(const z of [z0+.05,z1-.05])box(trim,(x0+x1)/2,-.108,z,x1-x0,.13,.09)
    for(const x of [x0+.055,(x0+x1)/2,x1-.055]){
      box(trim,x,-.119,(z0+z1)/2,.108,.14,z1-z0)
      for(const z of [z0+.08,z1-.08])box(steel,x,-.238,z,.15,.124,.15)
    }
  }
  for(let i=0;i<2;i++){
    const y=.30-.15*i, x=end+.18+.36*i
    box(trim,x,y/2-.30,5.46,.35,y-.04,.82)
    for(const s of [-1,1])box(timber,x+s*.09,y-.32,5.46,.176,.04,.84)
  }
  box(oak,entry,-.025,5.025,1.10,.05,.058)
  batch('Настил веранды и боковой спуск')
  // Slatted firewood rack. Log ends face the dry part of the porch.
  for(const x of [-2.04,-.23])for(const z of [2.67,3.10])box(trim,x,.76,z,.078,1.52,.078)
  box(oak,-1.135,.12,2.88,1.90,.07,.55)
  for(const z of [2.67,3.10])box(oak,-1.135,1.49,z,1.90,.07,.08)
  for(let i=0;i<6;i++)box(timber,-1.135,.24+.217*i,2.65,1.78,.11,.038)
  for(let j=0;j<10;j++)for(let i=0;i<(j%2?13:14);i++){
    const x=-1.92+i*.12+(j%2)*.06, y=.225+j*.108
    const radius=.051+(i*3+j*5)%8*.001, d=.35+(i*13+j*23)%7*.013
    part([0x795335,0x966340,0x633f2c][(i+j)%3],new T.CylinderGeometry(radius,radius,d,9).rotateX(Math.PI/2),x,y,2.71+d/2)
    part((i+j)%2?pine:0xcfa26e,new T.CylinderGeometry(radius-.008,radius-.008,.005,9).rotateX(Math.PI/2),x,y,2.71+d)
  }
  batch('Дровник')
  for(const x of [-2.13,-.11]){
    for(const z of [back+.075,outer-.025])box(trim,x,.46,z,.11,.92,.095)
    if(x===-2.13)for(const y of [.26,.54,.88])box(oak,x,y,4.22,.07,.073,3.12)
  }
  for(const y of [.26,.54,.88])box(oak,-1.12,y,5.855,2.04,.073,.07)
  for(const z of [3.58,5.26])box(trim,-1.83,.21,z,.44,.42,.085)
  for(let i=0;i<4;i++)box(pine,-2.01+.12*i,.445,4.42,.111,.048,1.84)
  disk(oak,-1.10,.29,4.32,.058,.58)
  disk(pine,-1.10,.606,4.32,.285,.054)
  for(const z of [4.20,4.44])disk(sage,-1.10,.70,z,.071,.135)
  batch('Веранда со скамьёй')
  const coverY=z=>2.235+(5-z)*.17
  for(const x of [-2.13,-.11,entry-.97]){
    for(const z of x>0?[5.855]:[2.625,5.855]){
      const h=coverY(z)
      box(trim,x,(h+.92)/2,z,.11,h-.92,.095)
      if(x>0)box(trim,x,.46,z,.11,.92,.095)
    }
  }
  for(const [a,b,t] of [[-2.33,-.03,2.42],[-.03,end+.12,5.018]]){
    const z=(t+5.93)/2, span=(5.93-t)*Math.hypot(1,.17), tilt=Math.atan(.17)
    box(charcoal,(a+b)/2,coverY(z),z,b-a,.095,span,tilt)
    const n=Math.ceil((b-a)/.45)
    for(let i=0;i<n;i++)box(steel,a+.04+(b-a)*i/n,coverY(z)+.055,z,.029,.035,span,tilt)
  }
  box(trim,(end-2.21)/2,coverY(5.88)-.05,5.88,end+2.45,.14,.08)
  batch('Крытая веранда',shell)
  // Partition openings continue above the cut line, with removable door leaves.
  cutting=true
  function windowAt(side,sign,u,y,w,h,n){
    function pane(c,offset,dy,out,l,b,d){
      const v=u+offset,k=(side?half:2.5)+sign*((side?half:2.5)+out)
      box(c,side?k:v,y+dy,side?v:k,side?d:l,b,side?l:d)
    }
    for(let i=0;i<n;i++){
      const x=-w/2+(i+.5)*w/n
      const wall=sign<0?0:side?length:5
      cuts.add(side,wall,u+x,y,w/n-.065,h-.085)
      glassPane(shell,side,wall+sign*.06,u+x,y+floor,w/n-.065,h-.085)
    }
    pane(trim,0,0,.052,w+.13,h+.13,.09)
    pane(0xdac4a2,0,0,.098,w,h,.025)
    pane(charcoal,0,-h/2-.075,.103,w+.20,.043,.19)
  }
  if(garden){
    windowAt(false,1,5.37,1.24,2.62,1.96,3)
    box(steel,entry-.50,2.149,5.102,2.06,.051,.056)
  }else windowAt(false,1,(rooms[4][1]+length-.15)/2,1.43,compact?1.77:2.18,1.39,3)
  if(!garden)windowAt(false,1,guests?1.14:entry-1.42,guests?1.94:1.72,.94,guests?.40:.74,2)
  windowAt(true,-1,1.62,1.87,.86,.46,1)
  windowAt(true,-1,3.81,1.84,.62,.48,1)
  windowAt(true,1,2.03,1.52,1.51,1.12,2)
  windowAt(false,-1,length-1.34,1.56,compact?1.10:1.46,.86,2)
  windowAt(false,-1,compact?2.75:3.22,1.89,.71,.46,1)
  batch('Окна бани',shell)
  const ceiling=2.50
  let doorId=1024
  for(const high of [false,true]){
    for(const [side,u,start,end,thick,...doors] of walls){
      const cut=thick===.15?.22:.64
      function section(c,a,b,low,top,d=thick,out=0){
        if(b<=a)return
        const v=(a+b)/2
        box(c,side?u+out:v,(low+top)/2,side?v:u+out,side?d:b-a,top-low,side?b-a:d)
      }
      const wall=(a,b)=>section(thick===.15?oak:pale,a,b,high?cut:0,high?ceiling:cut)
      let edge=start
      for(let i=0;i<doors.length;i+=2){
        const m=doors[i],w=doors[i+1],a=m-w/2,b=m+w/2
        wall(edge,a)
        if(high){
          section(pale,a,b,2.1,ceiling)
          section(trim,a,b,2.06,2.12,thick+.02)
          if(thick<.15){
            batch('Стены бани',shell)
            section(timber,a,b,0,2.1,.046)
            section(brass,b-.16,b-.05,.94,.98,.15)
            batch('Внутренняя дверь бани',shell)
            doorId*=2
            // Clear the leaf in the walkthrough without assuming a hinge direction.
            Object.assign(shell.children.at(-1).userData,{yardDoor:doorId,pocket:true})
            const names=layout==='original'?['Гостиная','Парная','Душевая','Туалет']:['Гостиная','Душевая','Парная','Туалет']
            threshold(root,doorId,side?u:m,side?m:u,names[Math.log2(doorId)-11])
          }
        }else section(pine,a,b,-.02,0)
        edge=b
      }
      wall(edge,end)
      if(!high)section(timber,start,doors.length?doors[0]-doors[1]/2:end,cut,cut+.003,thick+.002)
    }
    batch(high?'Стены и двери бани':'Баня в разрезе',high?shell:root)
  }
  // Vertical cedar cladding and corner trims. Glazing sits on the facade.
  const boards=Math.round(length/.14), pitch=length/boards
  for(const sign of [-1,1]){
    for(let i=0;i<boards;i++){
      const lo=i*pitch+.002,hi=(i+1)*pitch-.002
      const color=[0xa87048,0xb47c51,0xb98255,0xad754c][i%4]
      if(sign===1 && hi>entry-.47 && lo<entry+.47){
        box(color,(lo+hi)/2,2.30,5.014,hi-lo,.40,.028)
        for(const [a,b] of [[lo,entry-.47],[entry+.47,hi]])
          if(a<b)box(color,(a+b)/2,1.05,5.014,b-a,2.1,.028)
      }else box(color,(lo+hi)/2,1.25,2.5+sign*2.514,hi-lo,2.5,.028)
    }
    for(let i=0;i<36;i++)box([0xac7549,0xb77e51,0xb37c52][i%3],half+sign*(half+.014),1.25,(i+.5)*5/36,.028,2.50,5/36-.004)
    for(const x of [.03,length-.03])box(trim,x,1.25,2.5+sign*2.48,.13,2.5,.13)
  }
  for(const sign of [-1,1])box(charcoal,entry+sign*.507,1.05,5.049,.074,2.10,.094)
  box(charcoal,entry,2.14,5.049,1.09,.08,.094)
  batch('Кедровый фасад и окна',shell)
  cuts.add(false,5,entry,1.47,.606,.93)
  box(charcoal,entry,1.05,5.073,.94,2.1,.039)
  for(let i=0;i<8;i++)box(trim,entry-.42+i*.12,1.054,5.104,.115,2.108,.033)
  box(pine,entry,1.47,5.13,.69,1.01,.024)
  cutting=false
  box(brass,entry+.35,.92,5.162,.038,.39,.066)
  batch('Входная дверь бани',shell)
  glassPane(shell.children.at(-1),false,5.106,entry,1.47,.606,.93)
  pivotDoor(shell.children.at(-1),1024,entry-.47,5.11,-Math.PI/2,garden?-.98:0)
  threshold(root,1024,entry,5,'Вход в баню')
  wallLamp(shell,entry-(garden?1.69:.676),floor+1.50,5.085)
  const slope=.38, angle=Math.atan(slope), run=2.78, span=run/Math.cos(angle)
  const ridge=ceiling+2.5*slope
  for(const x of [.055,length-.055]){
    const shape=new T.Shape()
    shape.moveTo(0,ceiling);shape.lineTo(2.5,ridge);shape.lineTo(5,ceiling);shape.closePath()
    part(oak,new T.ExtrudeGeometry(shape,{depth:.11,bevelEnabled:false}).rotateY(-Math.PI/2),x+.055,0,0)
    for(let i=1;i<36;i++){
      const z=5*i/36,h=slope*(2.5-Math.abs(2.5-z))
      box(timber,x<1?-.012:length+.012,ceiling+h/2+.003,z,.028,h-.006,.135)
    }
  }
  for(const s of [-1,1]){
    const z=2.5+s*run/2,y=ridge-run*slope/2
    box(charcoal,half,y+.055,z,length+.56,.116,span,s*angle)
    for(let i=0;i<=18;i++)box(0x50494a,-.25+i*(length+.50)/18,y+.117,z,.028,.043,span,s*angle)
    box(trim,half,ceiling-.122,2.5+s*run,length+.59,.18,.07)
  }
  box(0x433e3e,half,ridge+.12,2.5,length+.60,.078,.16)
  batch('Кровля бани',shell)

  // Longitudinal bench in the short building, crosswise in the wider steam rooms.
  const [,l,t,r,b]=rooms[0]
  const benchLength=(compact?b-t:r-l)-.08
  for(const [z,y,d] of [[.50,.90,.66],[compact?.99:1.06,.45,compact?.29:.43]]){
    const mid=compact?(t+b)/2:(l+r)/2
    function slat(x,v,u,w,h,depth,c){
      if(compact)box(c,u,v,x,depth,h,w)
      else box(c,x,v,u,w,h,depth)
    }
    for(const x of [mid-benchLength/2+.065,mid,mid+benchLength/2-.065])slat(x,y/2,z,.075,y-.035,d-.08,oak)
    for(let i=0;i<6;i++)slat(mid,y,z+d*((i+.5)/6-.5),benchLength,.054,d/6-.012,pale)
    slat(mid,y-.085,z+d/2-.03,benchLength,.117,.05,timber)
  }
  if(!compact){
    const run=b-1.39
    for(let i=0;i<5;i++)box(pine,.235+i*.113,.45,1.30+run/2,.101,.05,run)
    for(const z of [1.37,b-.17])box(oak,.46,.21,z,.49,.42,.06)
  }
  const fireX=compact?1.60:1.07, fireZ=compact?.58:b-.38
  // Illustrated appliances only. No flue sizing or penetration detail.
  disk(charcoal,fireX,2.42,fireZ,.094,3.36)
  disk(steel,fireX,ridge+.60,fireZ,.14,.12)
  disk(charcoal,fireX,ridge+.70,fireZ,.18,.045)
  disk(steel,fireX,ridge-.38*Math.abs(2.5-fireZ)+.13,fireZ,.21,.16)
  batch('Дымоход',shell)
  box(slate,fireX,.012,fireZ,.67,.024,.68)
  box(steel,fireX,.38,fireZ,.56,.52,.57)
  const face=compact?1:-1
  box(charcoal,fireX,.395,fireZ+face*.295,.39,.39,.034)
  box(rust,fireX,.395,fireZ+face*.315,.29,.26,.012)
  for(const x of [-.1,0,.1])box(0xf4b360,fireX+x,.36,fireZ+face*.324,.053,.16-Math.abs(x)*.7,.008)
  batch('Экран и топка')
  soft(steel,fireX,.36,fireZ,.54,.72,.56)
  box(charcoal,fireX,.725,fireZ,.49,.02,.51)
  for(let i=0;i<4;i++)for(let j=0;j<4;j++){
    part(i%2?0x737475:0x565654,new T.DodecahedronGeometry(.068,0),fireX-.18+.12*i,.755+.023*Math.sin(i+j),fireZ-.18+.12*j)
  }
  disk(oak,.45,compact?1.04:.59,2.02,.145,.22)
  disk(slate,.45,compact?1.155:.705,2.02,.124,.012)
  box(pale,.51,compact?1.18:.73,2.07,.045,.035,.43,.28)
  batch('Парная')

  const [,a,,right]=rooms[1]
  const mid=(right+a)/2, tray=right-a-.07
  // In the guest layout the shower is at the garden window, away from the passage.
  const showerZ=guests?4.21:.805, edge=guests?3.60:1.42
  box(linen,mid,.032,showerZ,tray,.064,1.24)
  box(aqua,mid,.065,showerZ,tray-.11,.01,1.14)
  disk(steel,mid,.077,showerZ-.11,.067,.012)
  box(steel,a+.12,1.12,showerZ,.042,1.91,.042)
  box(steel,a+.33,2.06,showerZ,.46,.036,.036)
  disk(steel,a+.54,2.02,showerZ,.185,.054)
  box(steel,a+.14,.96,showerZ,.083,.061,.32)
  box(slate,a+.34,.75,edge,.62,.036,.046)
  for(const x of [a+.05,a+.64])box(steel,x,.39,edge,.033,.69,.033)
  if(!compact && !garden){
    const stool=family?right-.23:a+.23, z=guests?3.02:2.06
    box(timber,stool,.44,z,.39,.076,.75)
    for(const dz of [-.30,.30])box(oak,stool,.20,z+dz,.30,.40,.06)
    soft(linen,stool,.53,z,.34,.105,.42)
  }
  batch('Душевая')
  const heaterZ=guests?4.59:.41
  disk(linen,right-.26,1.76,heaterZ,.205,.74)
  disk(steel,right-.26,1.405,heaterZ,.208,.046)
  for(const dir of [-1,1]){
    disk(dir<0?blue:rust,right-.26+dir*.083,.99,heaterZ,.015,.83)
    disk(brass,right-.26+dir*.083,1.25,heaterZ,.033,.068)
  }
  batch('Бойлер и подводки')
  for(const u of [r-.28,a+.25]){
    box(steel,u,2.19,.166,.32,.19,.03)
    for(let i=0;i<4;i++)box(pale,u,2.14+i*.036,.191,.28,.013,.024)
  }
  batch('Вентиляционные решётки',shell)
  const [,wl,wt,wr]=rooms[2]
  const bowl=(wl+wr)/2
  const wcBack=wt-(family?.03:0)
  soft(linen,bowl,.44,wcBack+.17,.48,.83,.26)
  soft(linen,bowl,.21,wcBack+.48,.385,.42,.57,.13)
  part(linen,new T.CylinderGeometry(.24,.23,.06,36).scale(.91,1,1.24),bowl,.44,wcBack+.47)
  part(0x93aeb0,new T.CylinderGeometry(.152,.152,.014,36).scale(.88,1,1.29),bowl,.473,wcBack+.47)
  if(guests){
    box(sage,2.55,.455,1.50,.33,.76,.53)
    soft(linen,2.55,.86,1.50,.37,.112,.58)
    soft(aqua,2.58,.92,1.50,.23,.013,.43)
    disk(steel,2.4,1.015,1.50,.022,.22)
    box(steel,2.47,1.12,1.50,.18,.035,.037)
  }else{
    box(sage,.65,.455,4.61,.71,.76,.42)
    soft(linen,.65,.86,4.61,.78,.112,.44)
    soft(aqua,.65,.92,4.58,.55,.013,.26)
    disk(steel,.65,1.015,4.77,.022,.22)
    box(steel,.65,1.12,4.70,.037,.035,.18)
  }
  batch('Туалет бани')
  const bench=compact?.82:guests?.93:1.04
  const hanger=guests?3.99:compact?1.81:2.05
  function rack(c,x,y,z,w,h,d){
    if(guests)box(c,2.40+(4.81-z)*.53,y,hanger+x,d*.56,h,w)
    else box(c,hanger+x,y,z,w,h,d)
  }
  for(const x of [-1,1]){
    rack(oak,x*(bench/2-.08),.22,4.59,.09,.44,.38)
    rack(oak,x*(bench/2-.08),1,4.81,.06,1.12,.065)
  }
  for(let i=0;i<4;i++)rack(pine,0,.466,4.44+.105*i,bench,.062,.095)
  rack(oak,0,1.56,4.80,bench,.13,.06)
  for(let i=0;i<5;i++)rack(brass,(i-2)*bench/5,1.56,4.72,.035,.05,.14)
  for(let i=0;i<2;i++)rack(i?linen:sage,-.28+.24*i,1.225,4.68,.22,.71,.083)
  box(0x8c7157,entry,.014,4.43,guests?.78:1.02,.025,.59)
  batch('Предбанник')
  // Vary the cabinets and the sofa; keep fixtures at their real scale.
  const start=rooms[4][1], endWall=length-.15
  const counter=start+.68, counterW=endWall-counter-.02
  soft(0xabb7b5,start+.35,.947,.505,.64,1.894,.665)
  box(steel,start+.35,.58,.84,.63,.025,.02)
  box(steel,start+.58,1.17,.853,.026,.44,.032)
  const doors=compact?3:4
  for(let i=0;i<doors;i++){
    const x=counter+(i+.5)*counterW/doors
    box(sage,x,.44,.484,counterW/doors-.005,.865,.62)
    box(brass,x,.76,.813,.22,.021,.036)
  }
  const sink=counter+.39
  box(linen,counter+counterW/2,.895,.48,counterW,.066,.657)
  soft(steel,sink,.933,.53,.58,.02,.416)
  soft(slate,sink,.947,.53,.51,.011,.34)
  disk(steel,sink,1.088,.26,.025,.335)
  box(steel,sink,1.248,.36,.046,.039,.24)
  box(charcoal,endWall-.44,.94,.49,.63,.024,.50)
  for(const x of [endWall-.59,endWall-.29])disk(steel,x,.954,.49,.122,.009)
  const diningX=endWall-(dining?.90:.58)
  if(dining){
    soft(sage,6.54,.25,2.42,.51,.46,1.44)
    soft(sage,6.74,.65,2.42,.14,.67,1.44)
    soft(pine,diningX,.73,2.42,.76,.071,1.34)
  }else disk(0xb88754,diningX,.73,2.42,.42,.071)
  disk(oak,diningX,.37,2.42,.066,.74)
  for(const s of [-1,1]){
    const z=2.42+s*(dining?.34:.57), x=diningX-(dining?.61:0)
    for(const dx of [-.17,.17])for(const dz of [-.155,.155])box(oak,x+dx,.215,z+dz,.04,.43,.042)
    soft(sage,x,.455,z,.47,.088,.43)
    if(dining)soft(oak,x-.22,.71,z,.059,.54,.428)
    else soft(oak,x,.71,z+s*.20,.47,.54,.059)
    for(const k of dining?[-1,1]:[0]){
      disk(linen,diningX+k*.195,.777,2.42+s*(dining?.34:.226),.132,.022)
      disk(aqua,diningX+(dining?k*.15:-.205),.82,2.42+s*(dining?.115:.16),.059,.11)
    }
  }
  const sofaWidth=compact?1.52:family?1.79:1.96, sofa=endWall-.05-sofaWidth/2
  box(0xb77455,sofa,.013,3.70,sofaWidth-.05,.024,1.04)
  for(const shift of [-.40,-.35,.35,.40])box(pale,sofa+shift*sofaWidth,.027,3.70,.036,.007,.98)
  soft(sage,sofa,.245,4.386,sofaWidth,.37,.835,.082)
  soft(sage,sofa,.645,4.705,sofaWidth-.02,.56,.20,.085)
  for(const s of [-1,1]){
    soft(sage,sofa+s*(sofaWidth/2-.085),.476,4.346,.165,.42,.76,.056)
    soft(0x789688,sofa+s*(sofaWidth-.34)/4,.471,4.287,(sofaWidth-.36)/2,.144,.62,.057)
    soft(s?rust:pale,sofa+s*(sofaWidth/2-.40),.737,4.52,.387,.391,.17,.073)
  }
  if(!compact){
    const coffee=sofa-.34
    disk(oak,coffee,.21,3.50,.065,.42)
    disk(pale,coffee,.439,3.50,.30,.044)
    disk(sage,coffee,.536,3.50,.073,.15)
    for(let i=0;i<7;i++){
      const angle=2*Math.PI*i/7
      part(i%2?0x54713c:0x779251,new T.SphereGeometry(.055,10,8).scale(1,2,1).rotateZ(.69).rotateY(angle),coffee-.074*Math.cos(angle),.66,3.50+.074*Math.sin(angle))
    }
  }
  batch('Кухня-гостиная')
  return root
}
