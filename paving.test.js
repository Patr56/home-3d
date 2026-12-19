import {test} from 'node:test'
import assert from 'node:assert/strict'
import {buildSite} from './site.js'
import {settings as s} from './settings.js'

test('На отмостке и дорожках чередуются пары плиток с общей сеткой швов',()=>{
  const site=buildSite()
  const ox=s.houseX-4-s.apron+.05,oz=s.houseZ-7-s.apron+.05
  const seen=new Set()
  for(const layer of ['Участок и отмостка','assumptions']){
    const {position:p,normal}=site.getObjectByName(layer).getObjectByName('Мощение').geometry.attributes
    const full=[0,0]
    for(let i=0;i<p.count;i+=6){
      const x=p.getX(i),z=p.getZ(i),w=p.getX(i+2)-x,h=p.getZ(i+2)-z
      const a=Math.floor((x+w/2-ox)/.2),b=Math.floor((z+h/2-oz)/.2)
      const parity=(a+b)&1
      const dx=parity?.0964:.1964,dz=parity?.1964:.0964
      assert.ok(w>0 && h>0 && w<=dx+.00001 && h<=dz+.00001)
      assert.ok(normal.getY(i)>.99)
      if(w>dx-.00001 && h>dz-.00001){
        const id=[x.toFixed(4),z.toFixed(4)].join()
        assert.ok(!seen.has(id))
        seen.add(id)
        full[parity]++
      }
    }
    assert.ok(full.every(count=>count>100))
  }
})
