/**
 * The picture of the town, put together in the browser. Blender has rendered the evening and the
 * town's own lamps apart, and the model in three layers, one behind the other. Light adds up, so the
 * lamps can come on one by one: a small map says for each place when. And each point shifts as far
 * as its distance says, as if one moved one's head a little.
 * What changes (water, wheel, levers, new parts) lies on sheets of its own and is painted into the
 * layers, so it gets the same light and moves with what it stands on.
 */
export type View = {
  lit: number; // how far the lamps have come: 0 is dark, and at 1.05 the last one is on
  now: number; // seconds, for the flicker
  x: number; // how far the eye has moved, in pixels of the nearest thing
  y: number;
};
/** Layer (0 the model, 1 the farm), its box in the picture, and its box on the sheet. */
type Cell = [
  layer: number,
  x0: number,
  y0: number,
  x1: number,
  y1: number,
  u0: number,
  v0: number,
  u1: number,
  v1: number
];
export type Sheet = {
  most: [number, number];
  levels: number;
  spills: number;
  wheels: number;
  changes: number; // boxes in which the steps differ
  cells: Record<string, Cell>;
};
export const STILL = 0.42; // things this near stay where they are

const LIGHTS = ["room", "win", "edge"] as const;
const LAYERS = [
  "back-room",
  "model-room",
  "farm-room",
  "model-win",
  "farm-win",
  "edges",
] as const;
const VERTEX = `#version 300 es
uniform vec4 from;
out vec2 at;
void main() {
  vec2 p = vec2(gl_VertexID & 1, gl_VertexID >> 1);
  at = mix(from.xy, from.zw, p);
  gl_Position = vec4(p * 2.0 - 1.0, 0, 1);
}`;
const PIECE = `#version 300 es
precision highp float;
in vec2 at;
out vec4 ink;
uniform sampler2D sheet;
uniform float share;
void main() { ink = vec4(texture(sheet, at).rgb, share); }`;
const PICTURE = `#version 300 es
precision highp float;
precision highp sampler3D;
in vec2 at;
out vec4 ink;
uniform sampler2D backRoom, modelRoom, farmRoom, modelWin, farmWin, edges, depth, when;
uniform sampler3D film;
uniform vec2 most, move;
uniform float lit, now;
vec3 light(sampler2D t, vec2 p, float m) { return pow(texture(t, p).rgb, vec3(2.4)) * m; }
vec2 from(int layer) {
  vec2 p = at;
  for (int i = 0; i < 3; i++) p = at - move * (texture(depth, p)[layer] - ${STILL});
  return p;
}
// Two pictures lie in one, the model above and the farm below.
vec2 upper(vec2 p) { return vec2(p.x, min(p.y * 0.5, 0.4985)); }
vec2 lower(vec2 p) { return vec2(p.x, max(p.y * 0.5 + 0.5, 0.5015)); }
// Each lamp has its moment, and flickers a little while it comes on.
float on(vec2 p) {
  float w = texture(when, p).r, x = smoothstep(0.0, 1.0, (lit - w) / 0.05);
  return x * (1.0 - (x < 1.0 ? 0.3 : 0.0) * (0.5 + 0.5 * sin(now * 80.0 + w * 60.0)));
}
// Bright windows bleed a little into the film around them.
vec3 halo(vec2 m, vec2 f) {
  vec3 a = vec3(0);
  float town = on(upper(m)), farm = on(lower(f));
  for (float i = 3.0; i < 7.0; i++)
    a += pow(textureLod(modelWin, m, i).rgb, vec3(2.4)) * town + pow(textureLod(farmWin, f, i).rgb, vec3(2.4)) * farm;
  return a * most.y * vec3(0.05, 0.031, 0.017);
}
float grain(vec2 p) { return fract(sin(dot(p, vec2(12.9898, 78.233))) * 43758.5453) + fract(sin(dot(p, vec2(39.346, 11.135))) * 24634.6345) - 1.0; }
void main() {
  vec2 b = from(0), m = from(1), f = from(2);
  vec3 c = light(backRoom, b, most.x);
  vec3 town = light(modelRoom, m, most.x) + light(modelWin, m, most.y) * on(upper(m));
  vec3 farm = light(farmRoom, f, most.x) + light(farmWin, f, most.y) * on(lower(f));
  c = mix(c, town, texture(edges, upper(m)).r);
  c = mix(c, farm, texture(edges, lower(f)).r) + halo(m, f);
  vec3 stops = clamp((log2(max(c * 4.925, 1e-6)) + 10.0) / 16.0, 0.0, 1.0);
  c = texture(film, stops * (31.0 / 32.0) + 0.5 / 32.0).rgb;
  float g = dot(c, vec3(0.333));
  ink = vec4(c + grain(floor(gl_FragCoord.xy)) * 0.022 * (0.35 + 2.6 * g * (1.0 - g)), 1);
}`;

