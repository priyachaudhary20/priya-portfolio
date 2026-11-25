import { Uniform, Vector3 } from 'three'
import { Effect } from 'postprocessing'
import { wrapEffect } from '@react-three/postprocessing'

// ---------------------------------------------------------------------------
// Cinematic grade — matches the opening film's look.
// @react-three/postprocessing switches the renderer's own tone mapping off,
// so without this pass bright marble simply clipped to white (the "washed
// out" look). This does, in order:
//   exposure → ACES filmic tone curve → contrast → saturation →
//   split-tone (plum/violet shadows, warm gold highlights) → gentle lift.
// Runs after Bloom (so bloom still works on HDR values) and before Vignette.
// ---------------------------------------------------------------------------

const fragment = /* glsl */ `
uniform float exposure;
uniform float contrast;
uniform float saturation;
uniform vec3 shadowTint;
uniform vec3 highlightTint;
uniform float lift;

vec3 aces(vec3 x) {
  // Narkowicz ACES approximation
  return clamp((x * (2.51 * x + 0.03)) / (x * (2.43 * x + 0.59) + 0.14), 0.0, 1.0);
}

void mainImage(const in vec4 inputColor, const in vec2 uv, out vec4 outputColor) {
  vec3 c = aces(inputColor.rgb * exposure);
  // grade in a perceptual (gamma) space, convert back to linear at the end
  vec3 p = pow(c, vec3(1.0 / 2.2));
  p = (p - 0.5) * contrast + 0.5;
  float l = dot(p, vec3(0.2126, 0.7152, 0.0722));
  p = mix(vec3(l), p, saturation);
  float s = 1.0 - smoothstep(0.0, 0.6, l);
  float h = smoothstep(0.5, 1.0, l);
  p += shadowTint * s + highlightTint * h;
  p = p * (1.0 - lift) + lift;
  outputColor = vec4(pow(clamp(p, 0.0, 1.0), vec3(2.2)), inputColor.a);
}`

export class GradeEffect extends Effect {
  constructor({
    exposure = 0.8,
    contrast = 1.16,
    saturation = 1.3,
    shadowTint = [0.0, -0.035, 0.035],
    highlightTint = [0.035, 0.012, -0.03],
    lift = 0.0,
  } = {}) {
    super('GradeEffect', fragment, {
      uniforms: new Map([
        ['exposure', new Uniform(exposure)],
        ['contrast', new Uniform(contrast)],
        ['saturation', new Uniform(saturation)],
        ['shadowTint', new Uniform(new Vector3(...shadowTint))],
        ['highlightTint', new Uniform(new Vector3(...highlightTint))],
        ['lift', new Uniform(lift)],
      ]),
    })
  }
}

export const Grade = wrapEffect(GradeEffect)
