import {test} from 'node:test'
import assert from 'node:assert/strict'
import {Box3} from 'three'
import {buildSite} from './site.js'
import {reach,setParking} from './parking.js'

const site=buildSite()
const bounds=name=>new Box3().setFromObject(site.getObjectByName(name),true)
test('Парковка сохраняет дорожку и оставляет по 19,75 см по бокам',()=>{
  const {margin,centers,path,ramp}=setParking(site,2,.45)
  assert.equal(path,13.125)
  assert.ok(Math.abs(ramp-17.675)<.001)
  assert.ok(Math.abs(margin-.1975)<.001)
  assert.ok(Math.abs(centers[1]-centers[0]-2.3025)<.001)
  site.updateMatrixWorld()
  assert.ok(Math.abs(bounds('Toyota RAV4 2022').max.x-28.3)<.001)
})
test('У калитки и ворот три столба, чистые проёмы 1 и 4 м',()=>{
  const posts=site.getObjectByName('Столбы въезда').children
  assert.equal(posts.length,3)
  const [a,b,c]=posts.map(post=>new Box3().setFromObject(post))
  assert.ok(Math.abs(b.min.z-a.max.z-1)<1e-6)
  assert.ok(Math.abs(c.min.z-b.max.z-4)<1e-6)
})
test('Обе створки открываются целиком на улицу и освобождают проезд',()=>{
  setParking(site,2,.45,0,false,true)
  site.updateMatrixWorld()
  for(const s of [-1,1]){
    const leaf=bounds('Створка '+s)
    assert.ok(leaf.min.x>30.5 && leaf.max.x>32.49)
  }
  assert.ok(bounds('Створка -1').min.z-bounds('Створка 1').max.z>=4)
})
test('Проекция двери растёт с углом, машины и створки можно убрать и закрыть',()=>{
  assert.ok(reach(20)<.45 && reach(60)>.85)
  setParking(site,1,.45,3,true,true)
  assert.equal(site.getObjectByName('Кроссовер 2').visible,false)
  assert.ok(site.getObjectByName('Багажник').rotation.z>1)
  setParking(site)
  assert.equal(site.getObjectByName('Toyota RAV4 2022').visible,false)
  assert.equal(site.getObjectByName('Створка 1').rotation.y,0)
})

test('Решётки, оптика и номера выступают над кузовом в пределах длины машины',()=>{
  setParking(site,2)
  site.updateMatrixWorld()
  for(const car of site.getObjectByName('Парковка').children){
    const faces=name=>car.getObjectsByProperty('name',name).map(o=>new Box3().setFromObject(o,true))
    if(car.name==='Toyota RAV4 2022'){
      assert.equal(faces('Номер').length,2)
      const box=bounds(car.name)
      assert.ok(Math.abs(box.max.x-box.min.x-4.6)<.0001)
      continue
    }
    const front=faces('Капот')[0].min.x, rear=faces('Задняя часть кузова')[0].max.x
    for(const [name,n] of [['Решётка',1],['Фара',2],['Фонарь',2],['Номер',1]]){
      const parts=faces(name)
      assert.equal(parts.length,n)
      for(const b of parts)assert.ok(['Решётка','Фара'].includes(name)?b.min.x<front-.01:b.max.x>rear+.01)
    }
    const box=new Box3().setFromObject(car,true)
    assert.ok(Math.abs(box.max.x-box.min.x-4.6)<.0001)
  }
})

test('Стёкла прозрачны и движутся с дверьми и багажником обеих машин',()=>{
  setParking(site,2,.45,3,true)
  for(const car of site.getObjectByName('Парковка').children){
    const panes=[]
    car.traverse(o=>{if(o.material?.name==='Стекло')panes.push(o)})
    assert.equal(panes.length,car.name==='Toyota RAV4 2022'?4:8)
    for(const pane of panes){
      const m=pane.material
      assert.ok(m.transparent && m.opacity>0 && m.opacity<.5 && !m.depthWrite && !pane.castShadow)
    }
    for(const name of ['Дверь 1','Дверь -1','Багажник'])
      assert.ok(panes.some(o=>o.parent===car.getObjectByName(name)))
  }
})

test('Трубостойки находятся внутри ограждения, за пределами проходов',()=>{
  const north=bounds('Трубостойка у калитки соседей')
  const south=bounds('Трубостойка у хозблока')
  assert.ok(north.min.z>0 && north.max.z<1 && north.min.x>23.375)
  assert.ok(south.min.z>32 && south.max.z<32.79 && south.max.x<27.1)
  assert.ok(north.max.y>4 && south.max.y<2)
  const cabinet=bounds('Шкаф у калитки соседей')
  assert.ok(cabinet.min.y>.72 && cabinet.min.y<.86)
  assert.ok(cabinet.max.y<1.2 && cabinet.max.y>1.1)
})

test('Один автомобиль — белая Toyota RAV4 с базой 2,69 м',()=>{
  const {margin}=setParking(site,1)
  assert.ok(Math.abs(margin-1.3475)<1e-6)
  const car=site.getObjectByName('Toyota RAV4 2022')
  const box=bounds(car.name)
  assert.ok(Math.abs(box.max.y-box.min.y-1.685)<.0001)
  const arches=car.children.filter(o=>o.name==='Шина')
  assert.equal(arches.length,4)
  const boxes=arches.map(o=>new Box3().setFromObject(o,true))
  assert.ok(Math.abs(boxes[1].min.x-boxes[0].min.x-2.69)<.0001)
  const shell=new Box3()
  for(const part of car.children)if(part.isMesh)shell.expandByObject(part,true)
  assert.ok(Math.abs(shell.max.z-shell.min.z-1.855)<.0003)
})

test('Зазоры учитывают разные передние двери Toyota и синей машины',()=>{
  const left=setParking(site,2,.45,1,false,false,60)
  const right=setParking(site,2,.45,2,false,false,60)
  const both=setParking(site,2,.45,3,false,false,60)
  assert.ok(left.between>.85 && left.between<1.1)
  assert.equal(right.between,reach(60))
  assert.ok(Math.abs(left.between-right.outside)<.01)
  assert.equal(both.between,left.between+right.between)
})
