import {test} from 'node:test'
import assert from 'node:assert/strict'
import {Box3} from 'three'
import {buildSite} from './site.js'
import {sizes} from './workshop.js'

function distance(a,b){
  const gap=k=>Math.max(0,a.min[k]-b.max[k],b.min[k]-a.max[k])
  return Math.hypot(gap('x'),gap('z'))
}

for(const size in sizes)for(const side of ['front','end']){
  const layout=size+'-'+side
  test(layout+' · проверка эскиза барбекю на плане',()=>{
    const site=buildSite(undefined,layout)
    site.updateMatrixWorld(true)
    const bounds=name=>new Box3().setFromObject(site.getObjectByName(name),true)
    const pad=bounds('Площадка для готовки')
    for(const device of ['Мангал','Тандыр']){
      const box=bounds(device)
      for(const k of ['x','z']){
        assert(box.min[k]-pad.min[k]>=2)
        assert(pad.max[k]-box.max[k]>=2)
      }
      for(const name of ['Жилой дом','Теплица 1','Теплица 2','Мастерская','Навес','Хозблок 5 м','Хозблок 6 м','Баня','Уличный туалет']){
        assert.equal(distance(box,bounds(name))<5,layout==='4x8-end' && name==='Мастерская',device+' / '+name)
      }
    }
    assert(!site.getObjectByName('Беседка'))
  })
}
