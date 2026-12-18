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
  site.traverse(obj=>{
    const {yardDoor,swing,slide,restX,pocket}=obj.userData
    if(!yardDoor)return
    const open=!!(mask&yardDoor)
    if(pocket)obj.visible=!open
    else if(slide)obj.position.x=restX+(open?slide:0)
    else obj.rotation.y=open?swing:0
  })
}

const here=new T.Vector3()
export function nearbyDoor(site,p){
  const optional=site.getObjectByName('assumptions')
  if(optional.visible){
    for(const item of entrances){
      const building=optional.getObjectByName(item.name)
      const {x,z}=building.position
      const [dx,dz]=building.userData.threshold
      if(Math.hypot(p.x-x-dx,p.z-z-dz)<2.05)return item
    }
  }
  let best,distance=1.85
  for(const group of [site,optional]){
    if(!group.visible)continue
    for(const building of group.children){
      if(!building.visible||!building.userData.entries)continue
      here.set(p.x,0,p.z)
      building.worldToLocal(here)
      for(const entry of building.userData.entries){
        const d=Math.hypot(here.x-entry.x,here.z-entry.z)
        if(d<distance){distance=d;best=entry}
      }
    }
  }
  return best
}

// The builders batch door meshes in wall coordinates. Move their origin onto
// the jamb before rotating, retaining the original closed position.
export function pivotDoor(group,id,x,z,swing,slide=0){
  for(const mesh of group.children){
    mesh.position.x-=x
    mesh.position.z-=z
  }
  group.position.x=x
  group.position.z=z
  Object.assign(group.userData,{yardDoor:id,swing,slide,restX:x})
}

export function threshold(building,id,x,z,title){
  building.userData.entries??=[]
  building.userData.entries.push({id,x,z,title})
}
