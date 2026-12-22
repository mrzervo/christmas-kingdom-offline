import { design, featured, printPhoto } from './memories.ts'
import { clusters, letter } from './url.ts'
import { seed } from './layout.ts'
import { tr } from './i18n.ts'
const decorationOptions = {
  stock: ['Matching', 'Cranberry', 'Pine', 'Sapphire', 'Plum', 'Mocha'],
  wax: ['Matching', 'Carmine', 'Gold', 'Blue', 'Green', 'Rose'],
  emblem: ['Initial', 'Snowflake', 'Fir tree', 'Reindeer', 'Santa', 'Heart', 'Crown', 'Star'],
  inkTone: ['Matching', 'Sepia', 'Forest', 'Midnight', 'Berry'],
  hand: ['Classic', 'Calligraphy', 'Italic', 'Modern'],
  trim: ['Gilded', 'Filigree', 'Starlight', 'Minimal'],
  sealStamp: ['Star', 'Fir tree', 'Reindeer', 'Heart', 'Snowflake', 'Crown'],
}

const colours = {
    keepsake: ['#8d152c', '#c6923f', '#fff2d3', '#163e34', '#4f2c23', '#f3c46e'],
    royal: ['#671124', '#bd8a28', '#fffae9', '#812032', '#482321', '#f5cf76'],
    winter: ['#214673', '#648fad', '#f0fbff', '#173d69', '#163355', '#d0f6ff'],
    aurora: ['#132249', '#91713d', '#ebf2fa', '#253061', '#12234c', '#f6d592'],
    ginger: ['#9d3717', '#b84c32', '#fff3d8', '#78251c', '#4f2511', '#ffe7a4'],
    victorian: ['#183932', '#967037', '#f1ddb7', '#402b24', '#362218', '#ffd498'],
    ivory: ['#ece4d4', '#a38a59', '#fffefb', '#595043', '#514037', '#745327'],
    fireside: ['#244d39', '#bc7439', '#ffe3b8', '#963d21', '#522e1f', '#ffca72'],
  },
  font = (a, e = false) => (e ? 'italic 500 ' : '600 ') + a + 'px "Cormorant Garamond",Georgia,serif'
