import * as T from 'three'
// Cull only stationary scenery. The renderer keeps dynamic rigs, shadow casters,
// snow and trackside lights on their own update paths. A single batch stays a
// single draw even when the camera sees only one side of the village.
export function mobileScenery(root: T.Group) {
  const projection = new T.Matrix4(),
    frustum = new T.Frustum()
  const matrix = new T.Matrix4()
  type Block = { sphere: T.Sphere; ids: number[]; shown: boolean }
  const compiled: {
    mesh: T.InstancedMesh
    blocks: Block[]
    transforms: Float32Array
    colors: Float32Array
    full: boolean
  }[] = []
  root.updateMatrixWorld()
  root.traverse((mesh) => {
    if (
      !(mesh instanceof T.InstancedMesh) ||
      !mesh.userData.scenery ||
      mesh.count < 128 ||
      !mesh.instanceColor
    )
      return
    const bins = new Map<string, Block>()
    mesh.geometry.computeBoundingSphere()
    const local = mesh.geometry.boundingSphere!
    for (let i = 0; i < mesh.count; i++) {
      mesh.getMatrixAt(i, matrix)
      const s = local.clone().applyMatrix4(matrix.premultiply(mesh.matrixWorld))
      const { x, y, z } = s.center
      const key = [x, y, z].map((coord) => Math.floor(coord / 6)).join('/')
      let block = bins.get(key)
      if (!block) {
        block = { sphere: s.clone(), ids: [], shown: true }
        bins.set(key, block)
      }
      block.sphere.union(s)
      block.ids.push(i)
    }
    mesh.computeBoundingSphere()
    compiled.push({
      mesh,
      blocks: Array.from(bins.values()),
      transforms: Float32Array.from(mesh.instanceMatrix.array),
      colors: Float32Array.from(mesh.instanceColor.array),
      full: true,
    })
  })
  return (camera: T.PerspectiveCamera, q: number) => {
    const all = q === 2 || camera.position.length() > 74
    frustum.setFromProjectionMatrix(
      projection.multiplyMatrices(camera.projectionMatrix, camera.matrixWorldInverse),
    )
    for (const set of compiled) {
      const { mesh, blocks, transforms, colors } = set
      const xyz = mesh.instanceColor!,
        inst = mesh.instanceMatrix
      if (all) {
        if (set.full) continue
        xyz.array.set(colors)
        inst.array.set(transforms)
        mesh.count = colors.length / 3
        set.full = true
      } else {
        let changed = set.full
        set.full = false
        for (const b of blocks) {
          const shown = frustum.intersectsSphere(b.sphere)
          if (b.shown !== shown) {
            changed = true
            b.shown = shown
          }
        }
        if (!changed) continue
        let n = 0
        for (const b of blocks)
          if (b.shown)
            for (const id of b.ids) {
              const dst = n * 16,
                src = id * 16
              for (let j = 0; j < 16; j++) inst.array[dst + j] = transforms[src + j]
              xyz.array[n * 3] = colors[id * 3]
              xyz.array[n * 3 + 1] = colors[id * 3 + 1]
              xyz.array[n * 3 + 2] = colors[id * 3 + 2]
              n++
            }
        mesh.count = n
      }
      xyz.clearUpdateRanges()
      inst.clearUpdateRanges()
      if (mesh.count > 0) {
        xyz.addUpdateRange(0, mesh.count * 3)
        inst.addUpdateRange(0, mesh.count * 16)
        inst.needsUpdate = xyz.needsUpdate = true
      }
    }
  }
}
