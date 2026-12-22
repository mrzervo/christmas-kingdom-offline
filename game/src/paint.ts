import { buildings } from './layout.ts'

/** Hand-illustrated impostors for the low-power renderer. Dimensions include
 * the silhouette and a few pixels of transparent bleed for the glows. */
const sizes = {
  spruce: [650, 1000, 1.5],
  pine: [500, 1000, 0.52],
  chalet: [680, 800, 1],
  arch: [1200, 1000, 1.25],
  cocoa: [840, 700, 1],
  lamp: [180, 720, 0.7],
  tower: [350, 1000, 1],
  person: [240, 480, 1],
  dog: [352, 220, 1],
  mug: [360, 300, 1],
  sled: [550, 250, 1],
  santa: [1600, 400, 1],
  chime: [110, 500, 0.8],
  bell: [360, 450, 1],
  fountain: [700, 500, 1],
  lever: [240, 400, 1],
} as const
type Kind = keyof typeof sizes
type Paint = string | CanvasGradient
const cache = new Map<string, HTMLCanvasElement>()
const tau = Math.PI * 2
const { sin, cos, pow, abs, PI } = Math

export function paint(kind: Kind, variant = 0): HTMLCanvasElement {
  const id = kind + variant,
    existing = cache.get(id)
  if (existing) return existing
  const [w, h, d] = sizes[kind]
  const canvas = document.createElement('canvas')
  canvas.width = Math.round(w * d)
  canvas.height = Math.round(h * d)
  const c = canvas.getContext('2d')!
  c.scale(d, d)
  c.lineCap = 'round'
  c.lineJoin = 'round'
  let seed =
    12345 + id.charCodeAt(0) * 57 + (kind === 'spruce' || variant === 100 ? 0 : variant % 6) * 107
  function r() {
    return (seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0) / 4294967296
  }
  function range(a: number, b: number) {
    return a + (b - a) * r()
  }
  function at(x: number, y: number, rot: number, draw: () => void, sx = 1, sy = sx) {
    c.save()
    c.translate(x, y)
    c.rotate(rot)
    c.scale(sx, sy)
    draw()
    c.restore()
  }
  function gradient(g: CanvasGradient, colors: string[]) {
    colors.forEach((v, i) => g.addColorStop(i / (colors.length - 1), v))
    return g
  }
  function lin(x: number, y: number, X: number, Y: number, ...colors: string[]) {
    return gradient(c.createLinearGradient(x, y, X, Y), colors)
  }
  function shade(y: number, Y: number, ...colors: string[]) {
    return lin(0, y, 0, Y, ...colors)
  }
  function radial(x: number, y: number, R: number, ...colors: string[]) {
    return gradient(c.createRadialGradient(x, y, 0, x, y, R), colors)
  }
  function shape(path: Path2D | string, fill?: Paint, stroke?: Paint, line = 1) {
    const p = typeof path === 'string' ? new Path2D(path) : path
    if (fill) {
      c.fillStyle = fill
      c.fill(p)
    }
    if (stroke && line > 0) {
      c.strokeStyle = stroke
      c.lineWidth = line
      c.stroke(p)
    }
  }
  function road(path: Path2D | string, col: Paint, line: number) {
    shape(path, undefined, col, line)
  }
  function line(x: number, y: number, X: number, Y: number, col: Paint, weight: number) {
    c.strokeStyle = col
    c.lineWidth = weight
    c.beginPath()
    c.moveTo(x, y)
    c.lineTo(X, Y)
    c.stroke()
  }
  function box(
    x: number,
    y: number,
    W: number,
    H: number,
    col: Paint,
    radius = 0,
    edge?: Paint,
    weight = 1,
  ) {
    if (!radius && !edge) {
      c.fillStyle = col
      c.fillRect(x, y, W, H)
      return
    }
    const p = new Path2D()
    p.roundRect(x, y, W, H, radius)
    shape(p, col, edge, weight)
  }
  function oval(
    x: number,
    y: number,
    a: number,
    b: number,
    col: Paint,
    edge?: Paint,
    weight = 1,
    angle = 0,
  ) {
    c.fillStyle = col
    c.beginPath()
    c.ellipse(x, y, a, b, angle, 0, tau)
    c.fill()
    if (edge) {
      c.strokeStyle = edge
      c.lineWidth = weight
      c.stroke()
    }
  }
  function glow(x: number, y: number, R: number, light = '#ffc54baa', dim = '#ff6b0026') {
    oval(x, y, R, R, radial(x, y, R, light, dim, '#ff931000'))
  }
  function spark(x: number, y: number, R: number, color = '#fff3bd') {
    at(
      x,
      y,
      0,
      () => shape('M0 -10 Q.8 -.6 6 0 Q.8 .6 0 10 Q-.8 .6 -6 0 Q-.8 -.6 0 -10Z', color),
      R * 0.1,
    )
  }
  function bulb(x: number, y: number, R: number, color = '#ffd87e', shimmer = false) {
    glow(x, y, 8 * R, color + 'b8', color + '32')
    oval(x, y, R * 1.25, R * 1.4, color)
    oval(x, y, R * 0.74, R * 0.91, '#fffde8')
    if (shimmer) spark(x, y, 6 * R)
  }
  const timber = '#351f26',
    edge = '#211620'
  function gold(x: number, X: number) {
    return lin(
      x,
      0,
      X,
      0,
      '#603524',
      '#ce8538',
      '#ffde8b',
      '#fff6ca',
      '#e5a541',
      '#a15129',
      '#623024',
      '#bb874d',
    )
  }
  function wood(x: number, y: number, W: number, H: number) {
    const horiz = W > H
    box(
      x,
      y,
      W,
      H,
      lin(x, y, horiz ? x : x + W, horiz ? y + H : y, '#291c26', '#84503a', '#542b29', '#321c24'),
      2,
      '#2a1720',
      1,
    )
    const length = Math.max(W, H),
      depth = Math.min(W, H)
    for (let i = 0; i < depth * 0.7; i++) {
      const a = range(0, length),
        b = range(1, depth - 1),
        j = Math.min(a + range(0.03, 0.52) * length, length)
      const col = i % 3 === 0 ? '#ffbd7b36' : '#1c111a59'
      if (horiz) line(x + a, y + b, x + j, y + b + range(-1, 1), col, range(0.7, 2))
      else line(x + b, y + a, x + b + range(-1, 1), y + j, col, range(0.7, 2))
    }
  }
  /** Snow caps with separate cool undercut, sunlit rim and irregular ice spurs. */
  function snow(x: number, y: number, X: number, Y: number, width: number, ice = true) {
    const L = Math.hypot(X - x, Y - y)
    road('M' + x + ' ' + (y + 3) + ' L' + X + ' ' + (Y + 3), '#274260', width + 2)
    if (ice) {
      for (let i = 0; i < L; i += range(6, 21)) {
        const u = x + ((X - x) * i) / L,
          v = y + ((Y - y) * i) / L + width * 0.25
        const len = width * range(0.5, 2.6),
          a = width * range(0.14, 0.4)
        shape(
          `M${u - a} ${v} l${a} ${len} l${a} ${-len}Z`,
          shade(v, v + len, '#6fa4ce', '#c5f5ffdb', '#adf4ff49'),
        )
        line(u - a * 0.4, v + 2, u, v + len * 0.9, '#e0f9ffcc', 0.9)
      }
    }
    line(x, y, X, Y, '#84a9d0', width)
    line(x, y - width * 0.2, X, Y - width * 0.2, '#d6eaff', width * 0.79)
    for (let i = 0; i < L; i += width * 0.4) {
      oval(
        x + ((X - x) * i) / L,
        y + ((Y - y) * i) / L - width * 0.3,
        width * range(0.45, 0.8),
        width * range(0.25, 0.56),
        '#d6eaff',
        undefined,
        1,
        Math.atan2(Y - y, X - x),
      )
    }
    line(x, y - width * 0.42, X, Y - width * 0.42, '#f4faff', width * 0.22)
  }
  function inscription(txt: string, x: number, y: number, width: number, font: number, color: string) {
    if (txt === '❄') {
      const R = Math.min(width, font) * 0.43
      for (let i = 0; i < 6; i++)
        at(x, y, (i * PI) / 3, () => {
          line(0, 0, R, 0, color, R * 0.128)
          for (const s of [-1, 1]) line(0.54 * R, 0, 0.81 * R, s * 0.31 * R, color, R * 0.115)
        })
      return
    }
    if (txt === '✦') {
      spark(x, y, font * 0.5, color)
      return
    }
    c.fillStyle = color
    c.textAlign = 'center'
    c.textBaseline = 'middle'
    c.font = 'bold ' + font + 'px Georgia,serif'
    c.fillText(txt, x, y, width)
  }
  function ball(x: number, y: number, R: number, i: number) {
    const colors = [
      ['#ff927a', '#ce1222', '#5e091c'],
      ['#fff6b2', '#eea834', '#894115'],
      ['#94ffe0', '#138b93', '#0c3042'],
      ['#fad5fe', '#bc5191', '#662558'],
      ['#dbf7ff', '#5081cb', '#132668'],
    ]
    const colorset = colors[i % colors.length]
    box(x - R * 0.26, y - R * 1.28, R * 0.52, R * 0.38, '#e4c687', 1)
    oval(x, y, R, R, radial(x - R * 0.36, y - R * 0.42, R * 1.42, ...colorset), colorset[2], R * 0.075)
    oval(x - R * 0.36, y - R * 0.49, R * 0.29, R * 0.16, '#fffde4df', undefined, 1, -0.62)
    oval(x + R * 0.55, y + R * 0.56, R * 0.17, R * 0.09, '#ffd99592', undefined, 1, -0.6)
    if (i % 3 === 0) {
      road(`M${x - R * 0.92} ${y} q${R * 0.93} ${R * 0.59} ${R * 1.84} 0`, '#ffc158', R * 0.14)
      oval(x, y + R * 0.25, R * 0.12, R * 0.12, '#fff4bc')
    }
  }
  function bow(x: number, y: number, S: number, angle = 0) {
    at(
      x,
      y,
      angle,
      () => {
        for (const sign of [-1, 1])
          at(
            0,
            0,
            0,
            () => {
              shape(
                'M2 0 Q21 11 25 39 Q28 65 54 72 L31 74 L30 92 Q-3 73 2 0',
                shade(0, 88, '#601020', '#ce1331', '#a50926', '#57101d', '#c82431'),
                '#661226',
                1.4,
              )
              road('M7 11 Q12 60 36 72', '#f2574490', 2.6)
              shape(
                'M-6 1 C23 -16 58 -45 64 -25 C70 -9 71 24 57 28 Q41 32 -6 1Z',
                shade(-28, 28, '#ff7460', '#cb1430', '#90132a', '#f33139', '#79102a'),
                '#670c20',
                1.6,
              )
              shape('M15 8 Q58 0 60 18 Q52 28 15 8', '#710923')
              road('M7 0 Q47 -26 55 -24', '#ff9381aa', 2)
              road('M12 -1 Q50 -8 57 -1', '#711122', 1.2)
              for (let n = 0; n < 60; n++) {
                const xx = range(27, 55),
                  yy = range(-12, 8)
                line(xx, yy, xx + 2, yy - 0.8, '#ffba9249', 0.7)
              }
            },
            sign,
            1,
          )
        box(
          -12,
          -12,
          25,
          27,
          lin(-13, 0, 12, 0, '#780f1d', '#f24a44', '#ae1027', '#800e26'),
          8,
          '#700e24',
          2,
        )
      },
      S,
    )
  }
  function twig(x: number, y: number, angle: number, length: number, snowy = false) {
    at(x, y, angle, () => {
      line(0, 0, length, 0, '#152f32', length * 0.068)
      for (const sign of [-1, 1]) {
        for (let j = 0; j < 13; j++) {
          const start = j * 0.067 * length,
            span = range(0.13, 0.29) * length * (1 - (0.58 * j) / 12)
          line(
            start,
            0,
            start + span,
            sign * span * range(0.32, 0.98),
            ['#063635', '#184940', '#146055', '#30816e', '#0b342f'][j % 5],
            length * range(0.024, 0.065),
          )
        }
      }
      if (snowy)
        line(length * 0.32, -length * 0.09, length * 0.88, -length * 0.04, '#d7eefaca', length * 0.129)
    })
  }
  function garland(x: number, y: number, X: number, Y: number, dip: number, width: number) {
    const path = `M${x} ${y} Q${(x + X) * 0.5} ${(y + Y) * 0.5 + dip * 2} ${X} ${Y}`
    road(path, '#05292c', width * 0.77)
    const L = Math.hypot(X - x, Y - y)
    for (let i = 0; i < L; i += width * 0.115) {
      const t = i / L,
        a = x + (X - x) * t,
        b = y + (Y - y) * t + 4 * dip * t * (1 - t)
      const ang = Math.atan2(Y - y + 4 * dip * (1 - 2 * t), X - x)
      twig(a, b, ang + range(0.2, 0.92) * (r() < 0.5 ? 1 : -1), range(0.5, 0.84) * width, r() < 0.17)
    }
    for (let i = 0; i < L; i += width * 0.65) {
      const t = i / L,
        a = x + (X - x) * t,
        b = y + (Y - y) * t + 4 * dip * t * (1 - t)
      if (r() < 0.46) ball(a, b + width * 0.19, width * 0.184, Math.floor(r() * 3))
      bulb(a, b - width * 0.163, width * 0.078, '#ffbd56', r() < 0.18)
    }
  }
  function christmasTree(hero: boolean) {
    const cx = w / 2,
      top = hero ? 82 : 26,
      hi = hero ? 806 : 906,
      wide = hero ? 287 : 212
    wood(cx - 25, hi + top - 56, 50, h - hi - top + 54)
    const snowC = hero ? '#c9e5fa' : '#b7dbf5'
    shape(`M${cx} ${top}l${wide} ${hi}h${-2 * wide}Z`, '#06242d')
    // Lay sprays of needles behind progressively shorter, snow-laden boughs.
    for (let k = 15; k > 0; k--) {
      const t = k / 15,
        spread = wide * t ** 0.84,
        Y = top + hi * t
      const depth = range(110, 175) * (0.28 + 0.72 * Math.sqrt(t))
      for (let j = 0; j < 19; j++) {
        const sign = j % 2 === 0 ? 1 : -1
        const cosA = sign * (1 - Math.floor(j / 2) * 0.115) * range(0.905, 1.04)
        const x = cx + spread * cosA,
          y = Y + range(-16, 12) + 38 * t * (1 - abs(cosA))
        const startX = cx + spread * cosA * range(0.26, 0.66),
          startY = Math.max(top + 3, y - depth * range(0.76, 1.14))
        const dx = x - startX,
          dy = y - startY
        const vol = range(0.16, 0.26) * depth,
          ang = Math.atan2(dy, dx)
        const stem = `M${startX} ${startY} Q${startX + dx * 0.54} ${startY + dy * 0.94} ${x} ${y}`
        road(stem, '#082833', vol * 1.59)
        road(stem, ['#0a3a3a', '#0e4743', '#164e4a', '#123f3c'][j % 4], vol * 1.26)
        for (let l = 0; l < (hero ? 12 : 7); l++) {
          const p = r(),
            x1 = startX + dx * p,
            y1 = startY + dy * p * (1.94 - 0.94 * p)
          const a = ang + range(-1.07, 1.07)
          const len = range(0.62, 1.6) * vol
          const ex = x1 + cos(a) * len,
            ey = y1 + sin(a) * len
          line(x1, y1, ex, ey, '#093337', vol * 0.49)
          line(x1, y1, ex, ey, ['#0f594c', '#277359', '#175d54', '#0f403b'][l % 4], vol * 0.31)
          for (let m = 0; m < 6; m++) {
            const u = m / 6
            line(
              x1 + (ex - x1) * u,
              y1 + (ey - y1) * u,
              x1 + (ex - x1) * u + cos(a + sin(m * 2)) * 0.49 * len,
              y1 + (ey - y1) * u + sin(a + sin(m * 2)) * 0.49 * len,
              m % 3 === 0 ? '#398676' : '#0b413e',
              1.75,
            )
          }
        }
        if (r() < (hero ? 0.54 : 0.88)) {
          const a = range(0.26, 0.53),
            s = vol * range(0.23, 0.52)
          const X = startX + a * dx,
            Z = startY + dy * a * (1.94 - 0.94 * a) - vol * 0.34
          const snowLine = `M${X} ${Z} Q${x - dx * 0.32} ${y - vol * 0.37} ${x} ${y - vol * 0.28}`
          road(snowLine, '#85a9cc', s * 1.63)
          road(snowLine, snowC, s)
          oval(x - dx * 0.13, y - vol * 0.43, vol * range(0.34, 0.88), s * 0.68, snowC)
        }
      }
    }
    if (!hero) return
    // Jewelled ornaments, twisted wire, fine gold beads and fairy lights.
    for (let i = 0; i < 245; i++) {
      const t = Math.sqrt(range(0.025, 1)),
        x = cx + wide * range(-1, 1) * t ** 0.83,
        y = top + t * hi
      const color = i % 9 === 0 ? '#81e6f8' : i % 7 === 0 ? '#ff794a' : '#ffd373'
      bulb(x, y, range(1.2, 3.6), color, i % 13 === 1)
    }
    for (let i = 0; i < 70; i++) {
      const t = Math.sqrt(range(0.038, 1)),
        x = cx + wide * range(-1, 1) * t ** 0.89,
        y = top + t * hi
      const S = range(6, 17) * (0.38 + 0.62 * Math.sqrt(t))
      if (i % 9 === 0) bow(x, y, S * 0.042, range(-0.3, 0.3))
      else ball(x, y, S, i % 5 === 4 ? 0 : i % 4)
    }
    for (let m = 0; m < 9; m++) {
      const t = (m + 1) / 9.2,
        L = wide * t ** 0.92,
        Y = top + t * hi - 22
      const pos = (u: number) => [
        cx + L * (2 * u - 1),
        Y + 24 * (u - 0.5) + t * 42 * sin(PI * u) + sin(u * 4 * PI) * 9 * t,
      ]
      const p = new Path2D()
      for (let j = 0; j <= 50; j++) {
        const [x, y] = pos(j / 50)
        if (j === 0) p.moveTo(x, y)
        else p.lineTo(x, y)
      }
      road(p, '#412e20', 3.2)
      road(p, '#cd8b36', 1.5)
      for (let j = 0; j <= 2 * L; j += 5) {
        const [x, y] = pos(j / (2 * L))
        oval(x, y, 1.6, 1.6, '#ffe69c')
      }
      for (let j = 0; j <= 2 * L; j += 16) {
        const [x, y] = pos(j / (2 * L))
        bulb(x, y, range(2.1, 4.6), '#ffce58', r() < 0.18)
      }
    }
    at(cx, 56, -PI / 2, () => {
      const star = new Path2D()
      for (let k = 0; k < 10; k++) {
        const a = (k * PI) / 5,
          R = k % 2 === 0 ? 51 : 22.5
        if (k === 0) star.moveTo(R, 0)
        else star.lineTo(R * cos(a), R * sin(a))
      }
      star.closePath()
      if (variant === 1) glow(0, 0, 118, '#fff496', '#ffbf00aa')
      shape(star, variant === 1 ? '#fff4aa' : '#122b42', gold(-40, 42), 5)
      for (let j = 0; j < 5; j++) {
        const a = (j * tau) / 5
        line(0, 0, 49 * cos(a), 49 * sin(a), variant === 1 ? '#fffde3' : '#977042', 2)
      }
    })
    for (let j = 0; j < 9; j++) {
      const W = range(39, 81),
        H = range(33, 78),
        x = cx + (j - 4) * 54,
        y = range(951, 990) - H
      const color = ['#a70e29', '#a56b27', '#174557', '#86223c'][j % 4]
      const rib = j % 2 === 1 ? '#c82231' : '#f5d886'
      at(x, y, range(-0.1, 0.1), () => {
        box(-W * 0.5, 0, W, H, lin(-W * 0.5, 0, W * 0.5, H, color, '#332031'), 3)
        box(-W * 0.55, -2, W * 1.1, H * 0.25, color, 3)
        box(-W * 0.1, -2, W * 0.2, H + 2, rib)
        box(-W * 0.5, H * 0.51, W, H * 0.16, rib)
        bow(0, 1, 0.196)
      })
    }
  }
  function windowpane(x: number, y: number, W: number, H: number, Shutters = true, shop = '') {
    const ww = W * 0.5
    if (Shutters)
      for (const s of [-1, 1]) {
        const a = x + s * (ww + W * 0.19) - W * 0.135
        box(a, y - 2, W * 0.27, H + 12, '#104343', 3, edge, 3)
        for (let j = 6; j < H; j += 8) line(a + 1, y + j, a + W * 0.27 - 2, y + j, '#378f7a', 2.2)
      }
    glow(x, y + H * 0.55, W * 1.32, '#ff991c87', '#ff7c0e34')
    box(x - ww - 7, y - 7, W + 14, H + 14, '#2a1925', 6)
    box(x - ww, y, W, H, shade(y, y + H, '#d86021', '#ffcf5d', '#fff9bd', '#ffa13a'), 3, '#ecad62', 4)
    for (const s of [-1, 1]) {
      at(
        x + s * ww,
        y,
        0,
        () => {
          shape(
            `M0 0h${W * 0.28} Q${W * 0.27} ${H * 0.25} 6 ${H * 0.7} L${W * 0.19} ${H}H0Z`,
            '#c652238b',
          )
        },
        -s,
        1,
      )
    }
    if (shop === 'BOOKS') {
      const covers = ['#913334', '#6f5543', '#0f554b', '#8b591d', '#883746']
      for (let j = 0; j < 8; j++) {
        const height = range(19, 46),
          X = x - 53 + 13.5 * j,
          Y = y + H - height
        box(X, Y, 12, height, covers[j % 5], 1)
        line(X + 1, Y + 4, X + 11, Y + 4, '#e2b363', 1.5)
        line(X + 1, y + H - 6, X + 11, y + H - 6, '#e2b363', 1.5)
      }
    } else if (shop === 'BAKERY') {
      for (let j = 0; j < 3; j++) {
        const X = x - 37 + j * 37,
          Y = y + H - 13
        oval(X, Y, 24, 11, shade(Y - 12, Y + 11, '#feac4e', '#ab5d26'), '#853b1b', 1, -0.38)
        for (let m = -1; m < 2; m++)
          line(X + 9 * m - 3, Y - 6 - 4 * m, X + 9 * m, Y + 2 - 4 * m, '#8a3b1b', 3)
      }
    } else if (shop === 'TOY SHOP' || shop === 'TOYMAKER' || shop === 'GIFTS') {
      for (let j = 0; j < 3; j++) {
        const X = x - 46 + j * 33,
          Y = y + H - 29
        box(X, Y, 27, 29, j % 2 === 0 ? '#15624b' : '#c5482f')
        box(X + 10, Y, 7, 29, '#fff1ad')
        bow(X + 13, Y, 0.118)
      }
    } else if (r() > 0.32) {
      const a = x + W * 0.18,
        b = y + H - 5
      box(a - 3, b - H * 0.22, 6, H * 0.22, '#fccb58')
      oval(a, b - H * 0.26, 3, 7, '#fffef2')
      glow(a, b - H * 0.26, W * 0.4, '#fff7e9ad')
      oval(x - W * 0.22, b - H * 0.088, W * 0.14, H * 0.086, '#b55c25')
    }
    line(x, y, x, y + H, timber, W * 0.047)
    line(x - ww, y + H * 0.42, x + ww, y + H * 0.42, timber, W * 0.045)
    wood(x - ww - 12, y + H + 3, W + 24, 13)
    snow(x - ww - 10, y + H + 4, x + ww + 10, y + H + 4, 8, false)
    for (let i = 0; i < W; i += range(3, 10))
      line(x - ww + i, y + 1, x - ww + i, y + range(3, 13), '#f7f5d5a8', 2)
  }
  function door(x: number, y: number, W: number, H: number, open = false) {
    const bottom = y + H,
      a = x - W * 0.5
    box(a - 8, y - 9, W + 16, H + 9, edge, 7)
    box(a, y, W, H, shade(y, bottom, '#cf5d13', '#fff3a8', '#ffbf40'))
    if (open) glow(x, y + H * 0.53, H, '#fff9c0', '#ff9f2287')
    at(
      a,
      y,
      0,
      () => {
        box(0, 0, W, H, shade(0, H, '#124448', '#11635d', '#13333a'), 5, '#965f2d', 4)
        for (let j = 8; j < W; j += 10) line(j, 0, j, H - 4, '#102d397a', 1.6)
        box(8, 8, W - 16, H * 0.36, shade(8, H * 0.35, '#df691d', '#fff5a7'), 4, '#422129', 5)
        line(W * 0.5, 9, W * 0.5, H * 0.36, timber, 4)
        line(9, H * 0.2, W - 9, H * 0.2, timber, 4)
        box(10, H * 0.5, W - 20, H * 0.43, '#204449', 3, '#469a88', 3)
        ball(W * 0.81, H * 0.56, W * 0.044, 1)
        const R = W * 0.244
        oval(W * 0.51, H * 0.39, R, R, '#0000', '#083236', W * 0.113)
        for (let i = 0; i < 42; i++) {
          const ang = (tau * i) / 42
          twig(W * 0.51 + R * cos(ang), H * 0.39 + R * sin(ang), ang + 0.93, W * 0.19)
          if (i % 5 === 1) ball(W * 0.51 + R * cos(ang), H * 0.39 + R * sin(ang), W * 0.037, i % 2)
        }
        bow(W * 0.51, H * 0.39 - R, 0.24)
      },
      open ? 0.32 : 1,
      1,
    )
  }
  function chalet() {
    const custom = variant >= 100 ? buildings[variant - 100]?.[3] : undefined
    const v = custom === 'bakery' ? 0 : custom === 'toys' ? 1 : custom === 'Books' ? 4 : variant % 6,
      peak = [54, 104, 38, 78, 120, 42][v]
    const color = ['#8a3327', '#176063', '#86334c', '#964f2b', '#2f465f', '#603d47'][v]
    const title = custom
      ? custom === 'toys'
        ? 'TOYMAKER'
        : custom.toUpperCase()
      : ['BAKERY', 'TOY SHOP', 'NOËL', 'THE INN', 'BOOKS', 'PÂTISSERIE'][v]
    const eave = 344
    // Chimney, gable, rendered plaster and hewn beams.
    wood(499, 101, 65, 202)
    box(493, 88, 77, 25, '#62302b', 4)
    snow(491, 88, 568, 88, 17)
    shape(
      `M44 789 V${eave - 12} L340 ${peak + 9} L636 ${eave - 12} V789Z`,
      shade(peak, 785, '#2e1d2e', color, '#592733', color, '#402331'),
      edge,
      8,
    )
    for (let j = peak + 45; j < 790; j += 16) {
      const W = Math.min(293, ((j - peak - 14) * 294) / (eave - peak - 14))
      line(340 - W, j, 340 + W, j, '#3214246e', 2)
      line(340 - W, j + 2, 340 + W, j + 2, '#ffd9912c', 2)
    }
    for (const x of [36, 135, 246, 420, 520, 618]) wood(x, 319, 25, 460)
    for (const y of [307, 490, 539, 751]) wood(30, y, 620, 24)
    for (const s of [-1, 1]) {
      line(340 + s * 183, eave - 28, 340 + s * 88, peak + 153, timber, 13)
      for (let j = 1; j <= 3; j++)
        line(340 + s * j * 50, peak + 40 + j * (eave - peak) * 0.15, 340 + s * j * 50, 315, timber, 13)
    }
    wood(327, peak + 7, 26, 299 - peak)
    const ywin = (peak + 337) * 0.5 + 24
    glow(340, ywin, 107)
    oval(340, ywin, 40, 40, '#fdb44c', timber, 11)
    oval(340, ywin, 34, 34, radial(340, ywin, 34, '#fffed2', '#ffad3f'), '#ffc16d', 3)
    line(340, ywin - 34, 340, ywin + 34, timber, 4)
    line(306, ywin, 374, ywin, timber, 4)
    for (const x of [161, 340, 519]) windowpane(x, 347, 88, 111)
    // Balcony and scalloped trim.
    wood(41, 437, 599, 13)
    for (let x = 64; x < 625; x += 24) {
      wood(x, 435, 9, 60)
      oval(x + 4, 465, 8, 14, '#4e2725')
    }
    wood(19, 488, 642, 21)
    snow(20, 486, 659, 486, 10)
    for (let j = 0; j < 3; j++) garland(58 + 188 * j, 440, 58 + 188 * (j + 1), 440, 29, 22)
    for (const x of [139, 535]) windowpane(x, 595, 125, 119, false, title)
    if ([0, 2, 3, 5].includes(v)) {
      for (const sx of [139, 535]) {
        for (let j = 0; j < 6; j++) {
          const x = sx - 84 + 28 * j
          shape(
            `M${x + 4} 578h23l1 28q-14 19 -28 0Z`,
            j % 2 === 0 ? '#fbe0ac' : v === 2 ? '#225e5c' : '#b2232e',
            timber,
            1.6,
          )
        }
        snow(sx - 79, 578, sx + 80, 578, 9, false)
      }
    }
    door(338, 578, 114, 190, variant === 6)
    wood(245, 753, 188, 26)
    snow(239, 754, 432, 754, 10, false)
    box(227, 508, 228, 63, '#103439', 12, '#2c1724', 6)
    box(232, 513, 218, 53, '#0000', 9, '#e8b060', 2.5)
    inscription(title, 341, 543, 198, 32, '#ffedbc')
    for (const s of [-1, 1]) {
      const x = 340 + s * 310
      const roof = `M340 ${peak} L${x} ${eave + 27}`
      road(roof, '#221a28', 49)
      road(roof, '#723927', 34)
      road(roof, '#b16537', 4)
      snow(340, peak - 14, x, eave + 12, 30)
      for (let i = 0; i < 17; i++) {
        const u = (i + 0.5) / 17
        bulb(
          340 + s * 310 * u,
          peak + 35 + (eave + 24 - peak) * u,
          5,
          i % 4 === 1 ? '#ff8458' : '#ffda6b',
          i % 6 === 3,
        )
      }
      garland(340 + s * 90, 525, 340 + s * 287, 520, 19, 22)
      for (let j = 0; j < 6; j++) bulb(340 + s * (92 + j * 37), 538 + 13 * sin((PI * j) / 5), 3.7)
    }
    bow(340, peak + 17, 0.6)
    snow(41, 779, 633, 779, 18, false)
  }
  function tower() {
    box(61, 486, 228, 506, lin(60, 0, 289, 0, '#392c3a', '#976148', '#6d4240', '#482837'), 3, edge, 7)
    for (let j = 500; j < 990; j += 25) {
      for (let k = 64; k < 262; k += 44)
        box(k + range(-2, 2), j, 39, 22, r() > 0.5 ? '#ffe3ca28' : '#2b19252f', 3)
    }
    door(176, 806, 103, 177)
    for (const x of [68, 260]) wood(x, 451, 23, 528)
    wood(48, 722, 254, 28)
    snow(48, 722, 302, 722, 14)
    windowpane(175, 575, 70, 102)
    shape('M45 307H305V535H45Z', shade(301, 536, '#221e2a', '#833634', '#65252c'), edge, 5)
    for (const x of [48, 283]) wood(x, 309, 19, 224)
    for (let j = 0; j < 2; j++) garland(41 + 134 * j, 511, 175 + 134 * j, 511, 28, 23)
    wood(27, 522, 296, 21)
    snow(21, 521, 330, 521, 16)
    glow(175, 408, 143)
    oval(175, 408, 97, 97, gold(78, 272), edge, 8)
    oval(175, 408, 86, 86, radial(175, 408, 86, '#fffdd5', '#ffda79', '#ef9743'), timber, 5)
    for (let j = 0; j < 60; j++) {
      const a = (j * tau) / 60
      line(
        175 + cos(a) * 81,
        408 + sin(a) * 81,
        175 + cos(a) * (j % 5 === 0 ? 67 : 77),
        408 + sin(a) * (j % 5 === 0 ? 67 : 77),
        timber,
        j % 5 === 0 ? 4.5 : 1.5,
      )
    }
    line(175, 408, 138, 384, edge, 8)
    line(175, 408, 226, 368, edge, 6)
    ball(175, 408, 8, 1)
    box(64, 232, 222, 72, '#3f2930')
    for (const x of [104, 175, 246]) windowpane(x, 237, 35, 46, false)
    for (const y of [225, 297]) {
      wood(31, y, 288, 22)
      snow(26, y, 324, y, 14)
      for (let i = 0; i < 14; i++) bulb(37 + 22 * i, y + 26, 4)
    }
    shape(
      'M28 227Q144 130 172 37H178Q212 131 321 227Z',
      lin(31, 0, 317, 0, '#294560', '#4c7c93', '#182842', '#121e31'),
      edge,
      7,
    )
    for (const s of [-1, 1]) {
      const curve = `M175 42Q${175 + 34 * s} 131 ${175 + 146 * s} 224`
      road(curve, '#80a6c2', 17)
      road(curve, '#c6edff', 10)
      for (let j = 1; j < 10; j++) {
        const t = j * 0.1
        bulb(175 + s * (62 * t + 73 * t * t), 48 + t * 178, 3.3)
      }
    }
    line(175, 12, 175, 52, '#b58141', 7)
    ball(175, 20, 12, 1)
    glow(175, 20, 34)
    spark(175, 18, 17)
  }
  function lantern(x: number, y: number, S: number) {
    at(
      x,
      y,
      0,
      () => {
        glow(0, 4, 92, '#ffce6bdb', '#ff911d68')
        oval(0, -75, 11, 13, '#0000', edge, 6)
        shape('M-56 -41L-15 -69H15L56 -41Z', gold(-56, 56), timber, 5)
        shape(
          'M-45 -35L-37 48H37L45 -35Z',
          shade(-40, 50, '#dc5e15', '#ffd448', '#fff4bc', '#ffb139'),
          edge,
          5,
        )
        shape('M-37 41L-42 -29H-22L-18 41Z', '#ff9824ab')
        for (const s of [-1, 1]) {
          line(s * 45, -37, s * 37, 48, edge, 5)
          line(s * 24, -37, s * 18, 48, '#71401a', 4)
          line(s * 21, -37, s * 16, 48, '#f9c869', 1.3)
        }
        box(-10, 9, 20, 33, '#fff4d1', 4)
        shape('M0 12 C-14 13 -8 -8 1 -19 Q1 -10 7 -4 Q12 12 0 12', '#fffdec')
        for (const Y of [-41, 46]) box(-52, Y, 104, 9, gold(-52, 52), 3, edge, 3)
        box(-43, 55, 86, 9, '#2c1820', 4, '#c48440', 2)
        glow(0, -1, 84, '#fffedeae', '#ffc55060')
        snow(-51, -43, 49, -43, 8, false)
      },
      S,
    )
  }
  function lamp() {
    box(76, 128, 28, 558, lin(76, 0, 104, 0, '#351929', '#d2bca7', '#ffffeb', '#afa69e', '#2e2632'), 6)
    for (let y = 207; y < 642; y += 43) {
      shape(`M76 ${y} l28 -13 v20 l-28 13Z`, lin(76, 0, 104, 0, '#5d1027', '#de2134', '#a30a26'))
      line(77, y + 23, 104, y + 10, '#b67835', 2)
    }
    box(68, 639, 44, 45, gold(68, 112), 8, edge, 3)
    box(50, 683, 80, 25, '#1c2631', 8, '#675047', 3)
    lantern(90, 97, 1.02)
    garland(55, 188, 117, 179, 9, 38)
    bow(88, 197, 0.54, 0.09)
    snow(50, 707, 130, 707, 10, false)
  }
  function arch() {
    for (const s of [-1, 1]) {
      at(
        s > 0 ? 0 : 1200,
        0,
        0,
        () => {
          wood(23, 100, 114, 884)
          for (const y of [120, 295, 740, 886]) {
            box(15, y, 130, 38, shade(y, y + 38, '#46606a', '#18202e', '#262832'), 5, '#180f19', 3)
            for (const x of [31, 128]) ball(x, y + 18, 7, 1)
          }
          const beam = 'M88 416 Q161 186 391 92'
          road(beam, edge, 72)
          road(beam, '#643727', 61)
          road(beam, '#ac7046', 4)
          road('M101 407 Q171 205 391 106', '#341c20', 5)
          line(105, 144, 206, 225, timber, 42)
          wood(9, 878, 142, 104)
          snow(12, 882, 145, 882, 18)
          snow(11, 983, 145, 983, 16, false)
          for (let j = 0; j < 5; j++) {
            garland(28, 315 + j * 119, 123, 376 + j * 119, 8, 58)
            ball(119, 375 + j * 119, 15, j)
          }
          for (let k = 0; k < 9; k++) twig(89, 963, range(-2.1, -0.45), range(96, 173), k % 2 === 0)
        },
        s,
        1,
      )
    }
    wood(14, 31, 1172, 99)
    snow(21, 33, 1176, 33, 39)
    garland(39, 95, 579, 92, 58, 86)
    garland(578, 91, 1119, 124, 47, 84)
    for (let j = 0; j <= 28; j++) {
      const t = j / 28
      bulb(
        42 + t * 1116,
        127 + 56 * abs(sin(t * tau)),
        range(5, 10),
        j % 5 === 0 ? '#ff7544' : '#ffca5a',
        j % 5 === 4,
      )
    }
    for (const x of [66, 558, 1088]) bow(x, 120, 0.89, -0.03)
    road('M120 295Q130 205 207 206H235Q253 208 246 224Q238 236 228 223', '#171520', 14)
    road('M123 291Q137 211 202 211H228', '#85603f', 3)
    for (let y = 223; y < 319; y += 13) oval(217, y, 7, 11, '#0000', edge, 5)
    lantern(217, 430, 1.34)
    for (const x of [161, 273]) line(x, 501, x, 545, '#452b22', 4)
    box(122, 532, 190, 45, '#153039', 8, '#e4ae56', 4)
    box(127, 537, 180, 35, '#0000', 6, '#805c38', 2)
    for (const x of [137, 297]) ball(x, 555, 4, 1)
    for (let j = 0; j < 18; j++) twig(125, 329, range(2.4, 5.8), range(74, 128), r() < 0.18)
    bow(138, 321, 1.17, -0.26)
    for (let j = 0; j < 6; j++) {
      const x = 900 + j * 47,
        y = 142 + range(32, 161),
        R = range(12, 27)
      line(x, 136, x, y, '#f5c884', 1.6)
      ball(x, y, R, j)
    }
  }
  function cocoa() {
    box(60, 229, 720, 454, '#52282d', 3)
    box(98, 257, 644, 258, shade(257, 515, '#391c20', '#a3401d', '#e79236', '#8f3918'))
    for (let y = 258; y < 513; y += 24) line(99, y, 740, y, '#461c2664', 3)
    for (let x = 145; x < 630; x += 75) {
      const y = 411 + range(-8, 7)
      box(x, y - 29, 46, 56, shade(y - 29, y + 27, '#9a5130', '#e4a942', '#cc6c3e'), 8, timber, 4)
      box(x - 1, y - 33, 48, 12, gold(x, x + 46), 3)
      box(x + 4, y - 13, 38, 22, '#ffe7af', 5)
      inscription('❄', x + 23, y - 1, 29, 19, '#803138')
    }
    wood(95, 442, 645, 14)
    glow(179, 380, 183)
    lantern(168, 365, 0.7)
    lantern(666, 365, 0.7)
    for (const x of [54, 739]) wood(x, 236, 48, 438)
    for (let x = 55; x < 774; x += 36) wood(x, 504, 36, 165)
    wood(29, 496, 782, 33)
    snow(38, 509, 809, 509, 13)
    shape('M27 210L167 41H673L813 210Z', '#6a2c31', edge, 7)
    for (let j = 0; j < 11; j++) {
      const x = 167 + (506 / 11) * j,
        X = 27 + (786 / 11) * j
      const col = j % 2 === 1 ? ['#962638', '#d42936'] : ['#b77c60', '#fff3c8']
      shape(`M${x} 40h46L${X + 71.5} 210v19q-35 45 -71.5 0Z`, shade(41, 248, ...col))
    }
    snow(164, 45, 676, 45, 30)
    snow(30, 207, 806, 207, 20)
    for (let j = 0; j < 19; j++) bulb(48 + 41 * j, 244, 5.8)
    box(193, 77, 454, 104, '#0d3538', 16, '#543128', 8)
    box(202, 86, 436, 86, '#0000', 12, '#f2c16b', 3)
    inscription('HOT COCOA', 420, 134, 396, 57, '#ffeab8')
    garland(76, 514, 381, 514, 76, 43)
    garland(385, 514, 721, 509, 77, 43)
    bow(387, 524, 0.74)
    box(587, 476, 146, 181, '#203140', 16, '#151723', 6)
    box(605, 514, 108, 110, shade(514, 624, '#712920', '#f47321', '#ffff9e'), 19, '#ad6330', 9)
    for (let k = 0; k < 4; k++) line(626 + 22 * k, 514, 626 + 22 * k, 624, edge, 7)
    glow(665, 573, 144)
    snow(45, 676, 784, 676, 20, false)
  }
  function bell() {
    oval(180, 59, 42, 49, '#0000', '#8c5729', 16)
    oval(180, 59, 43, 49, '#0000', '#fbe398', 6)
    shape(
      'M28 345 Q77 317 74 228 Q74 114 158 104 L160 85H200L202 104 Q286 114 286 228 Q283 317 332 345 L337 374H23Z',
      gold(26, 336),
      '#5a291a',
      6,
    )
    oval(180, 375, 161, 31, '#4d261a', '#e8a449', 9)
    oval(180, 376, 151, 22, '#351b21', '#fdd972', 3)
    ball(180, 394, 38, 1)
    for (const y of [178, 187, 272, 284, 333]) {
      const R = y < 270 ? 95 : y < 300 ? 111 : 138
      const arc = `M${180 - R} ${y} q${R} -28 ${2 * R} 0`
      road(arc, '#7a3a1c', 5)
      road(arc, '#fee698', 2)
    }
    for (let j = -2; j <= 2; j++) {
      const x = 180 + 42 * j,
        y = 220 + j * j * 2
      inscription('❄', x, y, 38, 39, '#904a29')
      inscription('❄', x, y - 2, 38, 39, '#ffe297')
    }
    for (let k = 0; k < 12; k++) twig(180, 99, range(-PI, 0), range(68, 101), r() < 0.33)
    bow(180, 84, 1.08)
    spark(126, 160, 22)
    glow(126, 160, 49)
  }
  function chime() {
    const accent = ['#adeeff', '#edfaff', '#89ffd0', '#d0baff'][variant % 4]
    line(55, 12, 55, 105, '#e1b663', 7)
    ball(55, 16, 12, 1)
    shape(
      'M10 95L55 58L100 95V447L55 492L10 447Z',
      lin(11, 0, 100, 0, '#c3fcffcc', '#5482c9af', accent + 'bf', '#4b95d0cc', '#edffffef'),
      '#dbffff',
      4,
    )
    shape('M10 95L55 58L100 95L55 122Z', accent + '98', '#fff9', 2)
    shape('M10 447L55 412L100 447L55 492Z', '#a9d5ffc5', '#ffffffaf', 2)
    line(55, 122, 55, 413, '#d4fffd', 3)
    line(19, 111, 19, 437, '#ffffffd7', 3)
    glow(55, 153, 54, accent + 'bd', '#acffc433')
    for (let i = 0; i < 47; i++)
      oval(range(20, 90), range(126, 423), range(0.5, 2.8), range(0.6, 2.9), '#fff8')
    inscription('❄', 56, 177, 68, 72, '#fff')
    box(8, 99, 94, 14, gold(8, 102), 3)
    box(8, 432, 94, 12, gold(8, 102), 3)
    spark(19, 309, 24, '#fff')
  }
  function fountain() {
    const ice = lin(30, 0, 660, 0, '#5585a9', '#bbedf7', '#5f91b5', '#4883a3', '#95c1da', '#315b86')
    oval(350, 396, 328, 91, ice, '#4b6e92', 5)
    oval(350, 357, 328, 91, radial(350, 327, 336, '#9df4fb', '#539bc1', '#1e577e'), '#c4f4ff', 13)
    oval(350, 383, 212, 27, '#15395579')
    function spray(x: number, y: number, R: number) {
      for (let j = 0; j < 12; j++) {
        const a = range(-1, 1),
          z = range(0, 1)
        const rim = x + a * R
        const arc = `M${x} ${y}Q${x + a * 0.64 * R} ${y - z * R * 0.54} ${rim} ${y + R * 0.36}`
        road(arc, '#548fafbd', 8)
        road(arc, '#d8fbffcf', 3)
        ball(rim, y + R * 0.36, 3, 1)
      }
    }
    spray(350, 261, 232)
    shape('M246 366 Q327 322 303 227 H397 Q373 322 454 366 Q360 401 246 366', ice, '#729fc1', 5)
    shape('M108 194 Q160 301 350 290 Q540 301 592 194Z', ice, '#7ab8da', 5)
    oval(350, 198, 243, 44, '#5993bd', '#c5f1ff', 8)
    shape('M292 207 Q335 185 323 84H377 Q365 185 408 207Z', ice, '#a2dbea', 4)
    spray(350, 131, 136)
    ball(350, 77, 45, 2)
    glow(350, 74, 74, '#bfffea', '#4eebff4f')
    spark(350, 63, 55, '#fff')
    for (let j = 0; j < 36; j++) {
      const a = (PI * j) / 35,
        x = 350 + 239 * cos(a),
        y = 199 + 44 * sin(a)
      const len = range(19, 105)
      shape(
        `M${x - 9} ${y}l9 ${len}l9 ${-len}Z`,
        shade(y, y + len, '#95cfea', '#c6f6ffcf', '#84bfd8a8'),
        '#dbf7ff95',
        2,
      )
      oval(x, y, 17, 8, '#d7f1ff')
      if (j % 3 === 0) bulb(x, y + 10, 6, '#94eafe')
    }
    for (let j = 0; j < 48; j++) {
      const a = (PI * j) / 47,
        x = 350 + 323 * cos(a),
        y = 360 + 92 * sin(a)
      oval(x, y, 18, 10, '#d0e8fb')
      if (j % 3 === 1) bulb(x, y + 7, 5, '#ffde84')
    }
  }
  function lever() {
    wood(43, 215, 154, 170)
    snow(31, 381, 209, 381, 17, false)
    box(32, 197, 176, 155, gold(32, 208), 19, '#3e2226', 5)
    box(49, 212, 142, 123, '#14313c', 11, '#693b2a', 4)
    inscription('✦', 120, 289, 86, 83, '#f8cf74')
    for (const x of [60, 180]) for (const y of [222, 323]) ball(x, y, 5, 1)
    at(120, 207, 0.36, () => {
      box(-15, -158, 30, 159, gold(-15, 15), 5, '#70381b', 4)
      box(-32, -195, 64, 132, '#fff0ba', 17, '#633a28', 4)
      for (let y = -136; y <= -82; y += 35) shape(`M-31 ${y}l62 -30v-19l-62 30Z`, '#cf1329')
      for (const y of [-195, -75]) box(-35, y, 70, 18, gold(-35, 35), 6, '#87452a', 2)
    })
    ball(120, 207, 23, 1)
    snow(32, 201, 91, 201, 11, false)
  }
  function person() {
    const v = variant % 6,
      baker = v === 0,
      child = v === 3
    const [dark, light, scarf] = [
      ['#a4b5ba', '#fffbe6', '#be2430'],
      ['#092d36', '#167e76', '#ffbe4a'],
      ['#611329', '#ea3c45', '#ffddd2'],
      ['#a54826', '#ffb345', '#ba1c3a'],
      ['#342538', '#9b4263', '#a6e5d0'],
      ['#26344a', '#4f96bb', '#c4f1f7'],
    ][v]
    const skin = ['#efb088', '#aa5e3b', '#ed956c', '#ed9d76', '#b36843', '#cc8055'][v]
    const yellow = '#f3c678',
      cream = '#fff3dc'
    const fur = shade(56, 115, cream, '#ddcfc2', '#aa9f9f')
    for (const sign of [-1, 1]) {
      at(120 + sign * 31, 349, sign * (0.07 + (variant % 2) * 0.12), () => {
        box(-19, 0, 38, 80, '#172338', 12)
        box(-24, 47, 48, 23, cream, 8)
        box(-23, 63, 46, 47, shade(63, 110, '#6b3e2f', edge), 8)
        oval(sign * 12, 100, 32, 14, timber)
        line(-21, 111, sign === 1 ? 42 : 25, 111, edge, 5)
      })
    }
    for (const sign of [-1, 1]) {
      at(120 + sign * 52, 228, sign * (v === 4 && sign === -1 ? 2.28 : child ? 1 : 0.32), () => {
        box(-22, -16, 44, 106, lin(-22, 0, 22, 0, dark, light, dark), 19)
        box(-24, 68, 48, 21, cream, 7)
        oval(0, 103, 21, 28, scarf, edge, 1.5)
        oval(-sign * 17, 96, 10, 13, scarf)
      })
    }
    shape(
      'M81 204Q46 211 42 366Q117 397 198 366Q194 213 157 204Z',
      lin(43, 0, 197, 0, dark, light, dark),
      dark,
      2,
    )
    road('M47 361Q116 387 193 361', cream, 15)
    if (baker || v === 4) shape('M81 226L90 299L74 355Q126 368 168 355L150 299L157 226Z', cream)
    for (let j = 0; j < 4; j++) ball(117, 251 + 27 * j, 6, 1)
    if (v === 2 || v === 4) oval(120, 156, 85, 86, '#54282a')
    oval(120, 141, 85, 75, '#41212b')
    for (const sign of [-1, 1]) oval(120 + sign * 76, 164, 13, 19, skin)
    oval(120, 155, 77, 65, radial(100, 132, 91, '#ffca98', skin, '#703733'))
    for (const sign of [-1, 1]) {
      oval(120 + sign * 31, 155, 7, 9, '#221920')
      oval(118 + sign * 31, 152, 2.3, 2.3, '#fffded')
      oval(120 + sign * 47, 175, 13, 8, '#d844437e')
      road(`M${111 + sign * 31} 138q9 -6 18 0`, timber, 4)
    }
    oval(120, 170, 8, 5.8, '#d57151')
    road('M107 185 Q120 198 134 185', '#722f32', 3.4)
    if (baker) {
      for (let j = 0; j < 4; j++) oval(58 + 42 * j, 63 - 14 * sin((j * PI) / 3), 39, 39, cream)
      box(40, 66, 160, 51, fur, 12)
      for (const sign of [-1, 1]) oval(120 + sign * 13, 183, 18, 7, timber, undefined, 1, -sign * 0.36)
    } else {
      shape('M34 105 C36 4 204 4 206 105Z', lin(45, 0, 205, 0, dark, light, dark))
      for (let i = -5; i <= 5; i++) {
        const a = i * 0.17
        road(`M${120 + 39 * a} 44Q${120 + 86 * a} 55 ${120 + 89 * a} 104`, '#fff8db32', 4)
      }
      oval(120, 29, 25, 24, cream)
      box(30, 85, 180, 38, fur, 18)
      inscription('❄', 120, 71, 35, 36, yellow)
    }
    box(143, 219, 32, 91, scarf, 9)
    for (let i = 0; i < 3; i++) line(144, 270 + i * 11, 174, 270 + i * 11, yellow, 4)
    road('M63 204Q115 240 177 204', dark, 32)
    road('M61 204Q116 235 179 204', scarf, 27)
    for (let i = 0; i < 5; i++)
      line(
        76 + 21 * i,
        201 + 9 * sin((i * PI) / 4),
        68 + 21 * i,
        220 + 9 * sin((i * PI) / 4),
        '#fffdde99',
        4,
      )
    if (baker) {
      box(11, 302, 218, 14, '#55343b', 6, '#f2bf78', 2)
      for (const x of [48, 115, 184]) {
        oval(x, 287, 33, 17, shade(270, 309, '#ffd781', '#b25023'))
        for (let j = 0; j < 3; j++) line(x - 14 + 12 * j, 277, x - 10 + 12 * j, 288, '#8e3b17', 4)
      }
    }
  }
  function dog() {
    for (const x of [119, 140, 211, 241]) {
      const off = sin(variant + x) * 21
      line(x, 148, x + off, 197, '#813b24', 23)
      oval(x + off - 5, 200, 17, 10, '#edcca1')
    }
    road('M243 132 Q334 133 316 40', '#bd6e35', 31)
    road('M312 81 Q328 61 316 40', '#ffe3b2', 30)
    oval(186, 126, 95, 51, shade(79, 180, '#f2a65c', '#a04721'))
    oval(127, 141, 38, 46, '#ffe3b2')
    oval(96, 91, 65, 62, shade(29, 148, '#f3b05b', '#a14824'))
    oval(43, 111, 36, 23, '#ffe0b0')
    oval(23, 99, 14, 10, '#24222b')
    oval(78, 81, 7, 10, edge)
    oval(76, 77, 2, 2, '#fff')
    oval(137, 80, 28, 60, '#622d24', undefined, 1, -0.47)
    road('M93 149Q143 148 155 109', '#b2182b', 15)
    ball(111, 156, 10, 1)
    bow(155, 116, 0.37, -0.48)
  }
  function santa() {
    const red = shade(156, 328, '#f32e33', '#991526', '#4a131d')
    const cream = '#ffebc5'
    // Runners and golden, curled front of the sleigh.
    road('M1081 319C1023 301 1020 389 1093 382H1582', gold(1090, 1540), 13)
    for (const x of [1182, 1451]) line(x, 291, x - 26, 380, '#e5ae52', 16)
    oval(1445, 185, 109, 109, shade(61, 269, '#f53a37', '#6d1429'))
    shape('M1421 106L1379 24L1506 9L1460 92Z', red)
    bow(1444, 90, 0.85)
    for (let j = 0; j < 3; j++) {
      const x = 1302 + j * 82,
        y = 140 - j * 19
      box(x, y, 87, 119, ['#0b6964', '#9a1a27', '#2c6751'][j], 7)
      box(x + 32, y, 16, 119, '#efac47')
      box(x, y + 32, 87, 16, '#edb34a')
    }
    oval(1246, 200, 87, 103, red)
    oval(1232, 103, 58, 62, shade(41, 162, '#ffd9a2', '#c96944'))
    shape('M1172 133 Q1161 229 1233 220 Q1295 216 1280 110 Q1230 157 1172 133', cream)
    oval(1187, 125, 19, 13, '#d76747')
    oval(1202, 109, 6, 7, edge)
    shape('M1178 73Q1258 -42 1326 63Q1284 43 1282 83Z', red)
    oval(1325, 63, 18, 18, cream)
    line(1171, 76, 1284, 78, cream, 28)
    road('M1234 181L1150 147L1117 97', '#bf1827', 39)
    line(1101, 113, 1136, 95, cream, 13)
    oval(1108, 82, 18, 26, '#0f463b')
    shape(
      'M1087 194Q1113 264 1281 255Q1453 255 1574 158Q1548 321 1415 336H1202Q1108 330 1087 194',
      red,
      '#f9c66f',
      13,
    )
    for (const x of [1208, 1285, 1362, 1439]) inscription('❄', x, 292, 55, 57, '#ffd989')
    for (let j = 0; j < 4; j++) {
      const x = 181 + 253 * j,
        y = 142 + j * 28
      road(`M${x - 27} ${y - 14} Q${x + 154} ${y + 46} ${x + 259} ${y + 22}`, '#ffd079', 6)
      at(x, y, 0, () => {
        for (const sign of [-1, 1]) {
          for (let i = 0; i < 2; i++) {
            const phase = sin(j + variant + PI * i),
              a = sign * 58,
              b = sign * (82 + phase * 47),
              dy = 68 + phase * 34
            road(`M${a} 21 L${b} ${dy} L${b + sign * 34} ${dy + 5}`, '#7a3e2a', 14)
            line(b + sign * 31, dy + 3, b + sign * 39, dy + 10, edge, 12)
          }
        }
        oval(8, 6, 92, 42, shade(-43, 55, '#c77c3d', '#753228'))
        line(83, 0, 110, -21, cream, 17)
        line(-62, 8, -89, -57, '#964d29', 57)
        oval(-103, -66, 43, 29, shade(-94, -37, '#bd7a43', '#88402c'))
        oval(-139, -62, 12, 10, j === 0 ? '#fa3427' : edge)
        if (j === 0) glow(-139, -64, 41, '#ff7752cc')
        oval(-102, -72, 5, 5, edge)
        oval(-65, -90, 20, 9, '#dfac77', undefined, 1, -0.44)
        for (const a of [-91, -110]) {
          road(`M${a} -87 q-9 -31 30 -44 M${a + 6} -103l-2 -21 M${a + 8} -114l26 1`, '#e6b572', 6)
        }
        line(-104, -13, -64, -42, '#a51124', 12)
        ball(-98, -8, 11, 1)
        line(-25, -31, -25, 39, '#bb1728', 17)
        line(-19, -30, -19, 39, '#f7c65b', 3)
      })
    }
  }
  function mug() {
    road('M252 90C391 42 356 227 253 205', timber, 42)
    road('M252 90C391 42 356 227 253 205', gold(240, 363), 33)
    shape(
      'M20 69L37 237C46 303 240 303 254 237L272 69Z',
      lin(20, 0, 277, 0, '#66212c', '#e53936', '#b00b26', '#620e25', '#e83432'),
      timber,
      5,
    )
    road('M39 227 Q151 280 253 227', '#fac365', 8)
    oval(146, 66, 129, 42, '#ffda83', '#8c4726', 4)
    oval(146, 66, 118, 34, shade(32, 99, '#301c27', '#8a4326'))
    for (let i = 0; i < 7; i++) {
      const x = range(71, 210),
        y = range(40, 67)
      at(x, y, range(-0.5, 0.5), () =>
        box(-13, -17, 32, 35, shade(-17, 16, '#fff8e0', '#ffc38e'), 7, '#a15330', 1.6),
      )
    }
    inscription('❄', 144, 177, 117, 130, '#ffdf95')
    for (const x of [57, 230]) inscription('❄', x, 168, 37, 42, '#edb45b')
    road('M44 106L52 201', '#ff8776aa', 5)
  }
  function sled() {
    for (const y of [186, 223]) {
      road(`M22 ${y - 54}Q8 ${y} 96 ${y}H511`, timber, 23)
      road(`M22 ${y - 54}Q8 ${y} 96 ${y}H511`, gold(13, 520), 16)
      for (const x of [142, 400]) line(x, y - 88, x - 40, y - 3, '#80351f', 21)
    }
    wood(57, 110, 453, 32)
    wood(76, 142, 455, 32)
    for (const x of [114, 463]) ball(x, 154, 7, 1)
    for (let j = 0; j < 3; j++) {
      const x = 91 + j * 130,
        H = 89 + 25 * sin(j * 2)
      box(x, 130 - H, 126, H, shade(130 - H, 130, ['#af1528', '#137766', '#ce8635'][j], '#461e2c'), 5)
      box(x + 50, 130 - H, 24, H, '#ffd573')
      box(x, 139 - H, 126, 15, '#ffdc80')
      bow(x + 64, 134 - H, 0.39)
    }
  }
  switch (kind) {
    case 'mug':
      mug()
      break
    case 'sled':
      sled()
      break
    case 'spruce':
      christmasTree(true)
      break
    case 'pine':
      christmasTree(false)
      break
    case 'chalet':
      chalet()
      break
    case 'tower':
      tower()
      break
    case 'lamp':
      lamp()
      break
    case 'arch':
      arch()
      break
    case 'cocoa':
      cocoa()
      break
    case 'bell':
      bell()
      break
    case 'chime':
      chime()
      break
    case 'lever':
      lever()
      break
    case 'fountain':
      fountain()
      break
    case 'person':
      person()
      break
    case 'santa':
      santa()
      break
    case 'dog':
      dog()
      break
  }
  cache.set(id, canvas)
  return canvas
}

/** Release cached illustration buffers after the last software view unmounts. */
export function releasePaint() {
  cache.clear()
}
