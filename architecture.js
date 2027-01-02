// Role order is the same as catalog.js. Each plan has a specific skyline,
// count of structural bays and footprint radius in local model space.
const plans = [
  [
    ['Ironworks', 'gantry', 2, 1.46, 1.05],
    ['Crucible', 'stacks', 4, 2.04, 0.96],
    ['Titan Yard', 'gantry', 3, 2.75, 1.06],
    ['Skyhold', 'buttress', 2, 1.52, 1.14],
    ['Hammerfall', 'stacks', 2, 2.46, 0.97],
    ['Deep Bore', 'gantry', 2, 2.19, 0.94],
    ['Sunplate', 'buttress', 3, 1.02, 0.94],
    ['Kiln Prime', 'stacks', 4, 2.93, 0.9],
    ['Smelter', 'stacks', 3, 1.96, 0.89],
    ['Iron Reserve', 'buttress', 3, 1.48, 0.87],
    ['Bulldog', 'buttress', 2, 1.18, 0.93],
    ['Longwall', 'stacks', 2, 1.26, 0.93],
    ['Skysplitter', 'buttress', 3, 1.22, 0.96],
    ['Deadbolt', 'gantry', 2, 1.25, 1],
    ['Thunder Pit', 'stacks', 4, 1.31, 0.93],
    ['Watchkeep', 'buttress', 3, 1.87, 0.89],
    ['Patchworks', 'gantry', 2, 1.95, 0.97],
    ['Iron Halo', 'buttress', 4, 2.13, 1.02],
    ['Flywheel', 'stacks', 2, 1.73, 0.96],
    ['Bulkhead', 'buttress', 4, 1.86, 0.91],
    ['Dread Keep', 'stacks', 4, 2.18, 1.01],
    ['Ironlung', 'glasshouse', 14, 1.13, 1],
  ],
  [
    ['Slipstream', 'blade', 2, 1.72, 0.88],
    ['Black Forge', 'sweep', 3, 1.92, 0.91],
    ['Night Talon', 'blade', 2, 2.82, 0.98],
    ['Raptor Roost', 'sweep', 2, 1.53, 1.06],
    ['Hellmouth', 'spire', 3, 2.52, 0.99],
    ['Fang Mine', 'blade', 3, 1.93, 0.8],
    ['Red Shift', 'sweep', 3, 1.21, 0.96],
    ['Afterburn', 'spire', 2, 3.17, 0.88],
    ['Bloodline', 'sweep', 3, 1.69, 0.74],
    ['Raven Cache', 'blade', 3, 1.65, 0.82],
    ['Ripper', 'sweep', 2, 1.18, 0.84],
    ['Stiletto', 'blade', 1, 1.39, 0.85],
    ['Shriek', 'blade', 3, 1.19, 0.87],
    ['Scythe', 'spire', 2, 1.19, 0.9],
    ['Red Rain', 'sweep', 3, 1.28, 0.87],
    ['Echofang', 'spire', 2, 2.23, 0.77],
    ['Scar Stitch', 'sweep', 2, 1.74, 0.92],
    ['Dark Veil', 'blade', 2, 2.37, 0.91],
    ['Redline', 'spire', 3, 1.78, 0.83],
    ['Sawtooth', 'blade', 4, 1.92, 0.8],
    ['Ebon Spear', 'blade', 3, 2.92, 1.04],
    ['Emberlung', 'glasshouse', 16, 1.13, 1],
  ],
  [
    ['Phase Gate', 'arc', 4, 1.65, 1.08],
    ['Flux Works', 'orbit', 6, 1.71, 1.14],
    ['Zenith Loom', 'arc', 3, 2.87, 1.15],
    ['Sky Lens', 'orbit', 10, 1.92, 1.22],
    ['Nova Engine', 'satellite', 4, 2.32, 1.06],
    ['Graviton', 'orbit', 7, 1.32, 1.06],
    ['Daybreak', 'satellite', 4, 1.21, 1.09],
    ['Blue Giant', 'orbit', 12, 2.62, 1.18],
    ['Distillery', 'arc', 4, 1.97, 0.91],
    ['Time Capsule', 'orbit', 8, 1.78, 1.01],
    ['Focal Point', 'satellite', 3, 1.12, 0.97],
    ['Parallax', 'orbit', 6, 1.04, 1.12],
    ['Star Net', 'arc', 4, 1.17, 1.07],
    ['Null Field', 'orbit', 9, 1.24, 1.14],
    ['Aphelion', 'satellite', 4, 1.26, 1.04],
    ['Far Sight', 'orbit', 10, 2.06, 0.99],
    ['Lightwell', 'arc', 3, 1.89, 1.06],
    ['Event Horizon', 'orbit', 12, 2.18, 1.21],
    ['Synchrotron', 'satellite', 5, 1.85, 1.17],
    ['Prism Wall', 'arc', 5, 1.85, 0.96],
    ['Celestial Orrery', 'orbit', 14, 2.43, 1.27],
    ['Skywell', 'glasshouse', 18, 1.13, 1],
  ],
  [
    ['Nursery', 'brood', 5, 1.58, 1.05],
    ['Shell Mill', 'rib', 4, 1.88, 0.98],
    ['Molting Pit', 'thorn', 3, 2.58, 1.07],
    ['Wing Nest', 'brood', 8, 1.39, 1.12],
    ['Hive Maw', 'rib', 3, 2.53, 1.04],
    ['Root Tap', 'thorn', 4, 1.69, 0.89],
    ['Sunleaf', 'rib', 4, 1.17, 1.04],
    ['Heartwood', 'brood', 6, 2.63, 0.96],
    ['Digester', 'brood', 7, 1.44, 0.88],
    ['Husk Cellar', 'rib', 5, 1.74, 0.98],
    ['Stinger Nest', 'thorn', 3, 1.19, 0.92],
    ['Horn Lance', 'rib', 2, 1.13, 0.95],
    ['Gnat Swarm', 'brood', 6, 1.02, 1.02],
    ['Silk Trap', 'rib', 3, 1.25, 1],
    ['Spore Burst', 'thorn', 4, 1.34, 1.03],
    ['Feelers', 'thorn', 2, 2.27, 0.93],
    ['Growth Pool', 'brood', 4, 1.79, 1.06],
    ['Carapace', 'rib', 3, 2.28, 0.86],
    ['Quickroot', 'thorn', 3, 1.8, 1.04],
    ['Thicket', 'rib', 6, 1.95, 0.92],
    ['Mother Hive', 'brood', 10, 2.31, 1.09],
    ['Bloomvault', 'glasshouse', 20, 1.13, 1],
  ],
]
export const doctrines = [
  { label: 'Siege plating', trait: '+15% building health', paint: 0xd9b989 },
  {
    label: 'Rapid deployment',
    trait: '15% shorter construction time',
    paint: 0x6a4249,
  },
  { label: 'Linked optics', trait: '+8 m building vision', paint: 0xd7edf5 },
  {
    label: 'Grown foundations',
    trait: '12% lower building costs',
    paint: 0x759956,
  },
]
export function blueprint(f, i) {
  const [name, style, bays, height, radius] = plans[f][i]
  return { name, style, bays, height, radius, ...doctrines[f] }
}
export function architecture(
  d,
  { bar, box, tube, spike, part, glow, c, plate, dark, black, steel, silver },
) {
  const { style, bays: n, height: h, radius: r } = blueprint(d.f, d.i)
  const sides = [-1, 1]
  // Offset the front opening of round structures to leave a clear loading ramp.
  const radial = (steps, fn) => {
    for (let j = 0; j < steps; j++) {
      const a = ((j + 0.5) * Math.PI * 2) / steps
      fn(r * Math.sin(a), r * Math.cos(a), a, j)
    }
  }
  if (d.f === 0) {
    // Armored feet, cross-braces, blast shutters and striped corner guards.
    for (const sign of sides) {
      box(dark, sign * r, 0.39, 0, 0.48, 0.8, 1.99)
      for (const b of sides) {
        box(plate, sign * r, 0.52, b * 0.83, 0.47, 0.91, 0.48, -b * 0.12)
        for (let j = 0; j < 3; j++)
          bar(
            j === 1 ? black : c,
            sign * r,
            0.45 + 0.13 * j,
            b * 1.09,
            0.4,
            0.085,
            0.035,
            0,
            0,
            sign * 0.12,
          )
      }
      for (let j = 0; j < n; j++) {
        const z = ((j + 0.5) / n - 0.5) * 1.64,
          y = h * (0.92 + 0.08 * (j % 2))
        if (style === 'stacks') {
          tube(black, sign * r, y / 2, z, 0.43, y, 0.43)
          tube(steel, sign * r, y - 0.22, z, 0.49, 0.37, 0.49)
          tube(c, sign * r, y - 0.12, z, 0.5, 0.09, 0.5)
          tube(black, sign * r, y, z, 0.32, 0.06, 0.32)
          tube(glow, sign * r, y + 0.04, z, 0.19, 0.03, 0.19)
        } else {
          const width = 1.51 / n
          box(plate, sign * r, y * 0.54, z, 0.42, y, width, 0, 0, sign * 0.13)
          bar(
            black,
            sign * (r + 0.21),
            y * 0.61,
            z,
            0.08,
            y * 0.45,
            width * 0.52,
            0,
            0,
            sign * 0.13,
          )
          bar(c, sign * r, y + 0.05, z, 0.36, 0.07, width * 0.8)
        }
      }
    }
    if (style === 'gantry') {
      box(steel, 0, h, -0.68, r * 2 + 0.33, 0.28, 0.34)
      bar(c, 0, h + 0.15, -0.68, 1.74, 0.04, 0.19)
      for (const a of sides)
        bar(black, 0.66 * a, h - 0.23, -0.64, 0.15, 0.59, 0.2, 0, 0, -a * 0.65)
    }
  } else if (d.f === 1) {
    // Swept wings and forward knife edges around a dark split chassis.
    for (const a of sides) {
      box(black, a * 0.83, 0.44, 0.03, 0.67, 0.63, 2.12, 0, a * 0.3)
      for (let j = 0; j < n; j++) {
        const z = n === 1 ? 0 : (j / (n - 1) - 0.5) * 1.48,
          x = a * (r + 0.06 * j)
        const y = h * (0.98 - (0.29 * j) / n)
        const lean =
          a * (style === 'blade' ? -0.31 : style === 'sweep' ? -0.64 : 0.15)
        spike(
          j % 2 ? dark : plate,
          x,
          y * 0.54,
          z,
          0.47,
          y,
          0.78,
          -0.38,
          0,
          lean,
        )
        bar(
          glow,
          x + a * 0.16,
          y * 0.59,
          z + 0.12,
          0.045,
          y * 0.75,
          0.14,
          -0.38,
          0,
          lean,
        )
        if (style === 'spire') {
          spike(c, x, y * 0.97, z - 0.24, 0.21, 0.54, 0.21, -0.32, 0, lean)
          tube(black, x, 0.54, z, 0.48, 0.54, 0.48)
        }
      }
      for (let j = 0; j < 3; j++)
        bar(
          c,
          a * (0.56 + 0.14 * j),
          0.82,
          0.87 - j * 0.06,
          0.062,
          0.06,
          0.56,
          0,
          a * 0.31,
        )
      if (style === 'sweep')
        box(
          plate,
          a * 1.13,
          0.76,
          -0.34,
          0.55,
          0.21,
          1.66,
          -0.24,
          a * 0.52,
          -a * 0.41,
        )
    }
  } else if (d.f === 2) {
    // Ceramic levitation coils, segmented rings and optical outriggers.
    tube(steel, 0, 0.18, 0, 2.57, 0.18, 2.57)
    tube(glow, 0, 0.29, 0, 2.49, 0.06, 2.49)
    radial(n, (x, z, a, j) => {
      const orbit = style === 'orbit',
        y = orbit ? h + 0.16 * Math.sin(a * 2) : h * (1 - 0.08 * (j % 2))
      const width = orbit ? (5.8 * r) / n : 0.32
      if (!orbit || j % 3 === 0) {
        tube(plate, x, y * 0.42, z, 0.25, y * 0.8, 0.25)
        tube(glow, x, y * 0.86, z, 0.14, 0.37 * y, 0.14)
      }
      if (style === 'satellite') {
        part(4, silver, x, y, z, 0.72, 0.95, 0.72)
        tube(glow, x, y + 0.49, z, 0.31, 0.1, 0.31)
      } else {
        box(plate, x, y, z, width, 0.21, 0.38, 0, a)
        bar(glow, x * 1.14, y, z * 1.14, width * 0.84, 0.087, 0.057, 0, a)
        if (!orbit)
          spike(plate, x, y * 0.77, z, 0.56, y * 0.68, 0.39, 0, a, 0.2)
      }
    })
    if (style === 'arc')
      for (const a of sides) {
        box(plate, a * r, h * 0.57, 0, 0.32, h, 0.46, 0, 0, a * 0.21)
        tube(glow, a * r * 0.88, h * 1.13, 0, 0.25, 0.21, 0.25)
      }
  } else {
    // Chitin segments, luminous growth pods and articulated root spines.
    if (style === 'brood')
      radial(n, (x, z, a, j) => {
        const y = h * (0.7 + 0.23 * (j % 2))
        part(4, dark, x, y * 0.48, z, 0.76, y, 0.77, 0, a, 0.14)
        part(4, plate, x, y * 0.76, z, 0.64, y * 0.61, 0.64, 0, a, 0.22)
        part(4, glow, x * 1.1, y, z * 1.1, 0.33, 0.35, 0.33)
        spike(steel, x * 1.22, 0.46, z * 1.22, 0.36, 1.1, 0.38, -0.51, a)
      })
    for (const a of sides) {
      for (let j = 0; j < (style === 'brood' ? 3 : n); j++) {
        const z = 1.67 * ((j + 0.5) / (style === 'brood' ? 3 : n) - 0.5),
          x = r * a
        const y = style === 'brood' ? 0.67 : h * (1 - (0.28 * j) / n)
        const width = style === 'rib' ? 1.92 / n : 0.47
        part(4, plate, x, 0.51, z, 0.73, 0.75, width * 1.2, 0.14, 0, 0.2 * a)
        spike(dark, x + a * 0.25, 0.26, z, 0.33, 0.82, 0.25, 0, 0, a * 0.86)
        if (style !== 'brood') {
          spike(
            plate,
            x,
            y * 0.63,
            z,
            0.57,
            y,
            width,
            -0.26,
            0,
            a * (style === 'thorn' ? -0.43 : 0.24),
          )
          part(4, glow, x + a * 0.24, y * 0.61, z, 0.22, 0.28, width * 0.63)
          spike(
            style === 'thorn' ? c : dark,
            x + a * (style === 'thorn' ? 0.38 : -0.16),
            y,
            z - 0.16,
            0.19,
            0.52,
            width * 0.6,
            -0.4,
            0,
            a * 0.33,
          )
        }
      }
    }
  }
}
