import {test} from 'node:test'
import assert from 'node:assert/strict'
import {Box3} from 'three'
import {garden} from './garden.js'
import {layoutSpec,sizes} from './workshop.js'
import {bathLayouts} from './bath-layouts.js'

for(const size of Object.keys(sizes))for(const side of ['front','end']){
  const layout=size+'-'+side
  test('Дорожки до двух лестниц '+layout,()=>{
    const yard=garden(layout,'garden')
    const {width,room,split,along}=layoutSpec(layout)
    const path=yard.getObjectByName('К мастерской')
    const bounds=new Box3().setFromObject(path,true)
    assert.ok(Math.abs(bounds.min.z-18.04)<.001)
    assert.ok(Math.abs(bounds.max.z-(31.287-width-(along?1.5:0)-.355))<.001)
    const p=path.children[0].geometry.attributes.position
    for(const dx of along?[split/2,split+.64]:[room+1,room-split-.64]){
      const x=24.7-dx
      assert.ok(Array.from({length:p.count},(_,i)=>i).some(i=>Math.abs(p.getX(i)-x)<.55 && Math.abs(p.getZ(i)-bounds.max.z)<.001))
    }
    assert.equal(yard.getObjectByName('Схема сетей').visible,false)
  })
}
for(const [id,bath] of Object.entries(bathLayouts))test('Выход на дорожку '+id,()=>{
  const path=garden('4x8-front',id).getObjectByName('К бане')
  const bounds=new Box3().setFromObject(path,true)
  assert.ok(Math.abs(bounds.min.x-23.5)<.001)
  assert.ok(Math.abs(bounds.min.z-(3.65+(7-bath.length)/2+bath.entry+1.46))<.001)
})
