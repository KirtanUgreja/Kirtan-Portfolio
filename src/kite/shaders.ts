// GLSL for the paper kites. The sun sits behind the kites, so the tissue glows the way a real patang does
// against the sky: one sheet lets most light through, while glued seams, the folded hem with its thread
// and the paper strips over the stick ends let less through and show up as darker lines (the A channel of
// each paper texture). Sky light from above lights the side facing you; a crinkle normal map (baked in
// Blender) breaks it up. The bamboo frame stands in front of the paper and reads as a dark silhouette.

// shared by every kite on a canvas
export const LIGHT = /* glsl */ `
  uniform vec3 uSunDir;      // toward the sun, world space
  uniform vec3 uSunColor;
  uniform vec3 uSkyColor;    // light from above on the side you see
  uniform vec3 uGroundColor; // warm bounce from below
  uniform vec3 uKeyDir;      // soft light from the bright sky to the upper left, in front of the kites
  uniform vec3 uKeyColor;
`;

export const SAIL_VS = /* glsl */ `
  uniform float uTime; uniform float uFlutter; uniform float uPhase; uniform float uGust; uniform float uTail;
  varying vec2 vUv; varying vec3 vN; varying vec3 vW;
  void main() {
    vec3 p = position;
    if (uTail > 0.5) {
      // the paper tail: a ripple runs down it, more at the free end
      float s = clamp(-p.y / 0.10, 0.0, 1.0);
      float w = uTime * 13.0 - s * 7.0 + uPhase;
      p.z += (sin(w) * 0.010 + sin(w * 1.7 + 1.3) * 0.004) * s * uFlutter;
      p.x += sin(w * 0.8 + 0.6) * 0.004 * s * uFlutter;
    } else {
      // the panels breathe with the wind (deepest away from the sticks and the hem) and the lower edges flutter
      float spine = abs(p.x) / 0.07;
      float bow = abs(p.y - (0.06 + 0.012 * (1.0 - (p.x / 0.31) * (p.x / 0.31)))) / 0.06;
      // inward distance from the diamond's edges: top (0, .30), sides (±.31, .06), bottom (0, -.34)
      float ax = abs(p.x);
      float hem = min((0.30 - 0.774 * ax - p.y) * 0.791, (p.y + 0.34 - 1.29 * ax) * 0.612) / 0.09;
      float free = clamp(min(min(spine, bow), hem), 0.0, 1.0);
      free *= free;
      p.z -= free * (0.004 + 0.006 * uGust) * (0.6 + 0.4 * sin(uTime * 2.3 + uPhase));
      float lower = clamp((0.06 - p.y) / 0.40, 0.0, 1.0);
      float wave = sin(uTime * 7.0 + p.x * 13.0 + uPhase) * 0.6 + sin(uTime * 11.3 + p.y * 17.0 + uPhase * 1.7) * 0.4;
      p.z += wave * 0.004 * free * (0.4 + lower) * uFlutter;
    }
    vUv = uv;
    vec4 w4 = modelMatrix * vec4(p, 1.0);
    vW = w4.xyz;
    vN = normalize(mat3(modelMatrix) * normal);
    gl_Position = projectionMatrix * viewMatrix * w4;
  }
`;

