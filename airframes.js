// Local +Z points forward. Engines share exhaust hardpoints with the world renderer.
export function airframe(
  d,
  {
    box,
    tube,
    spike,
    bar,
    part,
    gun,
    joint,
    plate,
    glow,
    c,
    black,
    dark,
    steel,
    silver,
  },
) {
  const k = d.i - 21,
    f = d.f,
    scan = k === 0,
    vtol = k === 2 || k === 5,
    heavy = k === 4 || k === 6
  const span = [1.45, 1.75, 1.62, 1.96, 2.11, 1.48, 2.15][k]
  const sweep =
    [0.15, 0.62, 0.08, 0.52, 0.34, -0.14, 0.17][k] + [0, 0.17, -0.1, -0.19][f]
  const nose = [0.95, 1.79, 1.31, 1.68, 1.29, 1.04, 1.53][k]
  const chord = [0.44, 0.57, 0.82, 0.68, 1.26, 0.64, 1.44][k]
  const width = heavy ? 0.94 : 0.67,
    half = Math.PI / 2
  const glass = [0x925127, 0x692c38, 0x21537c, 0x244931][f]
  // Stepped keel, armored nose, layered canopy and optical slit.
  box(dark, 0, 0, -0.13, width, 0.48, 2.18)
  box(plate, 0, 0.14, -0.42, width * 0.89, 0.39, 1.53)
  spike(plate, 0, 0, nose * 0.51, width, nose, 0.55, half)
  box(black, 0, 0.31, nose * 0.31, 0.51, 0.29, 0.85, 0.19)
  box(glass, 0, 0.39, nose * 0.31, 0.39, 0.22, 0.72, 0.2)
  bar(glow, 0, 0.417, nose * 0.31 + 0.32, 0.29, 0.041, 0.074, 0.22)
  for (let j = 0; j < 5; j++)
    bar(dark, 0, 0.346, -0.51 - j * 0.108, width * 0.6, 0.06, 0.055)
  for (const a of [-1, 1]) {
    // Segmented wing skins taper in chord towards the outboard rails.
    const x = a * span,
      tip = -0.08 - (span - 0.43) * Math.tan(sweep),
      length = (span - 0.31) / Math.cos(sweep)
    box(
      dark,
      (a * (span + 0.31)) / 2,
      0.016,
      (tip - 0.08) / 2,
      length,
      0.168,
      chord,
      0,
      a * sweep,
    )
    for (let j = 0; j < 4; j++) {
      const t = (j + 0.5) / 4,
        w = 0.31 + t * (span - 0.31),
        z = -0.08 + t * (tip + 0.08)
      box(
        j === 2 ? steel : plate,
        a * w,
        0.119,
        z,
        length * 0.243,
        0.087,
        chord * (1.53 - t * 0.84),
        0,
        a * sweep,
      )
      bar(
        j === 1 ? glow : c,
        a * w,
        0.167,
        z + chord * (0.62 - 0.41 * t),
        length * 0.244,
        0.024,
        0.063,
        0,
        a * sweep,
      )
    }
    // Engine jackets, louvers, copper heat breaks, ion core.
    tube(black, a * 0.62, 0, -0.37, 0.46, 1.85, 0.46, half)
    box(plate, a * 0.62, 0.08, -0.25, 0.49, 0.4, 1.29)
    box(black, a * 0.62, 0.065, 0.41, 0.39, 0.32, 0.12)
    for (let j = 0; j < 4; j++)
      bar(steel, a * 0.62, 0.18 - 0.075 * j, 0.48, 0.32, 0.022, 0.05)
    for (let j = 0; j < 5; j++)
      tube(
        [dark, steel, 0x966343, black, steel][j],
        a * 0.62,
        0,
        -0.88 - j * 0.1,
        0.5 - j * 0.023,
        0.09,
        0.5 - j * 0.023,
        half,
      )
    tube(black, a * 0.62, 0, -1.33, 0.36, 0.08, 0.36, half)
    tube(glow, a * 0.62, 0, -1.38, 0.25, 0.06, 0.25, half)
    for (let j = 0; j < 3; j++)
      bar(dark, a * 0.62, 0.291, -0.5 + 0.13 * j, 0.33, 0.045, 0.065)
    // Each faction has a distinct outer wing assembly.
    if (f === 0) {
      box(dark, x, 0.09, tip, 0.35, 0.37, 0.86)
      box(plate, x, 0.16, tip, 0.28, 0.33, 0.68)
      for (let j = -1; j <= 1; j++)
        bar(j === 0 ? c : black, x, 0.333, tip + 0.1 * j, 0.25, 0.03, 0.074)
      box(plate, a * 0.65, 0.41, -0.85, 0.125, 0.52, 0.58, -0.44, 0, -a * 0.17)
    } else if (f === 1) {
      spike(plate, x, 0.14, tip - 0.1, 0.32, 1.37, 0.39, -1.21, 0, -a * 0.37)
      box(c, a * 0.72, 0.49, -1.04, 0.076, 0.89, 0.32, -0.83, 0, -a * 0.44)
      spike(steel, a * 0.98, 0.12, 0.56, 0.18, 1.18, 0.17, half)
    } else if (f === 2) {
      tube(steel, x, 0.12, tip, 0.59, 0.22, 0.59)
      tube(black, x, 0.242, tip, 0.48, 0.046, 0.48)
      tube(glow, x, 0.27, tip, 0.37, 0.04, 0.37)
      tube(dark, x, 0.3, tip, 0.24, 0.068, 0.24)
      bar(silver, x, 0.13, tip, 0.092, 0.093, 1.09)
      box(plate, a * 0.73, 0.4, -0.79, 0.08, 0.63, 0.56, -0.42, 0, -a * 0.6)
    } else {
      for (let j = 0; j < 3; j++) {
        const w = span - 0.27 * j,
          z = tip + 0.27 * j * Math.tan(sweep)
        part(
          4,
          plate,
          a * w,
          0.23,
          z,
          0.42,
          0.42,
          1.05 + 0.12 * j,
          -0.15,
          a * 0.22,
        )
        part(4, glow, a * w, 0.321, z + 0.25, 0.24, 0.21, 0.36)
        spike(dark, a * w, 0.22, z - 0.44, 0.19, 0.83, 0.28, -1.33, 0, a * 0.44)
      }
    }
    if (vtol) {
      const w = a * 1.19
      tube(plate, w, 0.2, 0.17, 0.85, 0.19, 0.85)
      tube(black, w, 0.31, 0.17, 0.71, 0.08, 0.71)
      for (let j = 0; j < 7; j++) {
        const angle = (j * 2 * Math.PI) / 7
        bar(
          steel,
          w + 0.19 * Math.sin(angle),
          0.37,
          0.17 + 0.19 * Math.cos(angle),
          0.078,
          0.052,
          0.27,
          0.13,
          angle,
        )
      }
      tube(glow, w, 0.396, 0.17, 0.23, 0.07, 0.23)
    }
    if (k === 1 || k === 2 || k === 6) {
      const x = a * (k === 6 ? 1.53 : 0.94)
      box(dark, x, -0.125, 0.29, 0.32, 0.33, 0.71)
      for (const b of [-1, 1])
        gun(x + b * 0.08, -0.12, 0.46, k === 2 ? 0.66 : 0.83, 0.087)
    }
    if (k === 3 || heavy) {
      const w = a * (k === 6 ? 1.16 : 1.04)
      if (k === 4) {
        box(black, w, -0.095, 0.03, 0.63, 0.56, 1.24)
        for (const b of [-1, 1]) {
          tube(steel, w + b * 0.143, -0.1, 0.29, 0.245, 0.91, 0.245, half)
          spike(c, w + b * 0.143, -0.1, 0.86, 0.245, 0.31, 0.245, half)
        }
      } else
        for (const b of [-1, 1]) {
          tube(silver, w + b * 0.18, -0.07, 0.23, 0.23, 1.07, 0.23, half)
          spike(c, w + b * 0.18, -0.07, 0.87, 0.24, 0.31, 0.24, half)
          bar(black, w + b * 0.18, -0.07, -0.26, 0.318, 0.088, 0.19)
        }
    }
    if (k === 5) {
      box(dark, a * 0.51, -0.32, 0.77, 0.23, 0.28, 1.08, -0.2)
      box(steel, a * 0.46, -0.44, 1.34, 0.16, 0.17, 0.38, 0, -a * 0.47)
      tube(0x64ffbd, a * 0.51, -0.31, 1.26, 0.27, 0.13, 0.27, half)
    }
  }
  if (k === 6) {
    for (const a of [-1, 1]) {
      box(plate, a * 0.41, 0.49, -0.69, 0.52, 0.46, 0.92)
      for (let j = 0; j < 3; j++)
        tube(black, a * 0.41, 0.73, -0.41 - j * 0.27, 0.23, 0.09, 0.23)
    }
  }
  if (k === 5) {
    box(black, 0, 0.52, -0.23, 0.74, 0.16, 0.81)
    for (const a of [0, half])
      bar(0x69ffba, 0, 0.62, -0.23, 0.153, 0.04, 0.6, 0, a)
  }
  if (scan) {
    tube(black, 0, 0.49, 0, 0.19, 0.76, 0.19)
    joint('hull')
    tube(steel, 0, 0.79, 0, 1.47, 0.18, 1.47)
    tube(black, 0, 0.89, 0, 1.26, 0.11, 1.26)
    tube(plate, 0, 0.97, 0, 1.07, 0.12, 1.07)
    bar(glow, 0, 1.042, 0.27, 0.11, 0.044, 0.55)
    tube(dark, 0, 1.06, 0, 0.28, 0.11, 0.28)
    joint('spin')
  }
}
