import {importedCar,rav4} from './rav4.js'
import {glazingMaterial} from './glass.js'
import * as T from 'three'
import {RoundedBoxGeometry} from 'three/addons/geometries/RoundedBoxGeometry.js'
import {settings} from './settings.js'

const width=1.85, doorLength=1.04
// Side projection of the outer corner relative to the closed door skin.
export function reach(degrees){
  const angle=T.MathUtils.degToRad(degrees)
  return doorLength*Math.sin(angle)+.04*(Math.cos(angle)-1)
}

// Project the actual Toyota door skin onto the cross-car axis. Skip glass,
// mirror and trim so the warning remains a comparison between body panels.
function ravReach(door,s){
  const skin=door.getObjectByName('Кузов').geometry.attributes.position
  const sin=Math.sin(door.rotation.y),cos=Math.cos(door.rotation.y)
  let extent=0
  for(let i=0;i<skin.count;i++){
    const z=door.position.z+skin.getZ(i)*cos-skin.getX(i)*sin
    extent=Math.max(extent,s*z-rav4.width/2)
  }
  return extent
}

export function placement(wall,count,gap){
  const [p,pw]=settings.pedestrian
  const path=p+pw/2+settings.pathWidth/2
  const ramp=wall-settings.cabins.find(c=>c.ramp).ramp.run
  const mid=(path+ramp)/2
  const occupied=count===2?rav4.width+width+gap:count?rav4.width:0
  const margin=(ramp-path-occupied)/2
  const centers=count===2?[path+margin+rav4.width/2,ramp-margin-width/2]:count?[mid]:[]
  return {path,ramp,margin,centers}
}

