import {test} from 'node:test'
import assert from 'node:assert/strict'
import {flagstones,walks} from './flagstone.js'
import {Box3,Vector3} from 'three'

test('Камни подходят к торцам теплиц, туалету, ступени и пандусу',()=>{
  const stones=walks()
  for(const [x,z] of [[4.795,20.69],[4.795,26.17],[3.20,29.881],[26.72,26.787],[24.81,18.05],[7.67,19.04],[20.28,18.01]])
    assert.ok(stones.some(p=>Math.hypot(p.x-x,p.z-z)<.46))
  const seen=new Set([0,stones.findIndex(p=>p.x>20)])
  for(const i of seen)stones.forEach((p,j)=>{
    if(Math.hypot(p.x-stones[i].x,p.z-stones[i].z)<.70)seen.add(j)
  })
  assert.equal(seen.size,stones.length)
})
test('Камни остаются вне строений, стоек и пандуса',()=>{
  const {position,normal}=flagstones().geometry.attributes
  const exclude=[[24.81,17.675,26.41,18.875],[23.69,18.49,23.95,18.76],[24.37,18.8,29.63,21.42],
    [26.72,23.65,29.64,29.92],[.73,19.20,4.84,27.66],[1.92,29.28,3.28,30.48],[2.07,30.99,3.07,31.99],[8.43,21.45,13.63,28.45]]
    .map(([x,z,r,b])=>new Box3(new Vector3(x,-1,z),new Vector3(r,1,b)))
  for(let i=0;i<position.count;i++){
    const p=new Vector3().fromBufferAttribute(position,i)
    assert.ok(p.y<.043)
    assert.ok(!exclude.some(rect=>rect.containsPoint(p)))
    if(i%15===0)assert.ok(normal.getY(i)>.99)
  }
})
