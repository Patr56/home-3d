import {drainage} from './exterior.js'
import {windowCuts,pane as glassPane} from './glass.js'
import {buildInterior,glazing} from './house-interior.js'
import {wallLamp} from './lamps.js'
import * as T from 'three'
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js'
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js'

// Metres. Local origin at the centre of the 8 × 14 m block, +X towards the porch.
// Roof, trim, grade and stair heights are estimates from sections and site photos.
export const houseDefaults = {
  // Approximate roof outlets [distance from ridge, position along ridge] in metres.
  vents: { terrace: [[.88,2.78],[.72,-3.9]], rear: [[.8,-4.4],[.8,-.4],[.8,4.35]] },
  floor: .743, eaveHeight: 2.92, pitch: 30, stairs: 5, stepDepth: .20, stepWidth: 1, stepZ: 2.45, treadThickness: .05, doorZ: 1.81,
  siding: 0xe6a953, steel: 0x493935, roof: 0x443c40, trim: 0x302a2c
}

export function buildHouse(options = {}) {
  const { vents, floor, eaveHeight, pitch, stairs, stepDepth, stepWidth, stepZ, treadThickness, doorZ, siding, steel, roof, trim } = { ...houseDefaults, ...options }
  const house = new T.Group()
  house.name = 'Жилой дом'
  const eave = floor + eaveHeight
  const slope = Math.tan(T.MathUtils.degToRad(pitch))
  const ridge = eave + slope * 4
  const timber = 0xc98d48, reveal = 0x815130, cream = 0xf6f2e6
  const zinc = 0x605454, base = 0xb0a18d
  const batches = new Map()
  const unit = new T.BoxGeometry().toNonIndexed()
  unit.deleteAttribute('uv')
  function add(color, geometry) {
    if (!batches.has(color)) batches.set(color, [])
    batches.get(color).push(geometry)
  }
  const cuts=windowCuts()
  let cutting=true
  function box(...args){
    if(cutting)cuts.cut(solid,...args)
    else solid(...args)
  }
  function solid(color, x, y, z, w, h, d) {
    add(color, unit.clone().scale(w,h,d).translate(x,y,z))
  }
  function beam(color, a, b, w, h=w) {
    const p = new T.Vector3(...a), q = new T.Vector3(...b)
    const rotation = new T.Quaternion().setFromUnitVectors(new T.Vector3(0,0,1), q.clone().sub(p).normalize())
    add(color, unit.clone().scale(w,h,p.distanceTo(q)).applyQuaternion(rotation).translate(...p.lerp(q,0.5).toArray()))
  }
  function panel(color, a, b, c, d) {
    const geo = new T.BufferGeometry()
    geo.setAttribute('position', new T.Float32BufferAttribute(d ? [...a,...b,...c,...a,...c,...d] : [...a,...b,...c], 3))
    geo.computeVertexNormals()
    add(color, geo)
  }
  // Body, foundation skirt, standing seams and horizontal timber courses.
  box(base,0,floor/2,0,7.94,floor,13.94)
  box(base,4.83,floor/2,-4.79,1.66,floor,2.93)
  finish(house,'Цоколь')
  house.add(buildInterior(floor,doorZ,steel))
  const shell=new T.Group()
  shell.name='Кровля и фасады'
  house.add(shell)
  const {center:exitZ,leaf}=glazing, hingeZ=exitZ-leaf/2
  // Openings. Width runs along the wall. Heights and spacing follow the sketch.
  function windowAt(axis, wall, offset, width, height, sill, count=2) {
    const sign = Math.sign(wall), low = floor+sill
    function piece(color,u,y,d,w,h,b) {
      const t = wall+sign*d
      if(axis==='x')box(color,t,low+y,offset+u,b,h,w)
      else box(color,offset+u,low+y,t,w,h,b)
    }
    for(let i=0;i<count;i++){
      const span=(width-.068)/count
      cuts.add(axis==='x',wall,offset+(i+.5-count/2)*span,low+height/2,span-.064,height-.13)
    }
    const surround=axis==='x'&&Math.abs(wall)===4?trim:timber
    piece(surround,0,height/2,.038,width+.074,height+.074,.076)
    piece(cream,0,height/2,.082,width,height,.04)
    piece(cream,0,0,.134,width+.095,.034,.178)
    piece(cream,0,-.021,.22,width+.095,.035,.012)
    const span=(width-.068)/count
    for(let i=0;i<count;i++){
      const u=(i+.5-count/2)*span
      const sash=i===Math.floor(count/2)
      function rim(c,depth,inset,b){
        const w=span-.064-2*inset,h=height-.13-2*inset
        function strip(t,y,l,r){
          const v=wall+sign*depth
          if(axis==='x')solid(c,v,low+y,offset+t,.016,r,l)
          else solid(c,offset+t,low+y,v,l,r,.016)
        }
        for(const side of [-1,1]){
          strip(u+side*(w-b)/2,height/2,b,h)
          strip(u,height/2+side*(h-b)/2,w-2*b,b)
        }
      }
      if(sash)rim(0xfffcf4,.113,-.019,.044)
      rim(0x373636,sash?.108:.094,sash?.025:0,.009)
    }
  }
  windowAt('z',7,0,1.8,2,.19,3)
  windowAt('z',-7,-2.29,1.4,2.1,.16)
  windowAt('z',-7,.73,.8,1.5,.76,1)
  for(const z of [4.79,1.27,-1.85])windowAt('x',-4,z,1.4,2.1,.16)
  windowAt('x',5.7,-4.79,1.4,2.1,.16)
  for(const z of [-2.18,-.045])windowAt('x',4,z,.8,1.5,.76,1)
  // Fixed sidelights and the low threshold of the glazed terrace door.
  for(const sign of [-1,1]){
    const z=exitZ+sign*(.5+leaf/4), width=1-leaf/2
    cuts.add(true,4,z,floor+1.05,width-.1,1.98)
    box(reveal,4.082,floor+1.07,z+sign*.025,.04,2.14,width+.05)
    box(cream,4.105,floor+1.05,z,.06,2.1,width)
  }
  // The removable envelope includes the ceiling, but not the terrace floor.
  box(cream,0,floor+2.75,0,8,.10,14)
  box(cream,4.85,floor+2.75,-4.79,1.7,.1,3)
  box(steel,-4.004,(floor+eave)/2,0,.008,eaveHeight,14)
  for(const [a,b] of [[-7,-6.29],[-3.29,1],[6,7]])
    box(steel,4.004,(floor+eave)/2,(a+b)/2,.008,eaveHeight,b-a)
  const porchSpans=[[1,doorZ-.44],[doorZ+.44,hingeZ],[hingeZ+leaf,6]]
  for (let side of [-1,1]) {
    const z = side*7.02
    box(siding,0,(eave+floor)/2,z,8,eaveHeight,.05)
    panel(siding,[-4,eave,z],[4,eave,z],[0,ridge,z])
    for(let y=floor+.135;y<ridge-.08;y+=.135) {
      const w = 8 - 2*Math.max(0,y-eave)/slope
      box(timber,0,y,z+side*.029,w,.011,.012)
    }
    for (let x of [-4,4]) {
      box(trim,x,eave/2+.1,z,.116,eave-.15,.12)
      beam(trim,[x,eave,z+side*.055],[0,ridge,z+side*.055],.13,.14)
    }
    box(trim,0,ridge-.67,z+side*.04,.49,.5,.05)
    for (let i=-3;i<=3;i++) box(timber,0,ridge-.67+i*.065,z+side*.074,.47,.03,.035)
    if(side===1){
      box(reveal,0,ridge-1.36,7.068,.54,.83,.021)
      box(siding,0,ridge-1.36,7.082,.515,.805,.014)
      for(let i=-2;i<=2;i++)box(timber,0,ridge-1.36+i*.135,7.091,.515,.008,.006)
      box(trim,.198,ridge-1.47,7.11,.032,.093,.03)
    }
    box(trim,0,floor,z+side*.034,8,.055,.06)
    for(let z0=-6.93;z0<7;z0+=.115) {
      if(side>0 && ((z0>1&&z0<6)||(z0>-6.29&&z0<-3.29)))continue
      box(zinc,side*4.012,(floor+eave)/2,z0,.032,eaveHeight-.012,.017)
    }
  }

  // Align the horizontal boards around the corners of the terrace.
  const slatY=i=>.125+i*.19, slatHeight=.105, slatDepth=.07

  // Gabled extensions: connect both transverse roof planes to the valley
  // where their height meets the long roof. Keep seams out of the valleys.
  const wings = [{center:3.5, half:2.5, end:7, open:true}, {center:-4.79, half:1.5, end:5.7, open:false}]
  for (const side of [-1,1]) {
    const point = (r,z) => [side*r,ridge-slope*r,z]
    // Stop the main roof at the wall behind the porch cladding.
    const porch = wings.find(wing=>wing.open)
    const start = porch.center-porch.half, stop = porch.center+porch.half
    const spans = side>0 ? [[-7.12,start,4.09],[start,stop,4],[stop,7.12,4.09]] : [[-7.12,7.12,4.09]]
    for(const [a,b,run] of spans)
      panel(roof,point(0,a),point(0,b),point(run,b),point(run,a))
    for (let z=-7.08;z<7.1;z+=.315) {
      let run=4.09
      if(side>0)for(const {center,half} of wings)run=Math.min(run,4-half+Math.abs(z-center))
      beam(zinc,point(0,z),point(run,z),.034,.046)
    }
    for(const z of [-7.12,7.12])beam(trim,point(0,z),point(4.09,z),.14,.14)
  }
  const ridgeTop = ridge + .075
  box(trim,0,ridgeTop-.05,0,.18,.1,14.32)
  for (const [x,start,end] of [[-4.067,-7.12,7.12],[4.067,-7.12,-6.29],[4.067,-3.29,1],[4.067,6,7.12]])
    box(trim,x,eave-.03,(start+end)/2,.12,.15,end-start)
  for (const {center,half,end,open} of wings) {
    const top = eave + slope*half
    if(open) {
      const wall = 4.055
      for(const [a,b] of porchSpans)
        box(siding,wall-.0275,(floor+eave)/2,(a+b)/2,.055,eaveHeight,b-a)
      for(const [z,w,h] of [[doorZ,.88,2.06],[exitZ,leaf,2.1]])
        box(siding,wall-.0275,(floor+h+eave)/2,z,.055,eaveHeight-h,w)
      finish(shell,'Наружная отделка и основная крыша')
      // Deck boards run parallel to the outer edge, independent of the stair pitch.
      const pavingY=.043, tread=.032, gap=.005
      const tones=[0x805740,0x855b43,0x78523e,0x79513b]
      const rows=Math.round((end-4)/.15)
      const pitchX=(end-4)/rows
      // Continuous skirt, inset from the edge of the deck like the house base.
      const fascia=.255, skirtH=floor-tread-fascia
      box(base,(3.97+end-.03)/2,skirtH/2,center,end-4,skirtH,half*2-.06)
      for(let j=0;j<3;j++)
        box(timber,(4+end)/2,floor-tread-(j+.5)*fascia/3,center,end-4,fascia/3-.003,half*2)
      box(trim,(4+end)/2,skirtH-.012,center,end-4+.08,.024,half*2+.09)
      box(reveal,(4+end)/2,floor-tread-.003,center,end-4,.006,half*2)
      for(let i=0;i<rows;i++){
        box(tones[i%4],4+(i+.5)*pitchX,floor-tread/2,center,pitchX-gap,tread,half*2)
      }
      finish(house,'Настил террасы')
      // Five individual treads outside the fascia. The first is flush with the deck.
      const rise=(floor-pavingY)/stairs
      const stair=new T.Group()
      stair.name='Лестница террасы'
      stair.position.set(end,0,stepZ)
      house.add(stair)
      const profile=new T.Shape()
      profile.moveTo(0,floor-treadThickness)
      for(let i=0;i<stairs;i++){
        const level=floor-i*rise
        box(0x443937,(i+.5)*stepDepth,level-treadThickness/2,0,stepDepth-.002,treadThickness,stepWidth)
        profile.lineTo((i+1)*stepDepth,level-treadThickness)
        if(i<stairs-1)profile.lineTo((i+1)*stepDepth,level-rise-treadThickness)
      }
      finish(stair,'Доски ступеней')
      profile.lineTo(stairs*stepDepth,pavingY)
      profile.lineTo((stairs-1.42)*stepDepth,pavingY)
      profile.lineTo(0,floor-treadThickness-rise)
      profile.closePath()
      const stringer=new T.ExtrudeGeometry(profile,{depth:.045,bevelEnabled:false})
      stringer.deleteAttribute('uv')
      for(const side of [-1,1])
        add(0x332f2e,stringer.clone().translate(0,0,side*(stepWidth/2-.031)-.0225))
      finish(stair,'Боковые косоуры')
      box(0x5d5650,stairs*stepDepth+.154,pavingY+.005,0,.305,.01,.64)
      finish(stair,'Коврик')
      // Front elevation 1–6: the posts meet the sloped roof, with no front infill.
      const innerPosts=[2.875,4.125]
      for(const z of [1.075,...innerPosts,5.925]){
        const h = top - slope*Math.abs(z-center) - .075
        box(trim,end-.075,(h+floor)/2,z,.15,h-floor,.15)
      }
      // Longitudinal timbers touch the lining at their downhill edge.
      const size=.15, run=end-size-wall
      for(const z of innerPosts){
        const upper=top-.053-slope*(Math.abs(z-center)+size/2)
        box(trim,wall+run/2,upper-size/2,z,run,size,size)
      }
      wallLamp(shell,4.105,top-1.08,center,true)
      for(const z of [center-half,center+half]){
        box(trim,(4+end)/2,(eave+floor)/2,z,.06,eave-floor,.06)
        for(let i=0;i<15;i++)box(steel,(4+end)/2,floor+slatY(i),z,end-4-.01,slatHeight,slatDepth)
      }
      // The gable cladding sits at the house wall, three metres behind the posts.
      panel(siding,[wall,eave,center-half],[wall,top,center],[wall,eave,center+half])
      for(let y=floor+.135;y<top-.05;y+=.135){
        if(y<floor+2.1){
          for(const [a,b] of porchSpans)
            box(timber,wall+.005,y,(a+b)/2,.01,.011,b-a)
        }else box(timber,wall+.005,y,center,.01,.011,2*Math.min(half,(top-y)/slope))
      }
    } else {
      for(const sign of [-1,1])
        box(steel,4.85,(floor+eave)/2,center+sign*(half+.004),1.7,eaveHeight,.008)
      box(siding,end+.013,(floor+eave)/2,center,.026,eaveHeight,3)
      for(let y=floor+.135;y<top-.05;y+=.135)
        box(timber,end+.034,y,center,.013,.012,2.988-2*Math.max(0,y-eave)/slope)
    }
    if(!open)panel(siding,[end,eave,center-half],[end,top,center],[end,eave,center+half])
    box(trim,(4-half+end)/2,top+.033,center,end-4+half+.24,.09,.16)
    for (const s of [-1,1]) {
      const z = center+s*half
      const pt = (r,x) => [x,top-r*slope+.012,center+s*r]
      panel(roof,pt(0,4-half),pt(half,4),pt(half,end+.1),pt(0,end+.1))
      if(open){
        // Sloped timber lining follows the roof, leaving the full height open.
        const under = (r,x)=>[x,top-r*slope-.053,center+s*r]
        panel(siding,under(0,4),under(half,4),under(half,end),under(0,end))
        // Keep the entire angled beam below the metal and the sloped lining.
        const beamH=.135
        const beamY=top-.053-beamH/2*Math.hypot(1,slope)
        beam(trim,[end-.075,beamY,center],[end-.075,beamY-half*slope,z],.15,beamH)
      }
      beam(trim,pt(0,end+.1),pt(half,end+.1),.115,.125)
      beam(trim,pt(0,4-half),pt(half,4),.072)
      for(let x=end+.025;x>4-half;x-=.315)
        beam(zinc,pt(0,x),pt(Math.min(half,x-4+half),x),.034,.045)
      box(trim,(end+4)/2,eave-.025,z,end-4+.18,.115,.1)
      if(!open) {
        const inner=z-s*.14
        box(trim,end+.057,(floor+eave)/2,inner,.047,eaveHeight,.073)
        beam(trim,[end+.057,eave,inner],[end+.057,top-.14*slope,center],.071)
        box(trim,end,(floor+eave)/2,z,.11,eaveHeight,.11)
        for(let x=4.13;x<end;x+=.115)box(zinc,x,(floor+eave)/2,z,.017,eaveHeight-.012,.032)
      }
    }
  }
  drainage(shell,eave,wings)
  cutting=false
  box(reveal,4.082,floor+2.12,exitZ,.04,.04,leaf)
  box(cream,4,floor+2.07,exitZ,.27,.06,leaf)
  box(zinc,4,floor+.009,exitZ,.28,.018,leaf)
  for(const s of [-1,1])box(trim,4.062,floor+1.07,doorZ+s*.449,.114,2.14,.092)
  box(trim,4.062,floor+2.08,doorZ,.114,.12,.99)

  for(const [side,positions] of Object.entries(vents)){
    const capped = side === 'rear'
    for(const [distance,z] of positions){
      const x = capped ? -distance : distance
      const y = ridge-slope*distance
      box(trim,x,y,z,.42,.18,.42)
      const baseY = y - .06
      const pipeTop = capped ? ridgeTop - .05 : ridgeTop
      const pipe = new T.CylinderGeometry(.087,.087,pipeTop-baseY,24,1,true).toNonIndexed()
      pipe.deleteAttribute('uv')
      add(trim,pipe.translate(x,(baseY+pipeTop)/2,z))
      if(capped) {
        box(trim,x,ridgeTop-.035,z,.25,.07,.25)
      } else {
        const rim = new T.RingGeometry(.078,.087,24).toNonIndexed()
        rim.deleteAttribute('uv')
        add(trim,rim.rotateX(-Math.PI/2).translate(x,pipeTop,z))
        const inside = new T.CylinderGeometry(.078,.078,pipeTop-y,24,1,true).toNonIndexed()
        inside.deleteAttribute('uv')
        add(0x161417,inside.translate(x,(pipeTop+y)/2,z))
      }
    }
  }
  function finish(parent,prefix){
    for(const [color,parts] of batches){
      const material = new T.MeshStandardMaterial({
        color,side:T.DoubleSide,roughness:.77,
        metalness:[trim,steel,roof,zinc].includes(color)?.18:0
      })
      const mesh = new T.Mesh(mergeGeometries(parts),material)
      mesh.name = prefix+' • '+material.color.getHexString()
      mesh.castShadow = mesh.receiveShadow = true
      parent.add(mesh)
    }
    batches.clear()
  }
  finish(shell,'Кровля и наличники')

  function terraceGroup(name,x=0,z=0){
    const group=new T.Group()
    group.name=name
    group.position.set(x,floor,z)
    house.add(group)
    return group
  }
  // Outward swing with hinges on the right seen from the garden.
  const door=terraceGroup('Дверь Д-2',4.14,hingeZ)
  door.userData={doorId:'Д-2',closedTip:[0,leaf],openAngle:Math.PI/2}
  door.rotation.y=Math.PI/2
  for(const z of [.034,leaf-.034])box(cream,-.027,1.03,z,.054,2.01,.066)
  for(const y of [.077,1.994])box(cream,-.027,y,leaf/2,.054,.088,leaf-.134)
  glassPane(door,true,-.026,leaf/2,1.035,leaf-.13,1.84)
  for(const y of [.18,1.04,1.89])box(zinc,0,y,0,.026,.095,.026)
  for(const s of [-1,1]){
    box(trim,-.027+s*.052,1,leaf-.04,.055,.04,.034)
    box(trim,-.027+s*.08,1,leaf-.09,.02,.025,.13)
  }
  finish(door,'Створка')

  // Front rail follows the existing posts and stops flush with both stair edges.
  const rails=terraceGroup('Перила террасы',6.925)
  const left=stepZ-stepWidth/2, right=stepZ+stepWidth/2
  // The right side of the opening meets the first inner roof post.
  box(trim,0,.475,left-.045,.09,.95,.09)
  for(const [a,b] of [[1.15,left],[Math.max(right,2.95),4.05],[4.2,5.85]]){
    box(trim,0,.975,(a+b)/2,.105,.05,b-a)
    const start=a, end=b===left?b-.09:b
    for(let i=0;i<5;i++)
      box(steel,0,slatY(i),(start+end)/2,slatDepth,slatHeight,end-start)
  }
  finish(rails,'Горизонтальные планки и поручень')

  const oak=0x875338, maple=0xdeaf79, linen=0xefe1c9, sage=0x77968b
  function cushion(color,x,y,z,w,h,d,angle=0){
    const part=new RoundedBoxGeometry(w,h,d,2,.048)
    part.deleteAttribute('uv')
    add(color,part.rotateY(angle).translate(x,y,z))
  }
  // Two runs of the sofa share the corner. Keep the wall side free for Д-2.
  const sofa=terraceGroup('Угловой диван')
  for(const [x,z,w,d] of [[6.5,4.35,.62,3],[5.29,5.54,1.8,.62]]){
    box(oak,x,.278,z,w,.094,d)
    for(const i of [-1,1])for(const j of [-1,1])
      box(trim,x+i*(w/2-.06),.117,z+j*(d/2-.06),.065,.234,.065)
  }
  for(const y of [.395,.555,.715]){
    box(oak,6.795,y,4.35,.035,.126,3)
    box(oak,5.58,y,5.83,2.38,.126,.035)
  }
  for(const z of [2.91,4.32,5.77])box(oak,6.75,.52,z,.05,.56,.05)
  for(const x of [4.45,5.55])box(oak,x,.52,5.79,.05,.56,.05)
  for(let i=0;i<5;i++){
    cushion(linen,6.477,.397,3.15+i*.60,.59,.145,.594)
    cushion(sage,6.675,.665,3.15+i*.60,.135,.43,.587)
  }
  for(let i=0;i<3;i++){
    cushion(linen,4.69+i*.6,.397,5.515,.59,.145,.59)
    cushion(sage,4.755+i*.65,.665,5.702,.64,.43,.134)
  }
  cushion(0xb35c3d,4.69,.645,5.488,.37,.352,.15,.23)
  cushion(linen,6.355,.666,5.38,.43,.394,.174,.82)
  cushion(0xb35c3d,6.49,.646,3.125,.139,.352,.363,-.31)
  finish(sofa,'Диван')

  // Narrow pedestal table. Its edge clears the tip of the open door by 80 cm.
  const table=terraceGroup('Стол на террасе',6.01,4.48)
  for(const z of [-.425,.425]){
    box(trim,0,.02,z,.48,.04,.21)
    box(trim,0,.365,z,.064,.66,.064)
    box(trim,0,.682,z,.44,.046,.09)
  }
  for(let i=0;i<5;i++)box(maple,(i-2)*.10,.73,0,.096,.05,1.44)
  function dish(color,x,y,z,top,bottom,h){
    const geometry=new T.CylinderGeometry(top,bottom,h,32).toNonIndexed()
    geometry.deleteAttribute('uv')
    add(color,geometry.translate(x,y,z))
  }
  for(const z of [-.43,.17]){
    dish(cream,.038,.767,z,.13,.105,.024)
    dish(0x44685d,-.115,.808,z+.164,.05,.04,.106)
    dish(0x513121,-.115,.862,z+.164,.042,.042,.003)
  }
  dish(cream,-.044,.767,.514,.116,.099,.024)
  finish(table,'Стол')
  return house
}