function vehicle(paint,toyota=false){
  const car=new T.Group()
  const trim=0x252f35, glass=glazingMaterial(.32), silver=0xb6bdbe
  function part(parent,color,x,y,z,l,h,b,r=.02){
    const obj=new T.Mesh(new RoundedBoxGeometry(l,h,b,2,r),new T.MeshStandardMaterial({color,roughness:.43,metalness:.18}))
    obj.position.set(x,y,z)
    obj.castShadow=obj.receiveShadow=true
    parent.add(obj)
    return obj
  }
  function hinge(name,x,y,z){
    const node=new T.Group()
    node.position.set(x,y,z)
    node.name=name
    car.add(node)
    return node
  }
  if(toyota)importedCar(car,hinge)
  else {
    // Keep the decorative faces in front of the body within the 4.60 m envelope.
    part(car,trim,0,.4,0,4.54,.32,1.74,.12)
    part(car,paint,-1.575,.735,0,1.39,.65,1.76,.12).name='Капот'
    part(car,paint,1.215,.735,0,2.11,.65,1.76,.12).name='Задняя часть кузова'
  }
  part(car,trim,-.36,.51,0,1.04,.17,1.74)
  for(const z of [-.42,.42]){
    part(car,trim,-.29,.69,z,.61,.18,.61,.07)
    part(car,trim,-.015,.95,z,.15,.57,.59,.06)
  }
  function pane(parent,points){
    const geo=new T.BufferGeometry().setFromPoints(points.map(p=>new T.Vector3(...p)))
    geo.setIndex(points.length===3?[0,1,2]:[0,1,2,0,2,3])
    geo.computeVertexNormals()
    const mesh=new T.Mesh(geo,glass)
    parent.add(mesh)
  }
  if(!toyota)pane(car,[[-1.42,1.04,-.82],[-1.42,1.04,.82],[-.81,1.55,.76],[-.81,1.55,-.76]])
  part(car,trim,-1.06,1.05,0,.49,.11,1.55)
  part(car,trim,1.19,1.18,0,.19,.32,1.37,.06)
  for(const z of [-.42,.42]){
    part(car,trim,-.015,1.32,z,.14,.19,.32,.045)
    part(car,trim,1.19,1.40,z,.14,.16,.30,.04)
  }
  const wheel=new T.Mesh(new T.TorusGeometry(.144,.019,8,24),new T.MeshStandardMaterial({color:trim}))
  wheel.position.set(-.74,1.14,.42)
  wheel.rotation.y=Math.PI/2
  car.add(wheel)
  if(toyota){
    part(car,trim,.06,.42,0,3.54,.085,1.628)
    part(car,trim,1.49,.72,0,1.12,.081,1.46)
    part(car,trim,1.15,.85,0,.16,.75,1.38)
    part(car,trim,.816,.65,0,.65,.22,1.35)
    part(car,trim,-1.06,.74,0,.38,.55,1.5)
    for(const s of [-1,1]){
      part(car,trim,1.646,.77,s*.685,.84,.42,.12)
      for(const x of [-1.37,1.32]){
        const hub=new T.Mesh(new T.CylinderGeometry(.209,.209,.023,28),new T.MeshStandardMaterial({color:0x36393f}))
        hub.position.set(x,.373,s*.778)
        hub.rotation.x=Math.PI/2
        car.add(hub)
      }
    }
    for(const s of [-1,1])part(car,trim,.01,.992,s*.81,.095,1.042,.059)
    return car
  }
  part(car,paint,.56,1.585,0,2.77,.12,1.56,.06)
  part(car,trim,.29,1.647,0,1.62,.02,1.24)
  {
    part(car,trim,-2.278,.69,0,.032,.3,1.02).name='Решётка'
    for(let i=-2;i<=2;i++)
      part(car,0x526069,-2.295,.69+i*.049,0,.01,.014,.96,.004)
  }
  const hatch=hinge('Багажник',1.96,1.55,0)
  pane(hatch,[[0,0,-.75],[0,0,.75],[.274,-.51,.79],[.274,-.51,-.79]])
  part(hatch,paint,.302,-.76,0,.06,.52,1.38)
  part(hatch,silver,.334,-.8,0,.012,.115,.48).name='Номер'
  for(const s of [-1,1]){
    part(car,silver,.55,1.68,s*.66,2.35,.055,.05)
    part(car,0xfff5cc,-2.261,.855,s*.68,.078,.12,.315).name='Фара'
    part(car,0xb02d27,2.261,.87,s*.78,.078,.16,.16).name='Фонарь'
    part(car,trim,.24,1.31,s*.789,.095,.55,.033)
    for(const x of [-1.46,1.46]){
      for(const [color,r,d] of [[0x232428,.356,.21],[silver,.235,.215],[trim,.158,.22],[silver,.079,.225]]){
        const tire=new T.Mesh(new T.CylinderGeometry(r,r,d,32),new T.MeshStandardMaterial({color}))
        tire.rotation.x=Math.PI/2
        tire.position.set(x,.356,s*.81)
        tire.castShadow=true
        car.add(tire)
      }
    }
    const door=hinge('Дверь '+s,-.88,0,s*.885)
    part(door,paint,.52,.755,0,doorLength,.59,.08)
    pane(door,[[0,1.04,-s*.015],[1,1.04,-s*.015],[1,1.55,-s*.11],[.07,1.55,-s*.11]])
    pane(car,[[-1.42,1.04,s*.82],[-.88,1.04,s*.87],[-.81,1.55,s*.775]])
    pane(car,[[.13,1.04,s*.87],[2.23,1.04,s*.79],[1.96,1.55,s*.75],[.13,1.55,s*.775]])
    part(car,trim,-1.115,1.295,s*.79,.84,.072,.077).rotation.z=.696
    part(car,trim,2.095,1.295,s*.77,.075,.6,.083).rotation.z=.49
    part(car,trim,1.54,1.29,s*.795,.073,.53,.065).rotation.x=-s*.13
    part(door,trim,1,1.29,-s*.044,.045,.53,.05).rotation.x=-s*.18
    part(door,silver,.86,.961,s*.041,.18,.036,.012)
    part(door,trim,.125,1.09,s*.105,.165,.103,.17)
    part(car,silver,1.04,.96,s*.881,.18,.035,.02)
  }
  return car
}

export function addParking(root,canopy){
  const cars=new T.Group()
  cars.name='Парковка'
  cars.add(vehicle(0xfafafa,true),vehicle(0x386487))
  cars.position.x=canopy.position.x-1
  root.add(cars)
  setParking(root)
}

export function setParking(root,count=0,gap=.45,doors=0,hatch=false,gate=false,degrees=60){
  const angle=T.MathUtils.degToRad(degrees)
  const canopy=root.getObjectByName('Навес')
  const layout=placement(canopy.position.z+settings.carport.width/2,count,gap)
  const cars=root.getObjectByName('Парковка')
  layout.between=layout.outside=0
  cars.children.forEach((car,i)=>{
    car.name=i===0?'Toyota RAV4 2022':'Кроссовер 2'
    car.visible=i<count
    car.position.z=layout.centers[i]??0
    car.getObjectByName('Багажник').rotation.z=hatch?1.52:0
    for(const s of [-1,1]){
      const open=doors===3 || doors===(s===1?1:2)
      const door=car.getObjectByName('Дверь '+s)
      door.rotation.y=open?-s*angle:0
      if(open && car.visible){
        const distance=i===0?ravReach(door,s):reach(degrees)
        if(count===2 && (i===0?s===1:s===-1))layout.between+=distance
        else layout.outside=Math.max(layout.outside,distance)
      }
    }
  })
  for(const s of [-1,1])root.getObjectByName('Створка '+s).rotation.y=gate?s*Math.PI/2:0
  return layout
}
