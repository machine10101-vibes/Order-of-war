import {strata,relief,weatheredPeak,incision} from './geology.js'
import {posts,paintPosts} from "./recon.js"
import {gateways,paintGates} from "./gates.js"
import {crown,paintCrown} from './crown.js'
import {depots,paintPads} from './depots.js'
import {signals,paintSignals} from './signals.js'
import {coverSites,paintCover} from './tactics.js'
import { airspace, drawLanes } from './flight.js'
import { theatre, paintTrail, paintCaches } from './routes.js'
// Coordinates are in battlefield metres. Paired landmarks rotate 180° around the center.
const sq = (n) => n * n
const pair = ([x, z]) => [
  { x, z },
  { x: 180 - x, z: 180 - z },
]
const belt = (x, z, r, w, h) => h * Math.exp(-sq((Math.hypot(x, z) - r) / w))
const { sin, cos, abs } = Math
// Terrain design, mirrored expansion sites, flanking relays and preferred AI crossing.
const plans = [
  [
    'Khepri Basin',
    'Desert',
    'Use the saddle between the two high ridges.',
    [
      [47, 111],
      [83, 147],
      [72, 79],
    ],
    [60, 69],
    [
      [64, 100, 17, 9.7, 6],
      [107, 132, 17, 9.7, 3],
    ],
  ],
  [
    'Frostline Divide',
    'Tundra',
    'Race along a frozen valley between twin shelves.',
    [
      [33, 92],
      [73, 156],
      [76, 68],
    ],
    [56, 49],
    [
      [63, 64, 53, 9, 7, -0.77],
      [89, 21, 20, 13, 3],
    ],
  ],
  [
    'Cinder Crown',
    'Volcanic',
    'Breach the gaps in a broken caldera.',
    [
      [38, 106],
      [70, 132],
      [102, 66],
      [25, 34],
    ],
    [33, 81],
    [],
    (x, z) => belt(x, z, 44, 10, 7) * sq(sin(Math.atan2(z, x) * 2 + 1.4)),
  ],
  [
    'Verdant Steps',
    'Forest',
    'Stagger your advances across three terraces.',
    [
      [61, 123],
      [40, 68],
      [83, 119],
    ],
    [103, 132],
    [
      [43, 96, 28, 9, 6, 0.3],
      [62, 49, 21, 10, 4, 0.3],
      [95, 142, 34, 10, 6, 0.3],
    ],
  ],
  [
    'Mirror Flats',
    'Salt',
    'Open salt pans favor long-range rail batteries.',
    [
      [37, 124],
      [92, 148],
      [31, 45],
    ],
    [51, 86],
    [
      [19, 76, 9, 44, 4],
      [81, 20, 42, 8, 3],
    ],
    (x, z) => -belt(x, z, 33, 15, 1.6),
  ],
  [
    'Red Needles',
    'Badlands',
    'Weave between tall isolated spires.',
    [
      [51, 106],
      [101, 159],
      [55, 45],
      [75, 93],
    ],
    [31, 84],
    [
      [38, 68, 9, 10, 7],
      [69, 123, 10, 9, 7],
      [111, 148, 9, 10, 6],
      [25, 109, 11, 10, 6],
      [72, 58, 8, 9, 5],
    ],
  ],
  [
    'Polaris Shelf',
    'Tundra',
    'Hold the high center or take an outer flank.',
    [
      [44, 81],
      [103, 150],
      [90, 63],
    ],
    [66, 132],
    [
      [90, 90, 27, 27, 3.8],
      [23, 39, 28, 19, 6],
      [102, 24, 30, 9, 4],
    ],
  ],
  [
    'Ember Fault',
    'Volcanic',
    'Cross a winding fault to reach the rich seams.',
    [
      [34, 102],
      [57, 67],
      [92, 132],
      [120, 158],
    ],
    [47, 49],
    [[35, 41, 20, 23, 5]],
    (x, z) => -4.5 * Math.exp(-sq((x - 14 * sin(z / 19)) / 11)),
  ],
  [
    'Bracken Hollow',
    'Forest',
    'Emplace artillery on the rim of a deep bowl.',
    [
      [63, 118],
      [87, 139],
      [52, 82],
    ],
    [30, 42],
    [
      [18, 89, 14, 40, 5],
      [88, 16, 40, 14, 5],
    ],
    (x, z) => -6 * Math.exp(-(x * x + z * z) / 950),
  ],
  [
    'Helios Cross',
    'Desert',
    'Four dune fields meet at a narrow central crossing.',
    [
      [42, 91],
      [90, 154],
      [90, 71],
      [25, 24],
    ],
    [91, 39],
    [
      [58, 59, 20, 19, 7],
      [59, 119, 14, 15, 5],
      [19, 48, 11, 19, 3],
    ],
  ],
  [
    'White Spiral',
    'Salt',
    'Follow the curved rim to outflank a siege line.',
    [
      [76, 145],
      [40, 78],
      [87, 110],
    ],
    [33, 67],
    [],
    (x, z) =>
      belt(x, z, 42, 14, 7) *
      sq(sin(Math.atan2(z, x) + Math.hypot(x, z) * 0.055)),
  ],
  [
    'Ochre Narrows',
    'Badlands',
    'A single pass cuts a long sandstone wall.',
    [
      [46, 132],
      [53, 88],
      [102, 128],
    ],
    [46, 41],
    [
      [53, 53, 36, 10, 8, 0.785],
      [34, 93, 21, 8, 4, 0.785],
      [89, 36, 21, 8, 4, 0.785],
    ],
  ],
  [
    'Icebreaker Sound',
    'Tundra',
    'Two low channels cut through an ice field.',
    [
      [47, 104],
      [77, 127],
      [104, 163],
      [30, 59],
    ],
    [31, 90],
    [
      [86, 89, 12, 12, 3],
      [30, 33, 22, 17, 6],
    ],
    (x, z) => -3.2 * Math.exp(-sq((abs(z) - 33 - 8 * cos(x * 0.075)) / 10)),
  ],
  [
    'Scorched Anvil',
    'Volcanic',
    'Use the slag mounds for cover on the approach.',
    [
      [21, 81],
      [82, 159],
      [45, 36],
      [67, 104],
    ],
    [108, 142],
    [
      [52, 120, 24, 10, 5, 0.7],
      [62, 57, 10, 31, 6, 0.38],
      [81, 24, 17, 9, 5],
      [18, 87, 11, 19, 5],
    ],
  ],
  [
    'Mossback Vale',
    'Forest',
    'Compete for deposits along a sunken diagonal.',
    [
      [51, 118],
      [75, 102],
      [25, 37],
      [106, 127],
    ],
    [34, 83],
    [
      [31, 45, 28, 18, 6],
      [87, 24, 24, 11, 5],
    ],
    (x, z) => -4 * Math.exp(-sq((x + z + 14 * sin(x / 19)) / 16)),
  ],
  [
    'Dust Meridian',
    'Desert',
    'Three parallel dunes divide the southern approach.',
    [
      [62, 136],
      [101, 149],
      [32, 84],
      [59, 38],
    ],
    [43, 69],
    [
      [51, 92, 10, 38, 6, 0.15],
      [85, 51, 11, 26, 6, 0.15],
      [20, 41, 13, 25, 4, 0.15],
    ],
  ],
]
const heatPlans = [
  [62, 136, 'Copper Well', 22],
  [36, 73, 'Black Ice', 28],
  [54, 117, 'Basalt Chimney', 24],
  [27, 94, 'Fern Gully', 26],
  [70, 140, 'Glass Springs', 22],
  [89, 137, 'Ochre Rift', 26],
  [49, 117, 'Blue Thaw', 22],
  [69, 143, 'Furnace Trench', 24],
  [29, 71, 'Cypress Pool', 30],
  [44, 121, 'Sun Well', 22],
  [67, 127, 'Opal Crust', 24],
  [34, 95, 'Clay Fumarole', 26],
  [73, 148, 'Steam Shelf', 22],
  [49, 74, 'Crucible', 30],
  [40, 64, 'Lichen Pools', 30],
  [77, 128, 'Dune Basin', 24],
]