const picture = async (file: string) => {
  for (const kind of ["avif", "webp"]) {
    const image = new Image();
    image.src = `${file}.${kind}`;
    try {
      await image.decode();
      return image;
    } catch {
      continue;
    }
  }
  throw new Error(`${file} didn't load`);
};

/** Null where the browser can't do it; then the still picture stays. */
export async function townLight(
  canvas: HTMLCanvasElement,
  folder: string,
  side: "w" | "t",
  width: number
) {
  const gl = canvas.getContext("webgl2", { alpha: false, antialias: false });
  if (!gl) return null;
  const [look, map, depth, when, ...rest] = await Promise.all([
    fetch(`${folder}/agx.bin`).then((r) => r.arrayBuffer()),
    fetch(`${folder}/map-${side}.json`).then((r) => r.json() as Promise<Sheet>),
    picture(`${folder}/depth-${side}`),
    picture(`${folder}/when-${side}`),
    ...LAYERS.map((name) => picture(`${folder}/${name}-${side}-${width}`)),
    ...LIGHTS.map((g) => picture(`${folder}/sheet-${g}-${side}-${width}`)),
  ]);

  const program = (fragment: string) => {
    const made = gl.createProgram();
    for (const [kind, text] of [
      [gl.VERTEX_SHADER, VERTEX],
      [gl.FRAGMENT_SHADER, fragment],
    ] as const) {
      const shader = gl.createShader(kind);
      if (!shader || !made) throw new Error("The graphics card is gone");
      gl.shaderSource(shader, text);
      gl.compileShader(shader);
      if (!gl.getShaderParameter(shader, gl.COMPILE_STATUS))
        throw new Error(gl.getShaderInfoLog(shader) ?? "shader");
      gl.attachShader(made, shader);
    }
    if (made) gl.linkProgram(made);
    return { made, to: (n: string) => made && gl.getUniformLocation(made, n) };
  };
  const [scene, piece] = [program(PICTURE), program(PIECE)];

  gl.pixelStorei(gl.UNPACK_COLORSPACE_CONVERSION_WEBGL, gl.NONE);
  gl.pixelStorei(gl.UNPACK_ALIGNMENT, 1);
  const load = (image: HTMLImageElement, unit: number, small = false) => {
    const texture = gl.createTexture();
    gl.activeTexture(gl.TEXTURE0 + unit);
    gl.bindTexture(gl.TEXTURE_2D, texture);
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA8, gl.RGBA, gl.UNSIGNED_BYTE, image);
    if (small) gl.generateMipmap(gl.TEXTURE_2D);
    for (const [what, how] of [
      [gl.TEXTURE_MIN_FILTER, small ? gl.LINEAR_MIPMAP_LINEAR : gl.LINEAR],
      [gl.TEXTURE_MAG_FILTER, gl.LINEAR],
      [gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE],
      [gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE],
    ] as const)
      gl.texParameteri(gl.TEXTURE_2D, what, how);
    return { texture, w: image.naturalWidth, h: image.naturalHeight };
  };
  const names = [
    ...LAYERS.map((n) => n.replace(/-(.)/, (_, c: string) => c.toUpperCase())),
    "depth",
    "when",
  ];
  const layers = [...rest.slice(0, LAYERS.length), depth, when].map(
    (image, i) => load(image, i, names[i]?.endsWith("Win"))
  );
  const FILM = names.length;
  gl.activeTexture(gl.TEXTURE0 + FILM);
  gl.bindTexture(gl.TEXTURE_3D, gl.createTexture());
  gl.texImage3D(
    gl.TEXTURE_3D,
    0,
    gl.RGB8,
    32,
    32,
    32,
    0,
    gl.RGB,
    gl.UNSIGNED_BYTE,
    new Uint8Array(look)
  );
  for (const [what, how] of [
    [gl.TEXTURE_MIN_FILTER, gl.LINEAR],
    [gl.TEXTURE_MAG_FILTER, gl.LINEAR],
    [gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE],
    [gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE],
    [gl.TEXTURE_WRAP_R, gl.CLAMP_TO_EDGE],
  ] as const)
    gl.texParameteri(gl.TEXTURE_3D, what, how);
  gl.useProgram(scene.made);
  names.forEach((n, i) => gl.uniform1i(scene.to(n), i));
  gl.uniform1i(scene.to("film"), FILM);
  gl.uniform2f(scene.to("most"), ...map.most);
  gl.uniform4f(scene.to("from"), 0, 1, 1, 0);

  // The sheets take turns at the last place, and what they're painted into is a target of its own.
  const SHEET = FILM + 1;
  const sheets = rest.slice(LAYERS.length).map((image) => load(image, SHEET));
  gl.useProgram(piece.made);
  gl.uniform1i(piece.to("sheet"), SHEET);
  const into = (name: (typeof LAYERS)[number]) => {
    const layer = layers[LAYERS.indexOf(name)];
    const target = gl.createFramebuffer();
    gl.bindFramebuffer(gl.FRAMEBUFFER, target);
    gl.framebufferTexture2D(
      gl.FRAMEBUFFER,
      gl.COLOR_ATTACHMENT0,
      gl.TEXTURE_2D,
      layer?.texture ?? null,
      0
    );
    return { target, w: layer?.w ?? 0, h: layer?.h ?? 0 };
  };
  const edges = into("edges");
  const targets = (["model", "farm"] as const).map((layer) => [
    into(`${layer}-room`),
    into(`${layer}-win`),
    edges,
  ]);
  gl.blendFunc(gl.SRC_ALPHA, gl.ONE_MINUS_SRC_ALPHA);
  const [pieceFrom, pieceShare] = ["from", "share"].map(piece.to);
  const [lit, now, move] = ["lit", "now", "move"].map(scene.to);

  return {
    map,
    /** Paints one piece into its layer, over what is there. */
    put(name: string, share = 1) {
      const cell = map.cells[name];
      if (!cell || share <= 0) return;
      const [layer, x0, y0, x1, y1, ...from] = cell;
      gl.useProgram(piece.made);
      gl.uniform4f(pieceFrom ?? null, ...from);
      gl.uniform1f(pieceShare ?? null, share);
      gl.enable(gl.BLEND);
      gl.activeTexture(gl.TEXTURE0 + SHEET);
      targets[layer]?.forEach(({ target, w, h }, i) => {
        // The edges of both layers lie in one picture, the farm's below.
        const [half, down] = i === 2 ? [0.5, layer * 0.5] : [1, 0];
        const [a, b] = [x0 * w, (y0 * half + down) * h].map(Math.round);
        const [c, d] = [x1 * w, (y1 * half + down) * h].map(Math.round);
        gl.bindFramebuffer(gl.FRAMEBUFFER, target);
        gl.bindTexture(gl.TEXTURE_2D, sheets[i]?.texture ?? null);
        gl.viewport(a ?? 0, b ?? 0, (c ?? 0) - (a ?? 0), (d ?? 0) - (b ?? 0));
        gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);
      });
      gl.disable(gl.BLEND);
    },
    draw(v: View) {
      gl.bindFramebuffer(gl.FRAMEBUFFER, null);
      gl.viewport(0, 0, canvas.width, canvas.height);
      gl.useProgram(scene.made);
      gl.uniform1f(lit ?? null, v.lit);
      gl.uniform1f(now ?? null, v.now % 60);
      gl.uniform2f(
        move ?? null,
        v.x / canvas.clientWidth,
        v.y / canvas.clientHeight
      );
      gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);
    },
    end: () => gl.getExtension("WEBGL_lose_context")?.loseContext(),
  };
}
export type Picture = NonNullable<Awaited<ReturnType<typeof townLight>>>;