function wave(a, e, t, i, s, o, c) {
  a.beginPath()
  for (let h = 0; h <= 300; h++) {
    const f = (h * Math.PI) / 150,
      d = i + s * Math.sin(f * o)
    a.lineTo(e + d * Math.sin(f), t + d * Math.cos(f))
  }
  ;(a.closePath(), (a.fillStyle = c), a.fill())
}
function disc(a, e, t, i, s) {
  ;((a.fillStyle = s), a.beginPath(), a.arc(e, t, i, 0, Math.PI * 2), a.fill())
}
function line(a, e, t, i, s, o, c = 1) {
  ;(a.beginPath(), a.moveTo(e, t), a.lineTo(i, s), (a.strokeStyle = o), (a.lineWidth = c), a.stroke())
}
function star(a, e, t, i, s, o = 4) {
  a.beginPath()
  for (let c = 0; c < 2 * o; c++) {
    const h = (c * Math.PI) / o,
      f = i * (c % 2 ? 0.306 : 1)
    a.lineTo(e + Math.sin(h) * f, t - Math.cos(h) * f)
  }
  ;(a.closePath(), (a.fillStyle = s), a.fill())
}
function inscription(a, e, t, i, s, o, c, h = false) {
  ;((a.font = font(s, h)), (a.fillStyle = o), (a.textAlign = 'center'), a.fillText(e, t, i, c))
}
function stock(a, e, t, i, s, o) {
  const c = a.createRadialGradient(e * 0.43, t * 0.36, e * 0.1, e * 0.5, t * 0.5, t * 0.86)
  ;(c.addColorStop(0, i),
    c.addColorStop(0.64, i),
    c.addColorStop(1, s),
    (a.fillStyle = c),
    a.fillRect(0, 0, e, t))
  const h = seed(724)
  a.save()
  for (let f = 0; f < 23e3; f++)
    ((a.globalAlpha = h() * o),
      (a.fillStyle = f % 2 ? '#fffef5' : '#190e08'),
      a.fillRect(h() * e, h() * t, 0.8 + h() * 3, 0.3 + h() * 1.8))
  a.restore()
}
function sprig(a, e, t, i, s, o = false) {
  ;(a.save(), a.translate(e, t), a.scale(s, s), a.rotate(i))
  const c = seed(4514)
  for (let h = 0; h < 5; h++) {
    ;(a.save(),
      a.rotate(-0.62 + h * 0.305),
      a.scale(h === 2 ? 1 : 0.75, 0.96),
      line(a, 0, 0, 0, -161, '#905426', 3))
    for (let f = 0; f < 35; f++) {
      const d = -(f * 4 + 5)
      for (const p of [-1, 1])
        line(
          a,
          0,
          d,
          p * (11 + c() * 16) * (1 - f / 48),
          d - 15 - c() * 28,
          o ? ['#6188aa', '#91bdd8', '#356695'][f % 3] : ['#164838', '#356052', '#799061'][f % 3],
          1.8 + c() * 1.6,
        )
    }
    a.restore()
  }
  for (let h = 0; h < 11; h++) {
    const f = (c() - 0.5) * 93,
      d = -c() * 88
    ;(disc(a, f, d, 9, o ? '#6a9ebc' : '#9c162b'),
      disc(a, f - 2, d - 3, 5, o ? '#bedaf1' : '#db3443'),
      disc(a, f - 4, d - 5, 1.9, '#ffe9bb'))
  }
  a.restore()
}
function village(a, e, t, i, s, o, c) {
  ;(a.save(), a.translate(e, t), a.scale(i, i))
  const h = seed(322)
  for (let f = 0; f < 27; f++) {
    const d = f * 30 - 390,
      p = 22 + h() * 63
    if (f % 4 === 0 || f === 11 || f === 15) {
      for (let v = 0; v < 4; v++)
        (a.beginPath(),
          a.moveTo(d - 19 + v * 2, -v * 19),
          a.lineTo(d, -p * 0.7 - v * 19),
          a.lineTo(d + 19 - v * 2, -v * 19),
          a.closePath(),
          (a.fillStyle = s),
          a.fill())
      continue
    }
    const g = f === 13 ? 113 : p * 0.68
    ;((a.fillStyle = s),
      a.fillRect(d - 16, -g, 32, g),
      a.beginPath(),
      a.moveTo(d - 23, -g + 3),
      a.lineTo(d, -g - (f === 13 ? 65 : 20)),
      a.lineTo(d + 23, -g + 3),
      a.fill(),
      line(a, d - 21, -g, d, -g - (f === 13 ? 65 : 20), c, 4))
    for (let v = 0; v < Math.floor(g / 17); v++)
      for (let y = -1; y <= 1; y++)
        h() > 0.26 && ((a.fillStyle = o), a.fillRect(d + 8 * y - 2, -11 - 16 * v, 4, 8))
    f === 13 &&
      (disc(a, d, -g + 16, 12, c),
      line(a, d, -g + 16, d + 4, -g + 10, s, 2),
      line(a, d, -g + 16, d - 7, -g + 16, s, 2),
      star(a, d, -g - 72, 13, o))
  }
  for (let f = 0; f < 46; f++) star(a, h() * 780 - 390, -58 - h() * 108, h() * 5 + 1, o)
  a.restore()
}
const envelopeColours = ['', '#971f39', '#124137', '#163865', '#612752', '#63352a'],
  inkColours = ['', '#633622', '#143e35', '#132a56', '#7a173d'],
  waxColours = [
    [],
    ['#fa7751', '#b41b2f', '#740719', '#d83829'],
    ['#ffe18b', '#be8031', '#864017', '#ebba5d'],
    ['#c7edff', '#3772a4', '#15325f', '#67a5ce'],
    ['#70c497', '#21664b', '#113f30', '#398767'],
    ['#ffcea5', '#c06178', '#892e4b', '#ed8395'],
  ],
  emblemShapes = {
    'Fir tree': 'M0 -40 L-22 -12 H-12 L-28 8 H-17 L-34 27 H-5 V38 H5 V27 H34 L17 8 H28 L12 -12 H22Z',
    Heart: 'M0 32 C-68 -14 -25 -49 0 -21 C25 -49 68 -14 0 32Z',
    Crown: 'M-29 18 L-38 -26 L-15 -6 L0 -33 L15 -6 L38 -26 L29 18Z M-28 23 H28 V30 H-28Z',
    Santa:
      'M-28 -11 Q-12 -49 3 -36 Q28 -34 40 -12 Q23 -26 23 -13 L23 -7 H-28Z M-31 -4 Q-29 38 0 41 Q31 34 31 -4 L18 -4 Q14 18 0 13 Q-16 18 -18 -4Z M-12 7 Q0 -9 12 7 Q3 11 0 6 Q-4 11 -12 7Z',
    Reindeer:
      'M-12 -9 L-30 -20 L-38 -36 L-33 -37 L-25 -25 L-22 -40 L-18 -40 L-19 -20 L-8 -15 L-12 -33 L-7 -33 L-3 -10 H3 L7 -33 H12 L8 -15 L19 -20 L18 -40 L22 -40 L25 -25 L33 -37 L38 -36 L30 -20 L12 -9 Q26 -15 39 -8 Q32 3 18 2 L9 30 Q0 39 -9 30 L-18 2 Q-32 3 -39 -8 Q-26 -15 -12 -9Z',
  }