const stationPlans = [
  [58, 84, 'Repair', 'Sable Forge'],
  [76, 114, 'Bastion', 'Rime Gate'],
  [57, 93, 'Arsenal', 'Cinder Works'],
  [72, 103, 'Repair', 'Root Cradle'],
  [66, 62, 'Arsenal', 'Prism Yard'],
  [74, 115, 'Bastion', 'Spire Keep'],
  [64, 99, 'Repair', 'Northstar'],
  [76, 112, 'Arsenal', 'Kiln Nine'],
  [82, 111, 'Bastion', 'Thorn Wall'],
  [59, 103, 'Repair', 'Dawn Well'],
  [57, 107, 'Bastion', 'Chalk Ring'],
  [70, 109, 'Arsenal', 'Rift Cannon'],
  [58, 88, 'Bastion', 'Floe Guard'],
  [71, 86, 'Repair', 'Slag Foundry'],
  [66, 110, 'Arsenal', 'Vine Battery'],
  [64, 108, 'Repair', 'Amber Spring'],
]

export const benefits = {
  Repair: 'Restores 10 HP/s',
  Arsenal: '20% faster firing',
  Bastion: '20% less incoming damage',
}
export const maps = plans.map(
  ([name, biome, hint, ore, flank, hills, contour], id) => {
    const route = theatre(id)
    const [vx, vz, nameplate, output] = heatPlans[id]
    const vents = pair([vx, vz]).map((p) => ({ ...p, name: nameplate, output }))
    const [sx, sz, type, landmark] = stationPlans[id]
    const stations = pair([sx, sz]).map((p) => ({ ...p, type, landmark }))
    const profile = hills.map((h,i) => weatheredPeak(id,i,h))
    const veins = [[24, 134], [51, 157], ...ore]
      .flatMap(pair)
      .concat(pair([81, 87]))
    const relays = [{ x: 90, z: 90 }, ...pair(flank)]
    const cover=coverSites(id,relays[1],[...relays,...stations,...vents,...veins,...route.caches])
    const towers=signals(id),pads=depots(id),gates=gateways(id),lookouts=posts(id)
    const hub=crown(id)
    // Room entry and reconnect need the map list before any terrain. Build
    // only the requested grid and share its sampler with every consumer.
    let sampleGrid
    function height(x,z){
      sampleGrid ??= bake()
      return sampleGrid(x,z)
    }
    function bake(){
      const grid = new Float32Array(209 * 209)
      for (let z = -14; z <= 194; z++)
        for (let x = -14; x <= 194; x++) {
          let y = contour?.(x - 90, z - 90) || 0
          const cut = contour ? incision(id,x-90,z-90,y) : 0
          for (const fn of profile) y += fn(x, z) + fn(180 - x, 180 - z)
          const apron = Math.min(
            1,
            Math.max(
              0,
              (Math.min(
                Math.hypot(x - 32, z - 148),
                Math.hypot(x - 148, z - 32),
              ) -
                22) /
                19,
            ),
          )
          const shoulder = Math.min(1, Math.max(0, (route.offset(x,z)-3.5)/5))
          const padDistance = Math.min(Math.hypot(x-32,z-148),Math.hypot(x-148,z-32))
          const grade = Math.min(1, Math.max(0,(padDistance-12)/10))
          const detail = .17*sin((x-90)*1.47)*sin((z-90)*1.31)+.11*cos((x+z-180)*1.69)
          grid[(z + 14) * 209 + x + 14] = grade*grade*(3-2*grade)*(
            (cut+detail)*apron*shoulder*shoulder*(3-2*shoulder) +
            relief(id,x-90,z-90,y)*apron*shoulder*shoulder*(3-2*shoulder) +
            y * apron * (0.68 + 0.32 * Math.min(1, route.offset(x, z) / 7)) +
            0.43 * cos(x * 0.14 + id) * sin(z * 0.19) +
            0.32 * sin((x + z) * 0.11))
        }
      // Smooth the approaches and cut level pads into the local terrain.
      for (const p of stations) {
        const h = grid[(p.z + 14) * 209 + p.x + 14]
        for (let dz = -16; dz <= 16; dz++)
          for (let dx = -16; dx <= 16; dx++) {
            const i = (p.z + dz + 14) * 209 + p.x + dx + 14
            const t = Math.max(0, Math.min(1, (Math.hypot(dx, dz) - 5) / 11))
            grid[i] = h + (grid[i] - h) * t * t * (3 - 2 * t)
          }
      }
      // Cut twin craters with a solid floor for geothermal extraction.
      for (const p of vents) {
        const floor = grid[(p.z + 14) * 209 + p.x + 14] - 0.55
        for (let dz = -9; dz <= 9; dz++)
          for (let dx = -9; dx <= 9; dx++) {
            const i = (p.z + dz + 14) * 209 + p.x + dx + 14,
              d = Math.hypot(dx, dz)
            const blend = Math.min(1, Math.max(0, (d - 3) / 6))
            grid[i] =
              floor +
              (grid[i] - floor) * blend +
              Math.max(0, 1 - Math.abs(d - 5) / 1.8) * 0.42
          }
      }
      function sample(x, z) {
        x = Math.max(0, Math.min(207.99, x + 14))
        z = Math.max(0, Math.min(207.99, z + 14))
        const a = x | 0,
          b = z | 0,
          i = b * 209 + a,
          u = x - a,
          v = z - b
        return (
          (1 - v) * (grid[i] * (1 - u) + grid[i + 1] * u) +
          v * (grid[i + 209] * (1 - u) + grid[i + 210] * u)
        )
      }
      // Level each platform and grade the approaches on the same grid used for line of sight.
      for(const p of [...towers,...pads,...gates,...lookouts]){
        const y=sample(p.x,p.z)
        for(let z=-10;z<=10;z++)for(let x=-10;x<=10;x++){
          const a=Math.min(1,Math.max(0,(Math.hypot(x,z)-3)/7))
          const j=(p.z+z+14)*209+p.x+x+14
          grid[j]=y+(grid[j]-y)*a*a*(3-2*a)
        }
      }
      const target=sample(90,90)+hub.rise
      for(let x=-13;x<=13;x++)for(let z=-13;z<=13;z++){
        const k=(104+z)*209+104+x
        const a=Math.min(1,Math.max(0,(Math.hypot(x,z)-5)/8))
        grid[k]=target+(grid[k]-target)*a*a*(3-2*a)
      }
      return sample
    }
    const palette = strata[id].slice(0,5)
    return {
      size:180,starts:[{x:32,z:148},{x:148,z:32}],
      id,
      name,
      biome,
      hint,
      posts:lookouts,gates,crown:hub,sky: airspace(id),cover,signals:towers,pads,
      veins,
      relays,
      height,
      palette,
      route,
      stations,
      vents,
    }
  },
)
const mix = (a, b, k) =>
  a.map((v, i) => Math.round(v + (b[i] - v) * Math.min(1, Math.max(0, k))))
