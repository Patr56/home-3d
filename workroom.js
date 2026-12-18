import * as T from 'three'
import {RoundedBoxGeometry} from 'three/addons/geometries/RoundedBoxGeometry.js'
import {mergeGeometries} from 'three/addons/utils/BufferGeometryUtils.js'

// All three layouts share the same wet area, woodworking bench and art station.
// Units in metres above the finished floor. The front windows face local +Z.
export function workroom(length,depth,split,along){
  const g=new T.Group()
  g.name='Оборудование мастерской'
  const batches=new Map()
  let shift=0
  function part(c,geo){
    if(!batches.has(c))batches.set(c,[])
    batches.get(c).push(geo.translate(shift,0,0))
  }
  function box(c,x,y,z,w,h,d,az=0,ax=0){
    part(c,new T.BoxGeometry(w,h,d).rotateZ(az).rotateX(ax).translate(x,y,z))
  }
  function round(c,x,y,z,r,h,rot=0){
    part(c,new T.CylinderGeometry(r,r,h,18).rotateX(rot).translate(x,y,z))
  }
  const birch=0xd6ac7d, oak=0xaa7147, dark=0x59443b, iron=0x363f40, metal=0xb3bfbb
  const enamel=0xe6e6db, green=0x476761, blue=0x385d70, rust=0xb85d3d
  const colors=[rust,0xd59735,green,blue,0x714e54,enamel]
  // The sink and boiler share the rear wall in the art room.
  const large=length===8
  shift=split
  // Cabinet and recessed sink, with a raised mixer along the back rim.
  box(green,.57,.44,.43,.84,.83,.57)
  for(const x of [.37,.77]){
    box(0x608077,x,.47,.73,.383,.72,.035)
    box(iron,x,.76,.76,.15,.024,.028)
  }
  box(metal,.57,.86,.43,.89,.035,.64)
  box(0x61787a,.57,.885,.47,.61,.022,.38)
  for(const x of [.25,.89])box(enamel,x,.915,.47,.05,.09,.46)
  for(const z of [.255,.685])box(enamel,.57,.915,z,.62,.09,.045)
  round(iron,.57,.90,.48,.034,.01)
  round(metal,.57,1.04,.18,.025,.32)
  round(metal,.57,1.20,.31,.022,.29,Math.PI/2)
  round(metal,.57,1.16,.45,.023,.10)
  box(metal,.656,1.02,.18,.15,.024,.032)

  // Wall-mounted heater above the basin with an indicator and two short feeds.
  round(enamel,.57,1.90,.344,.234,.628)
  for(const y of [1.595,2.205])round(0xcbd6d0,.57,y,.344,.236,.037)
  box(iron,.57,1.86,.576,.103,.154,.019)
  round(0x55beac,.57,1.891,.592,.023,.012,Math.PI/2)
  round(metal,.57,1.822,.592,.02,.014,Math.PI/2)
  for(const s of [-1,1]){
    const x=.57+s*.086
    round(metal,x,1.49,.288,.013,.21)
    round(s<0?blue:rust,x,1.55,.288,.026,.049)
    round(metal,x,1.39,.195,.013,.19,Math.PI/2)
  }

  shift=-.78
  // Joiner's bench, front vise, plane and tool wall.
  const span=large?3.18:2.66, mid=1.08+span/2
  for(const x of [1.2,1.08+span-.12]){
    for(const z of [.25,.78])box(oak,x,.42,z,.108,.84,.108)
    box(oak,x,.20,.515,.095,.105,.62)
  }
  box(birch,mid,.23,.5,span-.14,.052,.56)
  box(oak,mid,.773,.806,span,.135,.065)
  box(birch,mid,.868,.5,span,.09,.75)
  for(let i=0;i<8;i++)round(dark,1.21+i*(span-.26)/7,.915,.764,.013,.004)
  box(blue,1.45,.81,.91,.38,.175,.094)
  round(iron,1.45,.812,.987,.042,.087,Math.PI/2)
  box(metal,1.45,.81,1.046,.34,.021,.022,.32)
  box(iron,mid+.15,.946,.58,.265,.056,.075)
  box(oak,mid+.10,1.00,.58,.052,.088,.05,.32)
  box(0x80644d,mid,1.60,.128,span-.03,1.15,.048)
  for(const y of [1.10,2.14])box(dark,mid,y,.162,span,.053,.054)
  for(let i=0;i<5;i++){
    const x=1.24+i*.118
    box(i%2?rust:birch,x,1.46,.201,.057,.18,.055)
    box(metal,x,1.67,.20,.032,.24,.018)
  }
  box(dark,1.476,1.555,.222,.63,.039,.045)
  for(const x of [1.94,2.22]){
    box(oak,x,1.61,.192,.049,.46,.05)
    box(x<2?iron:birch,x,1.856,.20,.215,.084,.085)
  }
  {
    for(let i=0;i<4;i++){
      const x=2.55+.18*i
      box(metal,x,1.61,.205,.026,.64,.035)
      for(const y of [1.46,1.91])box(blue,x+.042,y,.206,.11,.041,.046)
      box(rust,x+.079,1.354,.206,.035,.18,.041)
    }
    for(let i=0;i<3;i++)box(i%2?oak:birch,mid-.36,.29+i*.065,.56,span-1.11,.06,.22)
  }

  shift=0
  // Leave the end clear for the doors on the end-veranda variants.
  if(along){
  for(const z of [1.32,2.38]){
    box(iron,.126,1.37,z,.046,1.41,.054)
    for(const y of [.89,1.32,1.75])box(iron,.259,y,z,.32,.048,.048)
  }
  for(let i=0;i<3;i++){
    const y=.952+i*.43
    for(let j=0;j<=i;j++)box(j%2?oak:birch,.257,y+j*.071,1.83,.19,.065,1.78-j*.23)
  }

  }
  // Compact mitre saw, dust collector under the bench, hose up to the saw.
  const saw=large?2.89:2.44
  box(green,saw,.963,.51,.63,.1,.49)
  box(iron,saw,1.04,.36,.62,.11,.04)
  round(metal,saw,1.20,.50,.153,.045,Math.PI/2)
  round(iron,saw,1.20,.50,.042,.065,Math.PI/2)
  box(green,saw,1.36,.51,.33,.06,.10)
  box(iron,saw+.1,1.41,.51,.14,.05,.05)
  round(blue,saw,.57,.53,.184,.37)
  round(iron,saw,.78,.53,.199,.065)
  round(iron,saw+.244,.92,.3,.03,.51)
  for(const y of [.68,1.16])box(iron,saw+.127,y,.30,.29,.055,.055)
  // Flat paper drawers below the drawing surface.
  if(large){
    for(let i=0;i<5;i++){
      box(oak,6.53,.22+i*.099,depth-.48,.47,.093,.51)
      box(metal,6.53,.22+i*.099,depth-.75,.20,.02,.025)
    }
    const mobile=new T.Group()
    mobile.name='Сборочный стол'
    finish(g)
    batches.clear()
    // Keep both ways around the assembly table clear with the door open.
    const x=1.945, z=2.28
    for(const dx of [-.55,.55])for(const dz of [-.30,.30])
      {
        box(iron,x+dx,.46,z+dz,.066,.72,.066)
        round(iron,x+dx,.055,z+dz,.055,.049,Math.PI/2)
        box(metal,x+dx,.111,z+dz,.071,.036,.065)
      }
    box(birch,x,.846,z,1.36,.078,.80)
    for(let i=0;i<3;i++)box(i%2?oak:birch,x,.905,z-.122+i*.122,1.02,.04,.113)
    finish(mobile)
    g.add(mobile)
    batches.clear()
  }
  // Face the open floor between the stool and the sofa.
  const easel=large?length-1.80:length-.8
  for(const side of [-1,1])box(oak,easel+side*.225,.84,.499,.061,1.70,.052,side*.17)
  box(oak,easel,1.12,.496,.065,1.74,.06)
  box(oak,easel,.426,.31,.061,.89,.06,0,.4)
  box(dark,easel,.815,.58,1.06,.051,.23)
  box(enamel,easel,1.253,.572,.975,.82,.055)
  box(0x92bbc4,easel,1.25,.607,.885,.73,.015)
  round(0xf4c66d,easel+.205,1.44,.622,.095,.019,Math.PI/2)
  box(blue,easel-.098,1.172,.633,.648,.226,.018,-.22)
  box(green,easel+.133,1.125,.648,.57,.258,.019,.29)
  box(0xc28650,easel,1.005,.663,.884,.193,.018)
  box(oak,easel,1.68,.578,.245,.042,.117)

  // Drawing table under the window, water jars, paint, paper and a stool.
  const w=large?1.40:1.24, z=depth-.484
  const table=split+1.24+w/2
  const seatX=table-.23, seatZ=z-.10
  for(const x of [table-w/2+.152,table+w/2-.152]){
    for(const s of [-1,1])box(oak,x,.39,z+s*.18,.067,.8,.074,0,s*.27)
    box(oak,x,.21,z,.057,.054,.49)
  }
  box(birch,table,.802,z,w,.065,.72)
  box(enamel,seatX,.844,z,.585,.018,.403)
  for(let i=0;i<5;i++){
    const x=table-w/2+.087+.073*i
    round(colors[i],x,.889,z+.21,.031,.108)
    round(iron,x,.949,z+.21,.032,.016)
  }
  const jar=table+w/2-.16
  round(blue,jar,.923,z+.045,.074,.176)
  for(let i=0;i<5;i++){
    box(birch,jar+(i-2)*.027,1.048,z+.045,.013,.25,.013,-(i-2)*.17)
    box(colors[i],jar+(i-2)*.048,1.175,z+.045,.025,.049,.02,-(i-2)*.17)
  }
  round(green,seatX,.47,seatZ,.188,.072)
  for(const dx of [-.11,.11])for(const dz of [-.11,.11])
    box(oak,seatX+dx,.225,seatZ+dz,.04,.45,.04)
  if(large){
    const shelf=length-.68
    box(0xa47a54,shelf,.96,.251,1.00,1.92,.295)
    for(let i=0;i<4;i++){
      const y=.18+.427*i
      box(birch,shelf,y,.366,.97,.05,.33)
      for(let j=0;j<5;j++)box(colors[(j+i)%6],shelf-.31+j*.155,y+.16,.39,.123,.27,.25)
    }
  }
  if(large){
    const couch=new T.Group()
    couch.name='Диван 165 × 78 см'
    couch.position.set(length-.54,0,depth-1.78)
    function cushion(color,x,y,z,w,h,d,r,tilt=0,roll=0){
      const shape=new RoundedBoxGeometry(w,h,d,2,r)
      const mesh=new T.Mesh(shape,new T.MeshStandardMaterial({color,roughness:.94}))
      mesh.position.set(x,y,z)
      mesh.rotation.set(roll,0,tilt)
      mesh.castShadow=mesh.receiveShadow=true
      couch.add(mesh)
    }
    const cloth=0x456762
    cushion(cloth,0,.235,0,.78,.208,1.65,.055)
    cushion(cloth,.32,.527,0,.14,.622,1.54,.06)
    for(const s of [-1,1]){
      for(const x of [-.29,.29])cushion(dark,x,.077,s*.719,.075,.154,.075,.012)
      cushion(cloth,-.017,.405,s*.756,.743,.405,.138,.047)
      cushion(0x77958b,-.064,.408,s*.344,.637,.159,.677,.053)
      cushion(0x668981,.195,.673,s*.344,.157,.443,.681,.076,-.155)
    }
    cushion(0xd38c53,.022,.645,-.46,.163,.342,.343,.072,-.28,.19)
    g.add(couch)
  }
  if(!large){
    const x=table+.22
    box(0xa47a54,x,.37,z,.36,.72,.56)
    for(let i=0;i<3;i++){
      box(birch,x,.15+i*.225,z-.293,.34,.20,.034)
      box(dark,x,.15+i*.225,z-.318,.151,.02,.024)
    }
  }
  function finish(parent){
   for(const [color,pieces] of batches){
    const object=new T.Mesh(mergeGeometries(pieces),new T.MeshStandardMaterial({color,roughness:.72}))
    object.castShadow=object.receiveShadow=true
    parent.add(object)
   }
  }
  finish(g)
  return g
}

export function parkTable(studio,along,parked){
  const table=studio.getObjectByName('Сборочный стол')
  if(!table)return
  table.rotation.y=parked && along?Math.PI/2:0
  table.position.set(1.945,0,2.28).applyEuler(table.rotation).negate()
  table.position.add(new T.Vector3(...(!parked?[1.945,0,2.28]:along?[.86,0,2.52]:[2.05,0,3.43])))
}
