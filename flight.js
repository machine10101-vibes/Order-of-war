// The lower-left start uses the authored path. Its opponent has the rotated path.
// Both are public, bidirectional corridors, measured against their center lines.
const charts = [
  ['Quartz lift', 34, 111, 51, 72, 89, 47],
  ['Ice ribbon', 27, 105, 56, 49, 108, 32],
  ['Furnace jet', 39, 116, 33, 81, 82, 51],
  ['Fern arc', 67, 150, 103, 132, 137, 92],
  ['Silver tide', 22, 118, 51, 86, 83, 33],
  ['Spire wind', 18, 126, 31, 84, 103, 38],
  ['Polar halo', 66, 132, 109, 154, 147, 97],
  ['Coal plume', 21, 111, 47, 49, 88, 21],
  ['Kestrel bend', 26, 94, 30, 42, 92, 29],
  ['Sirocco', 51, 97, 91, 39, 120, 18],
  ['Halite curl', 49, 119, 33, 67, 84, 22],
  ['Copper gust', 18, 91, 46, 41, 101, 26],
  ['Blue current', 31, 90, 54, 57, 115, 48],
  ['Hammer wake', 70, 162, 108, 142, 158, 82],
  ['Thistle drift', 34, 83, 62, 40, 112, 35],
  ['Sunward', 17, 112, 43, 69, 106, 29],
]
export const systems = [
  ['Last stand', '20% less damage when hit at half health or below'],
  ['Launch field', 'Allied units within 12 m move 18% faster. Does not stack'],
  ['Far lens', 'Adds 14 m of vision, including orbital targeting'],
  ['Regrowth', 'Restores 6 HP/s after 6 seconds without damage'],
]
export const vision = (u) => u.d.vision + (u.refit && u.d.f===2 ? 6 : 0) + (u.spectrum ? 16 : 0) + (u.linked && u.d.f === 2 ? 14 : 0)
export function segmentDistance(p, a, b) {
  const x = b.x - a.x,
    z = b.z - a.z
  const t = Math.max(
    0,
    Math.min(1, ((p.x - a.x) * x + (p.z - a.z) * z) / (x * x + z * z || 1)),
  )
  return Math.hypot(p.x - a.x - x * t, p.z - a.z - z * t)
}
export function airspace(id) {
  const [name, x, z, a, b, c, d] = charts[id]
  const points = [
    { x: 39, z: 141 },
    { x, z },
    { x: a, z: b },
    { x: c, z: d },
    { x: 141, z: 39 },
  ]
  const lanes = [
    points,
    points.map((p) => ({ x: 180 - p.x, z: 180 - p.z })).reverse(),
  ]
  if (lanes[0][2].x > lanes[1][2].x) lanes.reverse()
  return {
    name,
    lanes,
    contains: (p) =>
      lanes.some((path) =>
        path.some((b, i) => i > 0 && segmentDistance(p, path[i - 1], b) <= 6),
      ),
  }
}
export function drawLanes(ctx, sky) {
  ctx.save()
  ctx.lineCap = 'round'
  ctx.lineJoin = 'round'
  for (const path of sky.lanes) {
    ctx.beginPath()
    for (const p of path) ctx.lineTo(p.x, p.z)
    ctx.strokeStyle = '#6aeaff3a'
    ctx.lineWidth = 12
    ctx.stroke()
    ctx.strokeStyle = '#081223'
    ctx.lineWidth = 2.4
    ctx.stroke()
    ctx.setLineDash([5, 3])
    ctx.lineWidth = 1.35
    ctx.strokeStyle = '#96eeff'
    ctx.stroke()
    ctx.setLineDash([])
  }
  ctx.restore()
}
