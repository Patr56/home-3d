import {test} from 'node:test'
import assert from 'node:assert/strict'
import {buildSite} from './site.js'

test('Длинная сторона плитки на отмостке вдоль дома, на дорожках поперёк',()=>{
  const site=buildSite()
  for(const [layer,dx,dz] of [['Участок и отмостка',.124,.244],['assumptions',.244,.124]]){
    const {position,normal}=site.getObjectByName(layer).getObjectByName('Мощение').geometry.attributes
    let full=0
    for(let i=0;i<position.count;i+=6){
      const x=Math.abs(position.getX(i+2)-position.getX(i))
      const z=Math.abs(position.getZ(i+2)-position.getZ(i))
      assert.ok(x<dx+.00001 && z<dz+.00001)
      assert.ok(normal.getY(i)>.99)
      if(x>dx-.00001 && z>dz-.00001)full++
    }
    assert.ok(full>100)
  }
})
