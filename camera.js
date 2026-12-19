// Keep old camera links readable. The optional pitch is in degrees.
const modes = ['overview','walk','house','houseInside','parking','walkPlan','housePlan','terrace','table','plan','carport','workshop','interior','bath','bathInside','bathPlan','bbq','bbqPlan']
const key = 'home-3d-camera-v1'
// A bare URL always starts with this layout. A shared or refreshed URL carries its own state.
const initialView = '#view=overview,54.067241,29.736498,10.855303,25.9,0.85,15.4,1,6'
  + '&shop=4x8-front-off&pitch=5.7&bath=off&paths=off&plants=off&park=1,45,0,0,1,60'

export function encodeView(mode, camera, target, layers, pitch, shop, hideBath=false, choice='original', bbq='off',doorOpen=true,closedRooms=[]) {
  const values = [...camera.position.toArray(), ...target.toArray(), camera.zoom]
  return '#view=' + [mode,...values.map(v=>+v.toFixed(6)),layers].join(',') + '&shop=' + shop + '&pitch=' + pitch + (hideBath?'&bath=off':'') + (choice==='original'?'':'&layout='+choice) + (bbq==='off'?'':'&bbq='+bbq) + (doorOpen?'':'&door=closed') + (closedRooms.length?'&closed='+closedRooms.join(','):'')
}

export function readView() {
  let stored = ''
  try { stored = localStorage.getItem(key) || '' } catch {}
  const [hash,...extras] = (location.hash || initialView).split('&')
  const params=new URLSearchParams(extras.join('&'))
  const last=new URLSearchParams(stored.split('&').slice(1).join('&'))
  const pitch=Number(params.get('pitch') ?? last.get('pitch'))
  const shop=params.get('shop') ?? last.get('shop')
  if (!hash.startsWith('#view=')) return
  const [mode,...parts] = hash.slice(6).split(',')
  if (!modes.includes(mode) || parts.length!==8 || parts.some(p=>!p.trim())) return
  const [x,y,z,tx,ty,tz,zoom,layers] = parts.map(Number)
  if (!parts.every(p=>Number.isFinite(Number(p)) && Math.abs(Number(p))<1e5)) return
  if (!Number.isInteger(layers) || layers<0 || layers>47) return
  const distance = Math.hypot(x-tx,y-ty,z-tz)
  if (distance<.99999 || distance>2000) return
  if (['plan','bathPlan','bbqPlan','parking','walkPlan','housePlan'].includes(mode) ? zoom<.42 || zoom>16 || x!==tx || z!==tz || y<=ty : zoom!==1) return
  return {hideOrchard:params.get('orchard')==='off',bareTerrace:params.get('terrace')==='bare',yard:Number(params.get('yard'))&32767,hidePlants:params.get('plants')==='off',plain:params.get('textures')==='off',hidePaths:params.get('paths')==='off',nets:params.get('nets')==='on',hideTub:params.get('tub')==='off',table:params.get('table')==='side',parking:params.get("park"),mode, position:[x,y,z], target:[tx,ty,tz], zoom, layers, pitch, shop, hideBath:params.get('bath')==='off',choice:params.get('layout'),bbq:params.get('bbq'),doorOpen:params.get('door')!=='closed',closedRooms:(params.get('closed')||'').split(',').filter(Boolean).map(Number)}
}

export function saveView(hash) {
  try { localStorage.setItem(key,hash) } catch {}
  if (location.hash!==hash) {
    try { history.replaceState(history.state,'',hash) } catch {}
  }
  return location.href.split('#')[0]+hash
}
