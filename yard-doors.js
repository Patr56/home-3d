import * as T from 'three'

// One flag per doorway. Both leaves above the ramp move together.
export const entrances=[
  {id:1,name:'Хозблок 6 м'},
  {id:2,name:'Хозблок 5 м'},
  {id:4,name:'Уличный туалет'}
]

export function hinge(parent,id,x,z,side){
  const leaf=new T.Group()
  leaf.name='Дверь · '+parent.name+(id===2?(side<0?' · левая':' · правая'):'')
  leaf.userData={yardDoor:id,swing:side*Math.PI/2}
  leaf.position.set(x,0,z)
  parent.add(leaf)
  return leaf
}

export function setYardDoors(site,mask){
  for(const {name} of entrances){
    for(const obj of site.getObjectByName(name).children){
      if(obj.userData.yardDoor)obj.rotation.y=mask&obj.userData.yardDoor?obj.userData.swing:0
    }
  }
}

export function nearbyDoor(site,p){
  if(!site.getObjectByName('assumptions').visible)return
  for(const item of entrances){
    const building=site.getObjectByName(item.name)
    const {x,z}=building.position
    const [dx,dz]=building.userData.threshold
    if(Math.hypot(p.x-x-dx,p.z-z-dz)<2.05)return item
  }
}
