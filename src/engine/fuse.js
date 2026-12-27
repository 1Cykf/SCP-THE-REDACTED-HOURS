import * as T from 'three'
import {mergeGeometries} from 'three/examples/jsm/utils/BufferGeometryUtils.js'
// Every mesh costs the CPU a separate draw. Parts that never move apart can share one.
// Anything that animates, or changes material later, needs userData.keep.
export function fuse(group){
 const sets=new Map()
 for(const o of group.children){
  if(!o.isMesh){if(o.isGroup)fuse(o);continue}
  if(o.isInstancedMesh||o.children.length||o.userData.keep||!o.visible||Array.isArray(o.material))continue
  const key=[o.material.uuid,o.castShadow,o.receiveShadow,o.layers.mask].join()
  if(!sets.has(key))sets.set(key,[])
  sets.get(key).push(o)
 }
 for(const list of sets.values()){
  if(list.length<2)continue
  const parts=list.map(o=>{
   o.updateMatrix()
   const g=o.geometry.index?o.geometry.toNonIndexed():o.geometry.clone()
   for(const name in g.attributes)if(!['position','normal','uv'].includes(name))g.deleteAttribute(name)
   return g.applyMatrix4(o.matrix)
  })
  const merged=mergeGeometries(parts)
  for(const g of parts)g.dispose()
  if(!merged)continue
  const first=list[0],mesh=new T.Mesh(merged,first.material)
  mesh.castShadow=first.castShadow;mesh.receiveShadow=first.receiveShadow;mesh.layers.mask=first.layers.mask
  for(const o of list){group.remove(o);o.geometry.dispose()}
  group.add(mesh)
 }
 return group
}
