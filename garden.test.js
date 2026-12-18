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
    assert.ok(bounds.min.z>18.04 && bounds.min.z<18.22)
    const step=31.287-width-(along?1.5:0)-.355
    assert.ok(bounds.max.z<=step)
    const p=path.children[0].geometry.attributes.position
    for(const dx of along?[split/2,split+.64]:[room+1,room-split-.64]){
      const x=24.7-dx
      assert.ok(Array.from({length:p.count},(_,i)=>i).some(i=>Math.abs(p.getX(i)-x)<.55 && Math.abs(p.getZ(i)-step)<.18))
    }
    assert.equal(yard.getObjectByName('Схема сетей').visible,false)
  })
}
for(const [id,bath] of Object.entries(bathLayouts))test('Выход на дорожку '+id,()=>{
  const path=garden('4x8-front',id).getObjectByName('К бане')
  const bounds=new Box3().setFromObject(path,true)
  assert.ok(bounds.min.x>=23.5 && bounds.min.x<23.6 && bounds.max.x<=24.45 && bounds.max.x>24.32)
  assert.ok(Math.abs((bounds.min.z+bounds.max.z)/2-(3.65+(7-bath.length)/2+bath.entry+1.96))<.08)
})

test('К барбекю, мастерской и бане ведёт плитняк без сплошной подложки',()=>{
  const yard=garden('4x8-front','garden')
  for(const name of ['К барбекю','К мастерской','К бане']){
    const path=yard.getObjectByName(name)
    assert.equal(path.children.length,1)
    assert.equal(path.children[0].name,'Плитняк')
    assert.ok(path.children[0].material.vertexColors)
  }
  const bounds=new Box3().setFromObject(yard.getObjectByName('К барбекю'),true)
  assert.ok(bounds.min.z>19.04 && bounds.min.z<19.22)
  assert.ok(bounds.max.z<21.45 && bounds.max.z>21.27)
})