const rgb = (s) => [1, 3, 5].map((i) => parseInt(s.slice(i, i + 2), 16))
const colors = maps.map((m) => m.palette.slice(0, 3).map(rgb))
export function pigment(m, x, z) {
  const h = m.height(x, z),
    [dark, mid, light] = colors[m.id]
  const band =
    sin(x * 0.22 + z * 0.17 + sin(z * 0.24) * 1.8) * 0.12 +
    cos(z * 0.21 - x * 0.12) * 0.09
  const k = 0.52 + band*.71 + h * 0.109 +
    .048 * sin(.68*x+.35*z+cos(.54*z)) + .052 * cos(.47*z-.54*x)
  return k < 0.6 ? mix(dark, mid, k / 0.6) : mix(mid, light, (k - 0.6) * 1.7)
}
const cache = new Map()
export function chart(m) {
  if (cache.has(m)) return cache.get(m)
  const canvas = document.createElement('canvas'),
    n = m.size===360?576:432
  canvas.width = canvas.height = n
  const ctx = canvas.getContext('2d'),
    pixels = ctx.createImageData(n, n)
  for (let i = 0; i < n * n; i++) {
    const x = ((i % n) * m.size) / n,
      z = (Math.floor(i / n) * m.size) / n
    const h = m.height(x, z),
      sun = 1 + (m.height(x + 1, z + 1) - h) * 0.5
    const v =
      (Math.floor(h * 0.8) !== Math.floor(m.height(x + 0.8, z + 0.8) * 0.8)
        ? 0.85
        : 1) * sun
    pixels.data.set([...pigment(m, x, z).map((c) => c * v), 255], i * 4)
  }
  ctx.putImageData(pixels, 0, 0)
  ctx.scale(n / m.size, n / m.size)
  paintTrail(ctx, m)
  cache.set(m, canvas)
  return canvas
}
export function preview(canvas, m,count=m.starts.length,first=0,order=positions(first,count)) {
  const n = chart(m).width
  canvas.width = canvas.height = n
  const ctx = canvas.getContext('2d')
  ctx.drawImage(chart(m), 0, 0)
  ctx.fillStyle = '#0a131e33'
  ctx.fillRect(0, 0, n, n)
  ctx.scale(n / m.size, n / m.size)
  drawLanes(ctx, m.sky)
  paintCover(ctx,m.cover)
  paintSignals(ctx,m.signals)
  paintPads(ctx,m.pads)
  for (const p of m.veins) {
    ctx.fillStyle = '#82f9ff'
    ctx.strokeStyle = '#182735'
    ctx.lineWidth = 1.2
    ctx.beginPath()
    ctx.arc(p.x, p.z, 2.6, 0, Math.PI * 2)
    ctx.fill()
    ctx.stroke()
  }
  paintCaches(ctx, m.route.caches)
  paintStations(ctx, m.stations)
  paintHeat(ctx, m.vents)
  for (const p of m.relays) {
    ctx.save()
    ctx.translate(p.x, p.z)
    ctx.rotate(Math.PI / 4)
    ctx.strokeStyle = 'white'
    ctx.lineWidth = 1.8
    ctx.strokeRect(-5, -5, 10, 10)
    ctx.restore()
  }
  paintCrown(ctx,m.crown)
  paintGates(ctx,m.gates)
  paintPosts(ctx,m.posts)
  for(const [slot,{x,z}] of m.starts.entries()){
    const team=order.indexOf(slot)
    ctx.fillStyle=team<0?'#29323a':teams[team]
    ctx.strokeStyle=team<0?'#afbdca':'#0b1117'
    ctx.lineWidth=2
    const w=m.size===360?12:6
    ctx.fillRect(x-w,z-w,w*2,w*2)
    ctx.strokeRect(x-w,z-w,w*2,w*2)
    if(w>6){
      ctx.font='bold 16px sans-serif';ctx.textAlign='center'
      ctx.fillStyle=team<0?'white':'#10161a'
      ctx.fillText(team<0?'–':team+1,x,z+5)
    }
  }
}

