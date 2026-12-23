import { postalScene } from './postalScene.ts'
import { newScenery } from './roamingArt.ts'
import { handwork } from './handArt.ts'
import { playfield } from './playfield.ts'
import { visitor } from './visitor.ts'
import { snowInGlass } from './glass.ts'
import { lights } from './finale.ts'
import { fireLetters } from './celebration.ts'
import { mobileScenery } from './mobile.ts'
import { makeAir } from './air.ts'
import { makeStardust } from './stardust.ts'
import { makeFireside } from './fireside.ts'
import { makeKingdom } from './kingdomArt.ts'
import { additions } from './market.ts'
import * as T from 'three'
import { V, star, mug, seed, clamp, places, smooth, tau, lantern } from './layout.ts'
import { Actions, sparkAt, colours } from './interactions.ts'
import { makeCast } from './cast.ts'
import type { Game } from './game.ts'
import { kit, mesh, materials, softMap, solid, label } from './materials.ts'
import * as S from './shaders.ts'
import { forest } from './forest.ts'
import { props } from './props.ts'
import { createChalets } from './chalets.ts'

function base(root: T.Group, m: ReturnType<typeof materials>) {
  const pedestal = new T.Group()
  root.add(pedestal)
  const mahogany = solid(0x592617, 0.38, 0.11)
  mahogany.map = m.wood.map
  mahogany.normalMap = m.wood.normalMap
  const profile = [
    [26.83, 0],
    [26.25, -2],
    [27, -2.12],
    [27.1, -2.65],
    [26.66, -3.1],
    [25.1, -3.45],
    [25.28, -5.79],
    [26.3, -6.25],
    [27.36, -6.93],
    [27.56, -7.72],
    [26.5, -8.03],
    [0.01, -8.04],
  ]
  mesh(
    pedestal,
    new T.LatheGeometry(
      profile.reverse().map((q) => new T.Vector2(...q)),
      120,
    ),
    mahogany,
    V(),
  )
  const gilt = solid(0xefab5c, 0.23, 0.45)
  gilt.emissive.setHex(0x813c09)
  for (const [y, r, h] of [
    [-0.75, 26.7, 0.18],
    [-2.32, 27.13, 0.28],
    [-3.31, 25.75, 0.13],
    [-5.82, 25.4, 0.18],
    [-6.67, 27.16, 0.15],
    [-7.59, 27.64, 0.33],
  ]) {
    mesh(pedestal, new T.CylinderGeometry(r, r, h, 120), gilt, V(0, y, 0))
  }
  const deco = new T.InstancedMesh(new T.OctahedronGeometry(0.33), gilt, 192)
  for (let i = 0; i < 192; i++) {
    const a = (tau * i) / 192
    deco.setMatrixAt(
      i,
      new T.Matrix4()
        .makeScale(1, i % 3 === 0 ? 2.45 : 0.91, 1)
        .setPosition(Math.sin(a) * 25.25, -4.65, Math.cos(a) * 25.25),
    )
  }
  pedestal.add(deco)
  return pedestal
}
export function buildWorld(game: Game) {
  const root = new T.Group(),
    u = S.uniforms(),
    rand = seed(44),
    m = materials(),
    k = kit(root)
  const land = mesh(root, new T.CircleGeometry(53.66, 144), S.groundSnow(u), V())
  land.rotation.x = -Math.PI / 2
  const pedestal = base(root, m)
  pedestal.scale.setScalar(2)
  const globe = mesh(root, new T.SphereGeometry(56, 128, 64, 0, tau, 0, 1.94), S.shell(u), V(0, 16, 0))
  globe.renderOrder = 12
  const heaven = mesh(root, new T.SphereGeometry(55.97, 96, 56, 0, tau, 0, 1.91), S.sky(u), V(0, 16, 0))
  const bulbs: S.Bulb[] = [],
    houses = createChalets(places, m.wood, m.snow, m.brass)
  game.chimneys = houses.chimneys
  root.add(houses.root)
  houses.bulbs.forEach((p, i) =>
    bulbs.push({ p, col: i % 12 === 1 ? 0xff352b : i % 10 === 3 ? 0x20d8c6 : 0xffcc73, r: 0.085 }),
  )
  const trees = forest(root, k, m, bulbs, u)
  const decor = props(root, k, m, bulbs, game.wish.to)
  const firelight = makeFireside(root, game, m)
  const extras = additions(root, m, game)
  const updateKingdom = makeKingdom(root, game, m, bulbs, extras)
  const stardust = makeStardust(root, game)
  const cast = makeCast(game)
  root.add(cast.root)
  const lamps = S.lights(u, bulbs),
    snow = S.flakes(u)
  const smoke = S.mist(u, [...houses.chimneys, V(-5.8, 1.38, 5.8), V(-5.62, 1.41, 5)])
  root.add(lamps, snow, smoke)
  const batches = k.end()
  // Omit subpixel needle sprays at long range, retaining the full silhouette.
  const tiny = batches.filter((o) => o.geometry === k.geometry.cone4 && o.count > 1400)
  const tinyCounts = tiny.map((o) => o.count)
  const skyLight = new T.HemisphereLight(0x98cfff, 0xc38673, 1.02)
  const key = new T.DirectionalLight(0xffe5d9, 1.36)
  key.position.set(-12, 24, 14)
  key.shadow.mapSize.set(1024, 1024)
  Object.assign(key.shadow.camera, { left: -16, right: 16, top: 20, bottom: -19, far: 70 })
  key.shadow.normalBias = 0.046
  const rim = new T.DirectionalLight(0x548dff, 1.38)
  rim.position.set(13, 16, -15)
  const stove = new T.PointLight(0xff781c, 10, 7.5, 1.7)
  stove.position.set(-5.23, 1.5, 5.5)
  const front = new T.PointLight(0xffa742, 13, 9, 1.7)
  front.position.set(-3.12, 2.12, 14)
  const gold = new T.PointLight(0xff9616, 6, 13, 1.45)
  gold.position.set(0, 4, 1)
  root.add(skyLight, key, rim, stove, front, gold)
  const disc = softMap()
  const air = makeAir(root, game, disc)
  const lightSpot = (color: number, size: number) => {
    const obj = new T.Sprite(
      new T.SpriteMaterial({
        map: disc,
        color,
        blending: T.AdditiveBlending,
        transparent: true,
        depthWrite: false,
      }),
    )
    obj.scale.setScalar(size)
    obj.renderOrder = 5
    root.add(obj)
    return obj
  }
  const spark = lightSpot(0xffab23, 0.38),
    core = lightSpot(0xfff7af, 0.123),
    halo = lightSpot(0xffb32f, 6.7)
  halo.position.copy(star).z += 0.31
  const fx = new T.InstancedMesh(
    new T.PlaneGeometry(),
    new T.MeshBasicMaterial({
      map: disc,
      transparent: true,
      depthWrite: false,
      blending: T.AdditiveBlending,
    }),
    1600,
  )
  // Short streaks run backwards from each live ember along its ballistic arc.
  const trails = new T.InstancedMesh(
    new T.PlaneGeometry(),
    new T.MeshBasicMaterial({
      map: disc,
      transparent: true,
      depthWrite: false,
      blending: T.AdditiveBlending,
      opacity: 0.61,
    }),
    860,
  )
  trails.frustumCulled = false
  trails.renderOrder = 7
  root.add(trails)
  const tail = new T.Object3D(),
    vel = V(),
    view = new T.Quaternion()
  const shots = new T.InstancedMesh(new T.SphereGeometry(0.098, 14, 9), m.snow, 10)
  const steps = new T.InstancedMesh(
    new T.PlaneGeometry(),
    new T.MeshBasicMaterial({
      color: 0x405471,
      transparent: true,
      depthWrite: false,
      opacity: 0.72,
      map: disc,
    }),
    500,
  )
  for (const o of [fx, shots, steps]) {
    o.frustumCulled = false
    root.add(o)
  }
  fx.renderOrder = 8
  const transform = new T.Object3D(),
    colors = colours.map((c) => new T.Color(c))
  const crystal = new T.Group()
  root.add(crystal)
  const gem = new T.MeshStandardMaterial({
    color: 0xffaf2e,
    emissive: 0xff6415,
    emissiveIntensity: 1.12,
    flatShading: true,
    metalness: 0.13,
    roughness: 0.24,
  })
  for (let i = 0; i < 5; i++) {
    let a = (tau * i) / 5
    const ray = mesh(
      crystal,
      new T.ConeGeometry(0.089, 0.174, 4),
      gem,
      V(0.082 * Math.sin(a), 0.082 * Math.cos(a), 0),
    )
    ray.rotation.z = -a
  }
  mesh(crystal, new T.OctahedronGeometry(0.096), m.honey, V())
  const glowStar = lightSpot(0xffb634, 0.87)
  const guideShadow = mesh(
    root,
    new T.PlaneGeometry(1.52, 0.92),
    new T.MeshBasicMaterial({
      color: 0x212038,
      transparent: true,
      opacity: 0.69,
      depthWrite: false,
      map: disc,
    }),
    V(),
  )
  guideShadow.rotation.x = -Math.PI / 2
  const floaters: T.Group[] = []
  for (let i = 0; i < 11; i++) {
    const o = new T.Group(),
      a = i * 2.3979
    o.position.set(16 * Math.cos(a), 8 + (i % 6), 16 * Math.sin(a))
    mesh(o, k.geometry.rod, m.honey, V(), V(0.137, 0.394, 0.137))
    for (const y of [-0.199, 0.199]) mesh(o, k.geometry.rod, m.brass, V(0, y, 0), V(0.149, 0.033, 0.149))
    root.add(o)
    floaters.push(o)
  }
  const cull = mobileScenery(root)
  const games3d = playfield(root, game)
  const directPlay = handwork(root, game)
  const player = visitor(root, game)
  const stir = snowInGlass(root, game)
  const skywriting = fireLetters(root, game)
  let last = -1,
    lastName = game.wish.to,
    lastPaw = V(),
    prevQ = -1
  const post = postalScene(root, game)
  const extraScene = newScenery(root, game)
  function update(c: T.PerspectiveCamera) {
    post(c)
    if (extraScene()) return
    const t = game.time,
      dt = Math.max(0, t - last),
      a = game.fx,
      f = t - a.finale
    const glow = a.lit || game.kingdom.ending ? 1 : 0,
      fire = V()
    for (let i = 0; i < 3; i++) {
      const v = f - 5.82 - i * 1.33
      if (v >= 0) {
        const p = colors[3 + i]
        fire.addScaledVector(V(p.r, p.g, p.b), Math.exp(-2 * v))
      }
    }
    const q = game.low ? 0 : game.quality
    const range = c.position.distanceTo(star)
    tiny.forEach((o, i) => {
      o.count = Math.ceil(tinyCounts[i] * (range > 33 ? 0 : q === 0 ? 0.38 : 1))
    })
    if (q !== prevQ) {
      key.castShadow = q === 2
      snow.count = [1190, 2600, 4200][q]
      const transmission = q === 2 ? 0.26 : 0
      for (const glass of [decor.glass, m.ice, ...decor.keys.map((t) => t.mat)]) {
        glass.transmission = transmission
        glass.needsUpdate = true
      }
      prevQ = q
    }
    u.clock.value = t
    u.wave.value = game.eve.scene
    firelight(c)
    extras.update(c)
    updateKingdom(c)
    stardust(c)
    air(c)
    skywriting(c)
    stir()
    player()
    games3d(c)
    directPlay(c)
    cull(c, q)
    u.inside.value = game.visit.outside ? 0 : game.entry
    snow.visible =
      game.visit.active !== 'factory' &&
      !(game.kingdom.selected && ['belt', 'cottage', 'post', 'bakery'].includes(game.kingdom.id))
    u.wind.value = game.wind
    u.storm.value = game.reduced ? 0 : game.kingdom.storm
    u.hue.value = game.kingdom.aurora
    u.energy.value = game.energy
    u.treble.value = game.treble
    u.bass.value = game.bass
    const cue = lights(game)
    u.rise.value = cue.rise
    u.dusk.value = cue.dusk
    u.radiance.value = cue.bloom
    u.skyLift.value = cue.sky
    u.ringRadius.value = cue.wave
    key.intensity = 1.36 - cue.dusk * 0.96 + cue.bloom * 0.7
    skyLight.intensity = 1.02 - cue.dusk * 0.52 + cue.sky * 0.22
    rim.intensity = 1.38 - cue.dusk * 0.48 + cue.sky * 0.36
    u.glow.value = glow
    u.gust.value = Math.exp(-Math.pow((t - a.gust - 0.51) * 1.82, 2))
    u.burst.value.setRGB(fire.x, fire.y, fire.z)
    pedestal.visible = globe.visible = u.inside.value < 1
    heaven.scale.setScalar(1)
    // Keep the interior sky beyond the sleigh and the surrounding ridgeline.
    const wind = game.wind,
      open = t - a.door
    const door = smooth(open / 0.5) * smooth((3.46 - open) / 0.68)
    houses.update(t, door, wind, game.eve.windowGlow, game.treble, game.eve.candles)
    front.intensity = 13 + door * 32
    cast.update(t, c.position, smooth((f - 2.5) / 1.5) * smooth((12 - f) / 3), game.flight, false, false, c)
    const ageSpark = t - game.kingdom.sparkAt
    crystal.visible = glowStar.visible =
      game.visit.active === 'factory' &&
      ageSpark >= 0 &&
      ageSpark < 3.48 &&
      game.kingdom.lastSpark === 'Kindness'
    if (crystal.visible) {
      const height = smooth(ageSpark / 1.13)
      crystal.position.set(
        6.68,
        1.42 + 0.68 * height + 0.059 * Math.sin(ageSpark * 4),
        17 + 0.12 * Math.sin(ageSpark * 2.7),
      )
      crystal.rotation.set(
        0.12 * Math.sin(ageSpark * 4),
        Math.sin(ageSpark * 3) * 0.65 + 0.36,
        0.18 * Math.sin(ageSpark * 3.7),
      )
      crystal.scale.setScalar(smooth(ageSpark / 0.47) * (1 - smooth((ageSpark - 2.82) / 0.63)))
      glowStar.material.opacity = 0.54 * crystal.scale.x
      glowStar.position.copy(crystal.position)
      if (dt > 0)
        a.emit(
          crystal.position.clone().add(V(rand() * 0.2, 0, (rand() - 0.5) * 0.3)),
          V(0, -rand() * 0.3 - 0.31, 0),
          0.77,
          0.052,
          1,
          0.31,
        )
    }
    if (f >= 0 && f < 4.88 && dt > 0 && !game.reduced) {
      for (let j = 0; j < (cue.age < 12 ? 7 : game.kingdom.fragments.size); j++) {
        const phase = (j * tau) / 7 + 2.7 * f
        const radius = 4.35 * (1 - smooth(f / 4.88))
        a.emit(
          V(radius * Math.sin(phase), 1.18 + 13 * smooth(f / 4.88), -3 + radius * Math.cos(phase)),
          V(0, 0.18, 0),
          0.87,
          0.24,
          1 + (j % 5),
          0.062,
        )
      }
    }
    const leader = game.santa.host
    if (leader && game.round?.id === 'duel') leader.p.copy(game.kingdom.pose.point(-3.83, 0.12, -0.19))
    if (leader && game.round?.id === 'stable') leader.p.copy(game.kingdom.pose.point(-3.04, 0.12, -0.22))
    guideShadow.visible = !!leader && leader.p.y < 0.28
    if (leader)
      guideShadow.position.copy(leader.p).y += leader.p.x > 4 && Math.abs(leader.p.z - 17) < 3 ? 0.099 : 0.024
    if (leader && dt > 0) {
      const v = V(0, -0.24, 0).applyMatrix4(cast.lightHandle.pose)
      a.emit(v, V(0.04 * Math.sin(t * 9), 0.18, 0), 0.61, 0.074, 1, 0.08)
    }
    if (lastPaw.distanceTo(cast.dog.position) > 0.34) {
      lastPaw.copy(cast.dog.position)
      a.mark(V(lastPaw.x, 0.024, lastPaw.z), t, 0.069, false)
    }
    const flash = Math.exp(-((t - a.glint - 0.53) ** 2) * 9)
    trees.face.emissive.setRGB(0.08 + glow * 4 + flash * 2, 0.024 + glow * 2.1 + flash, 0.006 + glow * 0.4)
    halo.scale.setScalar(6.7 + cue.bloom * 4.6)
    halo.material.opacity = Math.min(1, 0.74 * glow + 0.63 * flash + 0.32 * cue.bloom)
    gold.intensity = 7 + glow * 52 + fire.length() * 13 + (f >= 0 && f < 4 ? 10 * f : 0)
      + 68 * cue.bloom + 10 * cue.pulse + 16 * cue.sky
    gold.position.y = glow ? 5 : clamp(f * 2.86, 1.6, 12)
    decor.swing.rotation.z =
      0.06 * Math.sin(2.3 * t) +
      0.13 * wind +
      (game.mode === 'globe' ? 0 : Math.sin(3.3 * game.trip) * 0.38 * Math.exp(-game.trip * 0.43))
    decor.flame.scale.y = 0.132 + 0.02 * Math.sin(12.7 * t + wind)
    decor.bow.rotation.x = wind * 0.28
    decor.lampLight.getWorldPosition(u.lanternPos.value)
    decor.lampLight.intensity = 6.8 + Math.sin(t * 8) * 0.54
    if (lastName !== game.wish.to) {
      lastName = game.wish.to
      const old = decor.token.material as T.MeshBasicMaterial
      old.map?.dispose()
      old.dispose()
      decor.token.material = label(lastName || 'Noël')
    }
    decor.fountain.intensity = 5 + game.bass * 22
    decor.jewel.rotation.y = t * 0.6
    decor.keys.forEach(({ pivot, mat, pulse, pool, h }, i) => {
      const d = t - a.struck[i]
      pivot.rotation.x = Math.sin(d * 9) * 0.19 * Math.exp(-d * 2.2) + wind * 0.017
      pulse.position.y = -0.44 - h * clamp(d * 1.52)
      pulse.visible = d < 0.7
      const song = game.round?.id === 'chimes' && !game.round.done ? game.round : null
      pivot.visible = pool.visible = !song || i < 5
      if (song?.pitch === i && song.beatIn < 1.25) {
        pulse.position.y = -0.44 - h * clamp(1 - song.beatIn / 1.25)
        pulse.visible = true
      }
      mat.emissiveIntensity =
        0.63 + Math.exp(-d * 2.22) * 5 + (song?.pitch === i && song.beatIn < 0.46 ? 3.1 : 0)
      pool.material.opacity = 0.23 + 0.72 * Math.exp(-d * 1.6)
    })
    const ring = t - a.swingAt
    decor.gong.rotation.x = 0.48 * Math.sin(ring * 5) * Math.exp(-ring * 0.85)
    decor.clapper.rotation.z =
      game.round?.id === 'bridge' && !game.round.done
        ? 0.47 * game.round.beat
        : 0.52 * Math.sin(ring * 7) * Math.exp(-ring * 0.95)
    decor.handle.rotation.x = -0.47 + smooth(f / 0.4) * 1.54 - smooth((f - 3) / 1.5) * 1.54
    const sip = t - a.mug,
      reach = game.player.visible ? 0 : smooth(sip / 1.15) * smooth((3.9 - sip) / 1.25)
    decor.cup.position
      .copy(mug)
      .lerp(V(0.13, -0.135, -0.43).applyQuaternion(c.quaternion).add(c.position), reach)
    decor.cup.quaternion.identity().slerp(c.quaternion, reach)
    decor.cup.rotateX(reach * 0.54)
    decor.cup.scale.setScalar(1 - 0.51 * reach)
    decor.runners.visible = false
    decor.runners.position.copy(c.position)
    decor.runners.quaternion.copy(c.quaternion)
    decor.runners.scale.x = Math.min(1, c.aspect * 0.94)
    decor.runners.position.add(V(0, c.aspect < 0.8 ? -0.067 : 0, 0).applyQuaternion(c.quaternion))
    floaters.forEach((o, i) => {
      o.position.y = 9 + (i % 6) + Math.sin(0.61 * t + i) * 0.63 + game.bass * 0.51
      o.rotation.z = wind * 0.12
    })
    const age = game.trip
    core.visible = spark.visible =
      game.mode !== 'globe' && age > 2.88 && age < (game.kingdom.auto ? 13.05 : 8.5)
    if (core.visible) {
      if (game.kingdom.auto && leader) {
        const u = smooth((age - 6) / 4.59)
        spark.position
          .copy(leader.p)
          .add(
            V(
              -0.56 * (1 - u) - 0.34 * u + 0.19 * Math.sin(t * 2.6),
              1.88 + 0.18 * Math.sin(t * 2.03),
              0.25 * (1 - u) - 0.41 * u,
            ),
          )
      } else spark.position.copy(sparkAt(age))
      core.position.copy(spark.position)
      if (dt > 0) a.emit(core.position, V(rand() - 0.5, 0.28, rand() * 0.27), 0.64, 0.06, 1)
    }
    if ((game.flight > 0 || (f > 3.65 && f < 11.97 && !game.visit.active)) && dt > 0)
      for (let i = 0; i < 3; i++)
        a.emit(
          cast.sleigh.position.clone().add(V(rand(), rand() - 0.45, rand() - 0.45)),
          V(wind, 0.22, 0),
          2.73,
          0.124,
          1,
          0.38,
        )
    if (f >= 0 && f < 4 && dt > 0) {
      const r = 4.13 * (1 - f / 4),
        p = V(Math.cos(f * 8) * r, f * 3.55, -3 + Math.sin(f * 8) * r)
      a.burst(p, 5, 0.84, 1)
    }
    fx.count = 0
    shots.count = 0
    steps.count = 0
    trails.count = 0
    view.copy(c.quaternion).invert()
    transform.quaternion.copy(c.quaternion)
    for (const v of a.bits)
      if (v.life > 0) {
        transform.position.copy(v.p)
        transform.scale.setScalar(v.size * (v.color === 6 ? 4 : 2.85) * Math.sqrt(v.life / v.len))
        transform.updateMatrix()
        const pyro = v.p.y > 10 && v.len > 1.94 && v.color >= 2 && v.color < 6
        fx.setMatrixAt(fx.count, transform.matrix)
        fx.setColorAt(fx.count++, colors[v.color])
        if (pyro && trails.count < 860) {
          const len = Math.min(v.len - v.life, 0.32) * Math.min(v.life * 2, 1)
          vel.copy(v.v).applyQuaternion(view)
          tail.position.copy(v.p).addScaledVector(v.v, -len * 0.37)
          tail.quaternion.copy(c.quaternion)
          tail.rotateZ(Math.atan2(vel.y, vel.x))
          tail.scale.set(len * Math.hypot(vel.x, vel.y) * 1.72, 0.088 * Math.sqrt(v.life / v.len), 1)
          tail.updateMatrix()
          trails.setMatrixAt(trails.count, tail.matrix)
          trails.setColorAt(trails.count++, colors[v.color])
        }
      }
    for (const shot of a.shots)
      if (shot.life > 0)
        shots.setMatrixAt(shots.count++, transform.matrix.makeTranslation(shot.p.x, shot.p.y, shot.p.z))
    for (const v of a.marks)
      if (v.life > 0) {
        transform.position.copy(v.p)
        transform.rotation.set(-Math.PI / 2, v.yaw, 0, 'YXZ')
        const r = v.size * Math.pow(v.life, 0.22)
        transform.scale.set(2 * r, (v.dent ? 2 : 3.55) * r, 1)
        transform.updateMatrix()
        steps.setMatrixAt(steps.count++, transform.matrix)
      }
    if (fx.instanceColor) fx.instanceColor.needsUpdate = true
    if (trails.instanceColor) trails.instanceColor.needsUpdate = true
    for (const o of [steps, fx, shots, trails]) o.instanceMatrix.needsUpdate = true
    last = t
  }
  function dispose() {
    const used = new Set<any>()
    root.traverse((o) => {
      const ob = o as T.Mesh
      if (ob.geometry) used.add(ob.geometry)
      if (ob.material)
        for (const mat of [ob.material].flat()) {
          used.add(mat)
          for (const value of Object.values(mat)) if (value instanceof T.Texture) used.add(value)
        }
      if (o instanceof T.InstancedMesh || o instanceof T.Light) used.add(o)
    })
    used.forEach((obj) => obj.dispose?.())
    root.clear()
  }
  return { root, update, dispose, extras, cast }
}