export const SAIL_FS = /* glsl */ `
  ${LIGHT}
  uniform sampler2D uMap; uniform sampler2D uNormalMap; uniform float uNormalScale;
  uniform float uHover; uniform float uOpacity;
  uniform vec3 uFog; uniform float uFogAmt;     // far kites fade toward the page colour
  varying vec2 vUv; varying vec3 vN; varying vec3 vW;

  // tangent frame from screen-space derivatives (as three.js does without tangents)
  vec3 crinkle(vec3 N) {
    vec3 q0 = dFdx(vW), q1 = dFdy(vW);
    vec2 st0 = dFdx(vUv), st1 = dFdy(vUv);
    vec3 q1p = cross(q1, N), q0p = cross(N, q0);
    vec3 T = q1p * st0.x + q0p * st1.x;
    vec3 B = q1p * st0.y + q0p * st1.y;
    float det = max(dot(T, T), dot(B, B));
    float sc = det == 0.0 ? 0.0 : inversesqrt(det);
    vec3 m = texture2D(uNormalMap, vUv).xyz * 2.0 - 1.0;
    m.xy *= uNormalScale;
    return normalize(T * (m.x * sc) + B * (m.y * sc) + N * m.z);
  }

  void main() {
    vec4 tex = texture2D(uMap, vUv);
    vec3 albedo = tex.rgb;
    float through = tex.a;                       // 1 = one sheet of tissue
    vec3 V = normalize(cameraPosition - vW);
    vec3 N = normalize(vN);
    if (dot(N, V) < 0.0) N = -N;                 // the side you see
    N = crinkle(N);
    float ndl = dot(N, uSunDir);
    // reflected: sky from above, a warm bounce from below, the sun when it is on your side
    vec3 amb = mix(uGroundColor, uSkyColor, clamp(N.y * 0.5 + 0.55, 0.0, 1.0));
    float key = max(dot(N, uKeyDir), 0.0);
    vec3 reflected = albedo * (amb * 0.72 + uKeyColor * key + uSunColor * max(ndl, 0.0) * 0.5);
    // transmitted: sunlight through the paper from behind; colour deepens on the way through
    vec3 dyed = pow(albedo, vec3(1.35));
    float behind = max(-ndl, 0.0);
    vec3 transmitted = dyed * uSunColor * through * (0.18 + 0.82 * behind) * 0.5;
    // a faint sheen where the paper turns toward the sky
    vec3 R = reflect(-V, N);
    float sheen = pow(max(R.y, 0.0), 6.0) * 0.035;
    vec3 col = reflected + transmitted + sheen;
    col *= 1.0 + 0.06 * uHover;
    col = mix(col, uFog, uFogAmt);
    gl_FragColor = vec4(col, uOpacity);
    #include <tonemapping_fragment>
    #include <colorspace_fragment>
  }
`;

export const BAMBOO_VS = /* glsl */ `
  varying vec3 vN; varying vec2 vUv; varying vec3 vW;
  void main() {
    vUv = uv;
    vec4 w4 = modelMatrix * vec4(position, 1.0);
    vW = w4.xyz;
    vN = normalize(mat3(modelMatrix) * normal);
    gl_Position = projectionMatrix * viewMatrix * w4;
  }
`;

export const BAMBOO_FS = /* glsl */ `
  ${LIGHT}
  uniform vec3 uColor; uniform float uOpacity;
  uniform vec3 uFog; uniform float uFogAmt;
  varying vec3 vN; varying vec2 vUv; varying vec3 vW;
  void main() {
    float u = vUv.x;                              // along the stick
    float fibre = 0.94 + 0.06 * sin(vUv.y * 6.283 * 3.0 + sin(u * 90.0) * 0.8);
    float node = 0.0;                             // the nodes of the cane, a little darker
    for (int i = 0; i < 3; i++) {
      float at = 0.2 + 0.31 * float(i);
      node = max(node, 1.0 - smoothstep(0.004, 0.012, abs(u - at)));
    }
    vec3 base = uColor * fibre * (1.0 - 0.28 * node);
    vec3 V = normalize(cameraPosition - vW);
    vec3 N = normalize(vN);
    float ndl = dot(N, uSunDir);
    vec3 amb = mix(uGroundColor, uSkyColor, clamp(N.y * 0.5 + 0.55, 0.0, 1.0));
    vec3 col = base * (amb * 0.62 + uKeyColor * max(dot(N, uKeyDir), 0.0) * 1.1 + uSunColor * max(ndl, 0.0) * 0.6);
    // backlit cane: a thin bright rim along its edges
    float rim = pow(1.0 - abs(dot(N, V)), 3.0) * max(-dot(V, uSunDir), 0.0);
    col += uColor * uSunColor * rim * 0.5;
    col = mix(col, uFog, uFogAmt);
    gl_FragColor = vec4(col, uOpacity);
    #include <tonemapping_fragment>
    #include <colorspace_fragment>
  }
`;
