import { MeshToonMaterial } from 'three'
import { toonRamp } from './toon'
import { playerPosition } from './world'

/**
 * A toon material that dissolves wherever it would hide the player: any fragment close to the line
 * between the camera and the player, and nearer than the player, is thinned out with a dither.
 */
export function seeThroughToon(color: string) {
  const material = new MeshToonMaterial({ color, gradientMap: toonRamp })
  material.onBeforeCompile = (shader) => {
    // Shares the live vector, so there is nothing to update per frame.
    shader.uniforms.playerSpot = { value: playerPosition }
    shader.vertexShader = shader.vertexShader
      .replace('#include <common>', '#include <common>\nvarying vec3 vSpot;')
      .replace(
        '#include <project_vertex>',
        `#include <project_vertex>
        vec4 spot = vec4(transformed, 1.0);
        #ifdef USE_INSTANCING
          spot = instanceMatrix * spot;
        #endif
        vSpot = (modelMatrix * spot).xyz;`,
      )
    shader.fragmentShader = shader.fragmentShader
      .replace('#include <common>', '#include <common>\nvarying vec3 vSpot;\nuniform vec3 playerSpot;')
      .replace(
        '#include <clipping_planes_fragment>',
        `#include <clipping_planes_fragment>
        vec3 toPlayer = playerSpot + vec3(0.0, 0.7, 0.0) - cameraPosition;
        float along = dot(vSpot - cameraPosition, toPlayer) / dot(toPlayer, toPlayer);
        if (along < 0.98) {
          float gap = length(vSpot - cameraPosition - along * toPlayer);
          float thin = 0.82 * (1.0 - smoothstep(1.8, 3.2, gap));
          float noise = fract(52.9829189 * fract(dot(gl_FragCoord.xy, vec2(0.06711056, 0.00583715))));
          if (noise < thin) discard;
        }`,
      )
  }
  return material
}
