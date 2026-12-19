// Метры. Начало в углу с северной стороны у задней границы.
// Для проёмов задаются начало и ширина. X к улице, Z к южной границе.
export const postWidth=.065
export const settings = {
  houseX: 10.78, houseZ: 11.04, apron: 1, terraceApron: 2.5, fill: 0.5,
  // 30.5 − 22.375 − 1/2 − 1.25/2 = 7 м до внешнего края бордюра.
  pedestrian: [12,1], vehicle: [13.065,4], neighbour: [22.375,1],
  greenhouses: { width: 2.98, length: 4.025, height: 2.61, wall: 1.75, setback: .77, startZ: 19.20, gap: 2.5,
    beds: { height: .20, side: .55, middle: .62, endGap: .62 } },
  // Elbow fitted from five views. Cover offset estimated from the owner's description.
  irrigation: {tap:{x:18.9,z:25.6,height:.35},lid:{x:18.45,z:26.0,diameter:.8}},
  compost: {size: 1, height: 1, x: 2.57, z: 31.49},
  toilet: { setback: 1.97, sideSetback: 2.37, width: 1.05, depth: 1.2, height: 2.25 },
  // Отступ первого блока от южной границы, затем зазор между стенами.
  cabins: [
    {length: 6, width: 2.4, setback: 1, sideSetback: 3, alongFence: true, wallHeight: 2.15, rise: .24, endLamp: 1, doorX: 0, windows: [-1.76,1.76]},
    // От левого бордюра до стены 7 м. Зазор = 32.787−3−6−2.4−(12.5−.625+7).
    {length: 5, width: 2.4, setback: 1, gap: 2.512, alongFence: false, wallHeight: 2.15, rise: .24, endLamp: -1, doorX: 1.39, windows: [-1.73], ramp: {width: 1.60, run: 1.20}}
  ],
  bath: {streetGap: 1.05, northGap: 3.65},
  workshop: {pitch: 18, setback: 1.5, gap: 2.4},
  carport: {width: 7, depth: 7, overhang: .20, clearance: 2.80},
  utilities: [
    { name: "Дренаж Ø 1 м", side: 'south', diameter: 1, setback: 1, toCenter: false },
    { name: "Евролос", side: 'north', diameter: .8, setback: 1.5, toCenter: false, septic: true }
  ],
  fenceHeight: 1.55, pathWidth: 1.25
}
