import {depots} from './depots.js'
// A hand-plotted convoy trail per theatre, mirrored for the opposing start.
// The third control point is a contested cache. Later points cut through the main ridge.
const layouts = [
  [
    'Basin bypass',
    [
      [42, 122],
      [51, 111],
      [67, 96],
      [77, 92],
    ],
    'Bypass the high ground west of center.',
  ],
  [
    'Glacier run',
    [
      [49, 118],
      [65, 101],
      [70, 84],
      [87, 81],
    ],
    'Follow the blue ice across the western shelf.',
  ],
  [
    'Caldera breach',
    [
      [58, 128],
      [80, 123],
      [103, 117],
      [105, 99],
    ],
    'Enter the caldera through the southern gap.',
  ],
  [
    'Canopy switchback',
    [
      [39, 119],
      [55, 102],
      [48, 84],
      [66, 73],
      [77, 85],
    ],
    'Turn north through the trees before cutting east.',
  ],
  [
    'Salt causeway',
    [
      [56, 126],
      [80, 106],
      [106, 101],
      [101, 94],
    ],
    'Cross the exposed pan to reach the far cache.',
  ],
  [
    'Needle pass',
    [
      [36, 123],
      [56, 120],
      [62, 99],
      [58, 87],
      [77, 84],
    ],
    'Slip between the spires west of the basin.',
  ],
  [
    'Summit road',
    [
      [59, 137],
      [84, 128],
      [101, 112],
      [89, 102],
    ],
    'Climb the southern ramp to the central shelf.',
  ],
  [
    'Ash bridge',
    [
      [39, 118],
      [57, 102],
      [66, 76],
      [80, 72],
    ],
    'Rush the left bank before the fault crossing.',
  ],
  [
    'Hollow loop',
    [
      [51, 131],
      [80, 122],
      [111, 111],
      [106, 95],
    ],
    'Follow the lower rim around the bowl.',
  ],
  [
    'Sunken avenue',
    [
      [46, 133],
      [70, 128],
      [74, 111],
      [88, 105],
    ],
    'Take the broken avenue between dune fields.',
  ],
  [
    'Brine arc',
    [
      [28, 113],
      [39, 88],
      [60, 72],
      [82, 68],
      [94, 80],
    ],
    'Sweep north along the outer salt rim.',
  ],
  [
    'Sandstone cut',
    [
      [47, 121],
      [54, 101],
      [73, 81],
      [80, 83],
    ],
    'Breach the central wall from the west.',
  ],
  [
    'Ice floe trail',
    [
      [57, 136],
      [76, 115],
      [111, 103],
      [107, 89],
    ],
    'Ride the lower ice channel behind the ridge.',
  ],
  [
    'Foundry approach',
    [
      [42, 105],
      [59, 84],
      [82, 66],
      [91, 73],
    ],
    'Use the slag ridge to screen the north crossing.',
  ],
  [
    'Sunken rail',
    [
      [60, 131],
      [90, 119],
      [111, 92],
      [104, 83],
    ],
    'Climb from the ravine to the eastern cache.',
  ],
  [
    'Caravan track',
    [
      [34, 106],
      [53, 76],
      [76, 66],
      [76, 80],
    ],
    'Cross the dune crests on a winding approach.',
  ],
]
export function theatre(id) {
  const [name, coords, tip] = layouts[id]
  const trail = coords.map(([x, z]) => ({ x, z }))
  const mirror = (p) => ({ x: 180 - p.x, z: 180 - p.z })
  const points = [...trail, { x: 90, z: 90 }, ...trail.map(mirror).reverse()]
  const caches = [trail[2], mirror(trail[2])]
  // A short service road branches off the main route at each home approach.
  const exits=[1,1,1,0,0,0,1,0,0,0,0,0,1,0,0,0]
  const junction=trail[exits[id]]
  const spurs=depots(id).map((p,i)=>[i?mirror(junction):junction,p])
  const segments=points.slice(1).map((p,i)=>[points[i],p])
  const distance = new Float32Array(181 * 181).fill(100)
  for (const [a,b] of [...segments,...spurs]) {
    const dx = b.x - a.x,
      dz = b.z - a.z
    for (let z = Math.min(a.z, b.z) - 8; z <= Math.max(a.z, b.z) + 8; z++)
      for (let x = Math.min(a.x, b.x) - 8; x <= Math.max(a.x, b.x) + 8; x++) {
        const t = Math.max(
          0,
          Math.min(1, ((x - a.x) * dx + (z - a.z) * dz) / (dx * dx + dz * dz)),
        )
        const n = x + z * 181
        distance[n] = Math.min(
          distance[n],
          Math.hypot(x - a.x - dx * t, z - a.z - dz * t),
        )
      }
  }
  function offset(x, z) {
    if (x < 0 || z < 0 || x >= 180 || z >= 180) return 100
    const a = x | 0,
      b = z | 0,
      i = a + b * 181,
      u = x - a,
      v = z - b
    return (
      (1 - v) * ((1 - u) * distance[i] + u * distance[i + 1]) +
      v * ((1 - u) * distance[i + 181] + u * distance[i + 182])
    )
  }
  return { name, points, caches, tip, offset, spurs }
}
export function paintTrail(ctx, m) {
  ctx.save()
  ctx.beginPath()
  for (const p of m.route.points) ctx.lineTo(p.x, p.z)
  for(const [a,b] of m.route.spurs){
    ctx.moveTo(a.x,a.z)
    ctx.lineTo(b.x,b.z)
  }
  ctx.lineJoin = 'round' 
  ctx.lineCap = 'round'
  ctx.strokeStyle = '#131922a3'
  ctx.lineWidth = 3.2
  ctx.stroke()
  ctx.strokeStyle = '#ffe7a3'
  ctx.lineWidth = 1.25
  ctx.setLineDash([3, 2])
  ctx.stroke()
  ctx.restore()
}
export function paintCaches(ctx, list) {
  ctx.save()
  for (const p of list)
    if (!p.taken) {
      ctx.fillStyle = '#041c18'
      ctx.strokeStyle = '#7cf7ab'
      ctx.lineWidth = 1.6
      ctx.fillRect(p.x - 3.2, p.z - 3.2, 6.4, 6.4)
      ctx.strokeRect(p.x - 3.2, p.z - 3.2, 6.4, 6.4)
      ctx.fillStyle = '#7cf7ab'
      ctx.fillRect(p.x - 2, p.z - 0.6, 4, 1.2)
      ctx.fillRect(p.x - 0.6, p.z - 2, 1.2, 4)
    }
  ctx.restore()
}
