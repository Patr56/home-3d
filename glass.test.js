import {test} from 'node:test'
import assert from 'node:assert/strict'
import {Raycaster,Vector3} from 'three'
import {bath} from './bath.js'
import {bathLayouts} from './bath-layouts.js'
import {workshop,sizes} from './workshop.js'
import {settings} from './settings.js'
import {cabin} from './cabin.js'
import {buildHouse} from './house.js'

function check(root,origin,direction,length){
  const ray=new Raycaster(origin,direction,0,length)
  const hits=ray.intersectObject(root).filter(hit=>{
    for(let o=hit.object;o;o=o.parent)if(!o.visible)return false
    return true
  })
  assert.ok(hits.length)
  for(const {object:o} of hits){
    const m=o.material
    assert.ok(m.transparent && !m.depthWrite && m.opacity<.5 && !o.castShadow,root.name+' '+o.parent.name+' '+m.color.getHexString()+' '+origin.toArray())
  }
}
function panes(root){
  root.updateMatrixWorld()
  const glass=root.getObjectsByProperty('name','Стекло')
  assert.ok(glass.length>0)
  for(const mesh of glass){
    const c=mesh.getWorldPosition(new Vector3())
    if(root.name.startsWith("Хозблок"))c.y+=.13 // выше горизонтальной перемычки
    for(const s of [-1,1]){
      const normal=new Vector3(0,0,s).transformDirection(mesh.matrixWorld)
      check(root,c.clone().addScaledVector(normal,-.23),normal,.46)
    }
  }
}

test('Сквозное остекление дома с обеих сторон',()=>{
  const house=buildHouse()
  house.updateMatrixWorld()
  for(const [x,z,dx,dz] of [[-4,1.58,1,0],[4,-2.18,1,0],[5.7,-4.45,1,0],[0,7,0,1],[.73,-7,0,1],[4,5.15,1,0]]){
    for(const s of [-1,1]){
      const dir=new Vector3(dx*s,0,dz*s)
      check(house,new Vector3(x,1.85,z).addScaledVector(dir,-.42),dir,.84)
    }
  }
})
test('Оконные проёмы хозблоков',()=>settings.cabins.forEach(c=>panes(cabin(c))))
test('Оконные проёмы во всех вариантах бани',()=>Object.keys(bathLayouts).forEach(id=>panes(bath(id))))
test('Оконные проёмы во всех вариантах мастерской',()=>{
  for(const size of Object.keys(sizes))for(const side of ['front','end'])panes(workshop(settings.workshop,size+'-'+side))
})