export function paintStations(ctx, list) {
  ctx.save()
  for (const p of list) {
    ctx.beginPath()
    for (let j = 0; j < 6; j++)
      ctx.lineTo(
        p.x + Math.cos((j * Math.PI) / 3) * 5,
        p.z + Math.sin((j * Math.PI) / 3) * 5,
      )
    ctx.closePath()
    ctx.fillStyle = '#171520'
    ctx.fill()
    ctx.strokeStyle =
      p.owner == null ? '#e1aaff' : p.owner ? '#ff654d' : '#ffcc44'
    ctx.lineWidth = 1.6
    ctx.stroke()
    ctx.fillStyle = ctx.strokeStyle
    ctx.fillRect(p.x - 1, p.z - 1, 2, 2)
  }
  ctx.restore()
}

export function paintHeat(ctx, vents) {
  ctx.save()
  for (const v of vents) {
    ctx.beginPath()
    ctx.moveTo(v.x, v.z - 4.7)
    ctx.lineTo(v.x + 4.1, v.z + 3.2)
    ctx.lineTo(v.x - 4.1, v.z + 3.2)
    ctx.closePath()
    ctx.fillStyle = '#fd913a'
    ctx.fill()
    ctx.strokeStyle = '#371309'
    ctx.lineWidth = 1.15
    ctx.stroke()
  }
  ctx.restore()
}

import {expand,colors as teams,positions} from './frontier.js'
// Keep the old theatre references intact for v9 checkpoints.
export const frontiers=maps.map(expand)