function symbolMark(a, e, t, i = 0, s = 0, o = 1) {
  if ((a.save(), a.translate(i, s), a.scale(o, o), (a.fillStyle = t), e === 'Star')) star(a, 0, 0, 38, t, 5)
  else if (e === 'Snowflake')
    for (let c = 0; c < 6; c++) {
      line(a, 0, 0, 0, 39, t, 4)
      for (const h of [-1, 1]) line(a, 0, 19, h * 10, 30, t, 4)
      a.rotate(Math.PI / 3)
    }
  else emblemShapes[e] && a.fill(new Path2D(emblemShapes[e]))
  a.restore()
}
function wax(a, e, t, i, s, o = false, c) {
  ;(a.save(),
    a.translate(e, t),
    a.scale(i / 94, i / 94),
    (a.shadowColor = '#21061099'),
    (a.shadowBlur = 14),
    (a.shadowOffsetY = 10),
    wave(a, 0, 0, 89, 5, 15, o ? '#1b3755' : '#720818'),
    (a.shadowColor = 'transparent'))
  const h = a.createLinearGradient(-60, -75, 53, 89)
  ;((c?.wax
    ? waxColours[c.wax]
    : o
      ? ['#c7edff', '#3772a4', '#15325f', '#67a5ce']
      : ['#fa7751', '#b41b2f', '#740719', '#d83829']
  ).forEach((f, d) => h.addColorStop(d / 3, f)),
    (a.fillStyle = h),
    a.beginPath(),
    a.arc(0, 0, 83, 0, Math.PI * 2),
    a.fill())
  for (const f of [69, 65, 50])
    ((a.strokeStyle = f === 65 ? '#360c1977' : '#ffdaa990'),
      (a.lineWidth = f === 69 ? 3 : 1.5),
      a.beginPath(),
      a.arc(0, 0, f, 0, Math.PI * 2),
      a.stroke())
  for (let f = 0; f < 29; f++) disc(a, 58 * Math.cos(f * 0.217), 58 * Math.sin(f * 0.217), 1.52, '#ffe6b3')
  ;(c?.emblem
    ? symbolMark(a, decorationOptions.emblem[c.emblem], '#ffebba')
    : inscription(a, s, 0, 20, 62, '#ffe6ae', 82, true),
    a.restore())
}
function envelope(ctx, wish, part) {
  const i = design(wish.envelope || wish.paper || null),
    [s, o, c, h, f, d] = colours[i],
    p = envelopeColours[wish.decor?.stock || 0] || s,
    g = wish.decor?.stock ? '#f6d28f' : d,
    v = wish.to.trim() || tr('friend')
  if ((ctx.clearRect(0, 0, 1200, 780), ctx.save(), part === 'wax')) {
    ;(wax(ctx, 600, 390, 376, clusters(v)[0]?.toLocaleUpperCase() || '✦', i === 'winter', wish.decor),
      ctx.restore())
    return
  }
  if (part === 'flap' || part === 'lining') {
    ;(ctx.beginPath(),
      ctx.moveTo(0, 0),
      ctx.lineTo(1200, 0),
      ctx.lineTo(621, 730),
      ctx.quadraticCurveTo(600, 762, 579, 730),
      ctx.closePath(),
      ctx.clip(),
      stock(ctx, 1200, 780, p, '#170815', 0.11))
    for (const y of [704, 719]) (line(ctx, 0, -35, 600, y, g, 3), line(ctx, 1200, -35, 600, y, g, 3))
    if (part === 'lining') {
      ;((ctx.fillStyle = h), ctx.fillRect(0, 0, 1200, 780))
      const y = seed(2412)
      for (let x = 0; x < 92; x++) star(ctx, y() * 1200, y() * 600, 2 + y() * 8, g, 4)
      ;(ctx.scale(1, 1.68), star(ctx, 600, 141, 46, g, 8), ctx.restore())
      return
    }
    ;(ctx.scale(1, 1.69),
      inscription(ctx, tr('North Pole Post'), 600, 89, 48, g, 624),
      village(ctx, 600, 216, 0.54, g, o, p),
      ctx.restore())
    return
  }
  stock(ctx, 1200, 780, p, '#270514', 0.13)
  for (let y = 0; y < 3; y++) {
    const x = [18, 27, 35][y]
    ;((ctx.strokeStyle = y === 1 ? g : o),
      (ctx.lineWidth = y === 1 ? 3 : 1),
      ctx.strokeRect(x, x, 1200 - 2 * x, 780 - 2 * x))
  }
  for (const y of [1, -1])
    (ctx.save(),
      ctx.translate(y === 1 ? 0 : 1200, 0),
      ctx.scale(y, 1),
      line(ctx, 36, 716, 579, 384, '#240d176d', 7),
      line(ctx, 36, 708, 579, 378, o, 2),
      sprig(ctx, 46, 722, 0.815, 1.36, i === 'winter'),
      ctx.restore())
  ;(inscription(ctx, v, 600, 627, 94, g, 754, true), line(ctx, 305, 658, 895, 658, g, 1.4))
  for (let y = -2; y <= 2; y++) star(ctx, 600 + 34 * y, 689, y === 0 ? 14 : 6, g)
  ;(ctx.save(),
    ctx.translate(1057, 130),
    ctx.rotate(0.128),
    (ctx.fillStyle = c),
    ctx.fillRect(-73, -83, 146, 166),
    (ctx.fillStyle = h),
    ctx.fillRect(-63, -73, 126, 146),
    symbolMark(
      ctx,
      decorationOptions.sealStamp[wish.decor?.sealStamp || 0],
      i === 'ivory' ? '#fbe2af' : g,
      0,
      -24,
      0.83,
    ),
    inscription(ctx, '25 XII', 0, 49, 33, c, 109),
    ctx.restore(),
    ctx.restore())
}
function paperBase(ctx, paperStyle, decoration) {
  const [i, s, o, c, h, f] = colours[paperStyle],
    d = paperStyle === 'winter'
  if ((stock(ctx, 1200, 1640, o, f, 0.085), ctx.save(), paperStyle === 'aurora')) {
    const p = ctx.createLinearGradient(0, 0, 1200, 0)
    ;['#283677', '#57e6be', '#5c72b7', '#a46ed6', '#293154'].forEach((g, v) => p.addColorStop(v / 4, g))
    for (const g of [0, 1640]) {
      ;(ctx.save(), ctx.translate(0, g), ctx.scale(1, g ? -1 : 1))
      for (let v = 0; v < 350; v++)
        ((ctx.globalAlpha = 0.14),
          (ctx.fillStyle = p),
          ctx.fillRect(v * 3.5, 0, 4, 65 + 36 * Math.sin(v * 0.046) + 11 * Math.cos(v * 0.087)))
      ctx.restore()
    }
  }
  if (paperStyle === 'ginger' || decoration?.trim === 2)
    for (let p = 0; p < 68; p++)
      for (const g of [20, 1180])
        decoration?.trim === 2
          ? star(ctx, g, 28 + p * 24, 8, s)
          : disc(ctx, g, 18 + p * 24, 9, p % 2 ? i : '#ffe3ac')
  if (decoration?.trim === 1 || paperStyle === 'victorian')
    for (let p = 0; p < 46; p++)
      for (const g of [64, 1136])
        ((ctx.strokeStyle = s),
          ctx.beginPath(),
          ctx.ellipse(g, 92 + p * 32, 9, 19, 0, 0, Math.PI * 2),
          ctx.stroke())
  for (const p of decoration?.trim === 3 ? [36] : [28, 36, 50])
    ((ctx.lineWidth = p === 36 ? 4 : 1.5),
      (ctx.strokeStyle = s),
      ctx.strokeRect(p, p, 1200 - p * 2, 1640 - 2 * p))
  for (const p of [0, Math.PI]) {
    ;(ctx.save(), ctx.translate(600, 820), ctx.rotate(p))
    for (const g of [-1, 1]) {
      if (
        (ctx.save(),
        ctx.scale(g, 1),
        ctx.translate(-537, -757),
        paperStyle === 'ivory' || paperStyle === 'aurora' || decoration?.trim === 3)
      )
        for (let v = 0; v < 5; v++) star(ctx, 15 + v * 18, 18 + Math.sin(v * 2) * 13, v === 2 ? 17 : 6, s, 4)
      else if (paperStyle === 'ginger')
        (disc(ctx, 58, 55, 55, '#c27540'),
          disc(ctx, 58, 55, 46, '#ffdfad'),
          disc(ctx, 58, 55, 41, '#b56330'),
          symbolMark(ctx, 'Heart', o, 58, 55, 0.8))
      else if (paperStyle === 'royal' || paperStyle === 'victorian') {
        for (const v of [0, 15, 30])
          (ctx.beginPath(),
            ctx.moveTo(0, 121 + v),
            ctx.bezierCurveTo(110, 50, 0, 0, 121 + v, 0),
            ctx.stroke())
        star(ctx, 45, 48, 36, s, 8)
      } else if ((sprig(ctx, 7, 0, 2.29, 0.92, d), paperStyle === 'fireside')) {
        ;(disc(ctx, 85, 77, 37, '#b35122'), disc(ctx, 85, 77, 31, '#ffa33b'))
        for (let v = 0; v < 8; v++)
          line(ctx, 85, 77, 85 + 31 * Math.sin(v * 0.787), 77 + 31 * Math.cos(v * 0.787), '#ffe9a6', 2)
      }
      ctx.restore()
    }
    ctx.restore()
  }
  if (d) {
    const p = seed(881)
    for (let g = 0; g < 82; g++)
      inscription(ctx, '❄', g % 2 ? 80 : 1120, 125 + p() * 1380, 17 + p() * 28, s + '88', 45)
  }
  ;(village(ctx, 600, 1514, 0.88, c, s, o), line(ctx, 169, 1516, 1031, 1516, s, 2))
  for (const p of [1, -1])
    (line(ctx, 600 + p * 81, 190, 600 + p * 341, 190, s, 1.8), star(ctx, 600 + p * 356, 190, 9, s))
  star(ctx, 600, 189, 24, s, 8)
  for (const p of [548, 1093]) {
    const g = ctx.createLinearGradient(0, p - 20, 0, p + 24)
    ;(g.addColorStop(0, '#ac733000'),
      g.addColorStop(0.47, '#8b5a2210'),
      g.addColorStop(0.52, '#ffffff5c'),
      g.addColorStop(1, '#ffffff00'),
      (ctx.fillStyle = g),
      ctx.fillRect(50, p - 20, 1100, 44))
  }
  ctx.restore()
}
function rows(ctx, text, maxWidth) {
  const i = []
  for (const s of text.replace(
    /\r\n?/g,
    `
`,
  ).split(`
`)) {
    let o = ''
    for (const c of s.split(/(\s+)/u)) {
      if (ctx.measureText(o + c).width <= maxWidth) {
        o += c
        continue
      }
      if (o && ctx.measureText(c).width <= maxWidth) {
        ;(i.push(o.trimEnd()), (o = c.trimStart()))
        continue
      }
      for (const h of clusters(c))
        (ctx.measureText(o + h).width > maxWidth && (i.push(o), (o = '')), (o += h))
    }
    i.push(o)
  }
  return i
}
function stamps(game) {
  const e = game.passport.data,
    t = game.kingdom,
    i = (s) => e.seen.includes(s) || !!e.wins[s]
  return [
    ['North Pole Post', '✉', true],
    ['Golden ornament', '✧', !!e.wins.midway],
    ['Toy workshop', '⚒', i('factory') || t.fragments.has('Kindness')],
    ['Snowbell Express', '♜', i('train') || i('alpine')],
    ['Flight certificate', '✦', i('sky') || t.fragments.has('Friendship')],
    ['Fireside memories', '❄', i('cottage') || t.fragments.has('Love')],
    ['Seven stars', '★', t.fragments.size >= 7 || game.explore.earned.size >= 7],
    ['Iridescent seal', '❅', game.explore.stamps.size >= 8],
    ['Santa’s handwritten note', '✐', game.passport.count >= 24],
    ['Comet', '☄', !!e.comet],
  ]
    .filter((s) => s[2])
    .map(([s, o]) => [s, o])
}
function letterImages(game, photo, signature) {
  const i = game.wish,
    s = design(i.paper || null),
    [o, c, h, f, d, p] = colours[s],
    g = () => {
      const C = document.createElement('canvas')
      return ((C.width = 1200), (C.height = 1640), C.getContext('2d'))
    },
    v = g()
  paperBase(v, s, i.decor)
  const y = [
      '48px Georgia,serif',
      '400 52px "Great Vibes",cursive',
      'italic 500 53px "Cormorant Garamond",Georgia,serif',
      '500 42px Manrope,sans-serif',
    ][i.decor?.hand || 0],
    x = inkColours[i.decor?.inkTone || 0] || d,
    S = (C) => {
      const B = g()
      return (
        B.drawImage(v.canvas, 0, 0),
        inscription(B, tr('North Pole Post'), 600, 139, 47, f, 672),
        /^[a-z !]+$/i.test(C)
          ? ((B.fillStyle = s === 'ivory' ? f : o),
            (B.textAlign = 'center'),
            (B.font = '400 116px "Great Vibes","Cormorant Garamond",Georgia,serif'),
            B.fillText(C, 600, 321, 950))
          : inscription(B, C, 600, 321, 86, s === 'ivory' ? f : o, 930),
        B
      )
    },
    M = letter(
      {
        ...i,
        from: '',
      },
      false,
    ),
    [_, ...E] = M.split(`

`)
  v.font = font(53, true)
  const T = rows(v, _, 918)
  v.font = y
  const A = rows(
      v,
      E.join(`

`),
      918,
    ),
    N = [
      ...T.map((C) => ({
        s: C,
        initial: true,
      })),
      {
        s: '',
        initial: false,
      },
      ...A.map((C) => ({
        s: C,
        initial: false,
      })),
    ],
    k = i.from.trim() || (!signature && !i.msg.trim() ? tr('Santa') : ''),
    U = 12,
    I = Math.max(1, Math.ceil(N.length / U)),
    R = (C) => {
      if (C < I) {
        const re = C * U,
          W = S(tr('Merry Christmas!')),
          _e = Math.min(re + U, N.length),
          Te = Math.max(0, 10 - (_e - re)) * 29
        for (let Oe = re; Oe < _e; Oe++)
          ((W.font = N[Oe].initial ? font(53, true) : y),
            (W.fillStyle = N[Oe].initial ? f : x),
            (W.textAlign = 'start'),
            W.fillText(N[Oe].s, 145, 421 + Te + (Oe - re) * 65, 924))
        _e === N.length &&
          (signature && W.drawImage(signature, 602, 1167, 417, 113),
          k && !signature && /^[\p{Script=Latin}\p{M} .’'&-]+$/u.test(k)
            ? ((W.font = '400 94px "Great Vibes","Cormorant Garamond",Georgia,serif'),
              (W.fillStyle = f),
              (W.textAlign = 'center'),
              W.fillText(k, 777, 1267, 522))
            : k && inscription(W, k, 760, signature ? 1320 : 1274, signature ? 41 : 80, f, 531, true),
          !signature &&
            k &&
            (W.save(),
            W.beginPath(),
            W.moveTo(575, 1304),
            W.bezierCurveTo(695, 1275, 1004, 1332, 928, 1281),
            W.bezierCurveTo(906, 1263, 908, 1325, 988, 1291),
            (W.strokeStyle = c),
            (W.lineWidth = 3),
            W.stroke(),
            star(W, 997, 1284, 11, c, 4),
            W.restore()),
          W.save(),
          W.translate(246, 1231),
          W.rotate(-0.19),
          wax(W, 0, 0, 69, clusters(i.to.trim())[0]?.toLocaleUpperCase() || '❄', s === 'winter', i.decor),
          W.restore())
        for (let Oe = 0; Oe < 10 && !(Oe >= game.kingdom.fragments.size); Oe++)
          star(W, 150 + Oe * 32, 1329, 11, c, 5)
        return (
          inscription(W, '25  ·  XII     /     ' + String(C + 1).padStart(2, '0'), 600, 1571, 32, f, 433),
          W.canvas
        )
      }
      const B = S(tr('Christmas keepsakes')),
        Z = featured(i)
      let se = 413
      Z &&
        photo &&
        (B.save(),
        B.translate(600, 617),
        B.rotate(-0.032),
        (B.shadowColor = '#4b231242'),
        (B.shadowBlur = 26),
        (B.shadowOffsetY = 13),
        (B.fillStyle = '#fffdf6'),
        B.fillRect(-300, -228, 600, 477),
        (B.shadowColor = 'transparent'),
        printPhoto(B, photo, Z, -279, -208, 558, 396),
        inscription(B, Z.caption || i.to, 0, 231, 35, f, 539, true),
        B.restore(),
        (se = 954))
      const he = stamps(game).filter((re) => re[1] !== '✐'),
        ce = he.length <= 4 ? 2 : 3,
        q = Z ? 139 : 239
      return (
        he.forEach(([re, W], _e) => {
          const Te = he.length - Math.floor(_e / ce) * ce,
            Oe = 600 + ((_e % ce) - (Math.min(Te, ce) - 1) / 2) * (ce === 3 ? 313 : 418),
            pt = se + Math.floor(_e / ce) * q + (Z ? 0 : 91)
          ;(B.save(), B.translate(Oe, pt), B.rotate((_e % 2 ? 1 : -1) * 0.045))
          const St = [f, s === 'ivory' ? f : o, '#815221', '#205369'][_e % 4]
          ;((B.strokeStyle = St),
            (B.lineWidth = 3),
            B.setLineDash([5, 5]),
            B.strokeRect(-145, -56, 290, 112),
            B.setLineDash([]),
            B.strokeRect(-136, -48, 272, 96),
            inscription(B, W, 0, 1, 51, St, 150),
            inscription(B, tr(re), 0, 35, 31, St, 255),
            B.restore())
        }),
        game.passport.count >= 24 &&
          inscription(
            B,
            tr('Every window shines because of you. With love, Santa'),
            600,
            1355,
            40,
            f,
            910,
            true,
          ),
        inscription(B, tr('A Christmas to remember'), 600, 1571, 37, f, 803, true),
        B.canvas
      )
    }
  return {
    length: I + 1,
    render: R,
  }
}
export { colours, font, wax, envelope, paperBase, rows, stamps, letterImages }
