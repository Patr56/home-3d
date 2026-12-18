import * as T from 'three'
import {RoundedBoxGeometry} from 'three/addons/geometries/RoundedBoxGeometry.js'
import {settings} from './settings.js'

const width=1.85, doorLength=1.04
// Side projection of the outer corner relative to the closed door skin.
export function reach(degrees){
  const angle=T.MathUtils.degToRad(degrees)
  return doorLength*Math.sin(angle)+.04*(Math.cos(angle)-1)
}

export function placement(wall,count,gap){
  const [p,pw]=settings.pedestrian
  const path=p+pw/2+settings.pathWidth/2
  const ramp=wall-settings.cabins.find(c=>c.ramp).ramp.run
  const mid=(path+ramp)/2
  const margin=(ramp-path-count*width-(count===2?gap:0))/2
  return {path,ramp,margin,centers:count===2?[mid-(width+gap)/2,mid+(width+gap)/2]:count?[mid]:[]}
}

function vehicle(paint){
  const car=new T.Group()
  const trim=0x252f35, glass=0x385160, silver=0xb6bdbe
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
  // Keep the decorative faces in front of the body within the 4.60 m envelope.
  part(car,trim,0,.4,0,4.54,.32,1.74,.12)
  part(car,paint,-1.575,.735,0,1.39,.65,1.76,.12).name='Капот'
  part(car,paint,1.215,.735,0,2.11,.65,1.76,.12).name='Задняя часть кузова'
  part(car,trim,-.36,.51,0,1.04,.17,1.74)
  for(const z of [-.42,.42]){
    part(car,trim,-.29,.69,z,.61,.18,.61,.07)
    part(car,trim,-.015,.95,z,.15,.57,.59,.06)
  }
  part(car,glass,1.06,1.28,0,1.8,.59,1.58,.13)
  part(car,glass,-1,1.28,0,.25,.56,1.58,.08)
  part(car,glass,-1.13,1.29,0,.85,.08,1.5).rotation.z=.73
  part(car,paint,.56,1.585,0,2.77,.12,1.56,.06)
  part(car,trim,.29,1.647,0,1.62,.02,1.24)
  part(car,trim,-2.278,.69,0,.032,.3,1.02).name='Решётка'
  for(let i=-2;i<=2;i++)
    part(car,0x526069,-2.295,.69+i*.049,0,.01,.014,.96,.004)
  const hatch=hinge('Багажник',1.96,1.55,0)
  part(hatch,glass,.135,-.25,0,.075,.59,1.46).rotation.z=.48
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
    part(door,glass,.56,1.285,-s*.042,.95,.49,.038).rotation.x=-s*.18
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
  cars.add(vehicle(0xece9df),vehicle(0x386487))
  cars.position.x=canopy.position.x-1
  root.add(cars)
  setParking(root)
}

export function setParking(root,count=0,gap=.45,doors=0,hatch=false,gate=false,degrees=60){
  const angle=T.MathUtils.degToRad(degrees)
  const canopy=root.getObjectByName('Навес')
  const layout=placement(canopy.position.z+settings.carport.width/2,count,gap)
  const cars=root.getObjectByName('Парковка')
  cars.children.forEach((car,i)=>{
    car.name='Кроссовер '+(i+1)
    car.visible=i<count
    car.position.z=layout.centers[i]??0
    car.getObjectByName('Багажник').rotation.z=hatch?1.52:0
    for(const s of [-1,1]){
      const open=doors===3 || doors===(s===1?1:2)
      car.getObjectByName('Дверь '+s).rotation.y=open?-s*angle:0
    }
  })
  for(const s of [-1,1])root.getObjectByName('Створка '+s).rotation.y=gate?s*Math.PI/2:0
  return layout
}
