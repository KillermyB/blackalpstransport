import { HALF, HEIGHT, mesh, STRIDE } from "./geometry";

/**
 * Le rendu des lames, en WebGL sans bibliothèque : l'acier reflète un studio photo décrit dans le shader
 * (des panneaux lumineux dans le noir), calculé pour chaque pixel. Rien à télécharger, et net à toute taille.
 */

const VERTEX = `#version 300 es
layout(location=0) in vec3 aPos;
layout(location=1) in vec3 aNormal;
layout(location=2) in vec3 aCrest;
layout(location=3) in vec3 aEdge;
layout(location=4) in vec2 aDist;
uniform mat4 uCamera;
uniform vec2 uTurn;
uniform float uMirror;
centroid out vec3 vPos, vNormal, vCrest, vEdge;
centroid out vec2 vDist;
centroid out float vUp;
vec3 turn(vec3 v) { return vec3(v.x * uTurn.x + v.z * uTurn.y, v.y, v.z * uTurn.x - v.x * uTurn.y); }
void main() {
  vPos = turn(aPos / ${HEIGHT}.0);
  vNormal = turn(aNormal);
  vCrest = turn(aCrest);
  vEdge = turn(aEdge);
  vDist = aDist;
  vUp = vPos.y;
  gl_Position = uCamera * vec4(vPos.x, vPos.y * uMirror, vPos.z, 1.0);
}`;

const FRAGMENT = `#version 300 es
precision highp float;
centroid in vec3 vPos, vNormal, vCrest, vEdge;
centroid in vec2 vDist;
centroid in float vUp;
uniform vec3 uEye;
uniform vec2 uLight;
uniform float uMirror, uPixel;
out vec4 color;

/* Une bande de lumière debout dans le studio : direction, demi-largeur et flou en radians. */
float strip(float az, float at, float half_, float soft) {
  float d = mod(az - at + 3.14159265, 6.2831853) - 3.14159265;
  /* Plus vive d'un côté que de l'autre : un panneau n'est jamais uniforme. */
  return (1.0 - smoothstep(half_ - soft, half_ + soft, abs(d))) * (0.62 + 0.38 * smoothstep(-half_, half_, at < 0.0 ? -d : d));
}

/* Le studio : un cylindre noir autour des lames, avec des bandes debout et une rampe au plafond.
   Le rayon part du point éclairé : une face plane reçoit donc un vrai dégradé, comme en photo. */
float studio(vec3 p, vec3 r) {
  float a = max(dot(r.xz, r.xz), 1e-4);
  float b = dot(p.xz, r.xz);
  float t = (-b + sqrt(max(b * b - a * (dot(p.xz, p.xz) - 9.0), 0.0))) / a;
  vec3 h = p + r * t;
  float az = atan(h.x, h.z) + uLight.x - 0.05 * (h.y - 0.5);
  float strips =
      0.90 * strip(az, -2.10, 0.22, 0.05) + 0.75 * strip(az, -1.42, 0.13, 0.05)
    + 1.45 * strip(az, -0.90, 0.20, 0.035) + 0.22 * strip(az, -0.60, 0.035, 0.02) + 0.50 * strip(az, -0.30, 0.07, 0.04)
    + 0.60 * strip(az, 0.28, 0.08, 0.05) + 0.26 * strip(az, 0.62, 0.035, 0.02) + 1.60 * strip(az, 0.93, 0.18, 0.03)
    + 0.80 * strip(az, 1.48, 0.14, 0.05) + 1.00 * strip(az, 2.15, 0.22, 0.05)
    + 0.80 * strip(az, 3.14, 0.26, 0.08);
  /* Chaque bande a deux joints sombres : ils font les barres que l'on voit glisser sur les faces courbes. */
  float joint = (1.0 - 0.80 * strip(h.y, -0.62, 0.17, 0.05)) * (1.0 - 0.70 * strip(h.y, 1.75, 0.12, 0.04));
  float tall = smoothstep(-3.6, -1.4, h.y) * (1.0 - smoothstep(2.4, 4.6, h.y));
  float light = 0.012 + 0.05 * smoothstep(-0.2, 0.9, r.y) + strips * tall * joint;
  /* Rampe au plafond, pour les plis tournés vers le ciel. */
  float c = r.y > 0.01 ? (3.4 - p.y) / r.y : 1e3;
  vec3 q = p + r * c;
  light += 1.1 * (1.0 - smoothstep(0.15, 0.45, abs(q.z - 1.3 - uLight.y))) * (1.0 - smoothstep(1.6, 2.6, abs(q.x))) * step(0.01, r.y);
  return light;
}

float grain(vec2 p) { return fract(52.9829189 * fract(dot(p, vec2(0.06711056, 0.00583715)))); }

float shine(vec3 n, vec3 eye) {
  float facing = clamp(dot(n, eye), 0.0, 1.0);
  return studio(vPos, reflect(-eye, n)) * (0.82 + 0.18 * pow(1.0 - facing, 5.0));
}

void main() {
  /* Une arête vive n'existe pas : elle est adoucie sur une largeur de métal, ou d'un pixel si elle est plus fine. */
  float bevel = max(1.9, 2.0 * uPixel);
  vec3 eye = normalize(uEye - vPos);
  float crest = 1.0 - smoothstep(0.45 * bevel, bevel, vDist.y);
  float edge = 0.6 * (1.0 - smoothstep(0.35 * bevel, 0.9 * bevel, vDist.x));
  /* On mélange les lumières et non les normales : entre deux faces, le reflet ne saute pas d'un pixel à l'autre. */
  float light = shine(normalize(vNormal), eye);
  if (crest > 0.0) light = mix(light, shine(normalize(vCrest), eye), crest);
  if (edge > 0.0) light = mix(light, shine(normalize(vNormal + vEdge), eye), edge);
  /* Le bas des lames reçoit moins de lumière, près du sol noir. */
  light *= 0.72 + 0.28 * smoothstep(0.0, 0.30, vUp);
  /* Réponse d'une pellicule, puis sRGB. */
  light = light * (2.51 * light + 0.03) / (light * (2.43 * light + 0.59) + 0.14);
  light = pow(clamp(light, 0.0, 1.0), 1.0 / 2.2);
  light += (grain(gl_FragCoord.xy) - 0.5) / 160.0;
  /* Dans le sol poli, l'image s'éteint en s'éloignant. */
  float alpha = uMirror < 0.0 ? 0.34 * pow(1.0 - smoothstep(0.0, 0.24, vUp), 1.5) : 1.0;
  color = vec4(vec3(light) * alpha, alpha);
}`;

type Mat = number[];
const multiply = (a: Mat, b: Mat): Mat => Array.from({ length: 16 }, (_, i) => [0, 1, 2, 3].reduce((s, k) => s + a[k * 4 + (i % 4)] * b[(i >> 2) * 4 + k], 0));

export type Pose = {
  /** Angle des lames, en radians. */
  turn: number;
  /** Hauteur de l'œil au-dessus du milieu, en hauteurs de sommet. */
  rise: number;
  /** Déplacement des lumières. */
  light: number;
};

/** Hauteur visible, en hauteurs de sommet : la marque, un peu d'air, et son reflet au sol. */
const FRAME = { top: 1.06, bottom: -0.3 };
export const FRAME_RATIO = FRAME.top - FRAME.bottom;

export function createScene(canvas: HTMLCanvasElement) {
  const gl = canvas.getContext("webgl2", { alpha: true, antialias: true, premultipliedAlpha: true, powerPreference: "low-power" });
  if (!gl) return null;
  const program = gl.createProgram();
  for (const [type, source] of [[gl.VERTEX_SHADER, VERTEX], [gl.FRAGMENT_SHADER, FRAGMENT]] as const) {
    const shader = gl.createShader(type)!;
    gl.shaderSource(shader, source);
    gl.compileShader(shader);
    gl.attachShader(program, shader);
    gl.deleteShader(shader);
  }
  gl.linkProgram(program);
  if (!gl.getProgramParameter(program, gl.LINK_STATUS)) {
    console.warn("Logo en volume : rendu impossible.", gl.getProgramInfoLog(program), ...(gl.getAttachedShaders(program) ?? []).map((s) => gl.getShaderInfoLog(s)));
    return null;
  }
  gl.useProgram(program);
  const at = (name: string) => gl.getUniformLocation(program, name);
  const u = { camera: at("uCamera"), turn: at("uTurn"), mirror: at("uMirror"), eye: at("uEye"), light: at("uLight"), pixel: at("uPixel") };

  const data = mesh();
  const buffer = gl.createBuffer();
  gl.bindBuffer(gl.ARRAY_BUFFER, buffer);
  gl.bufferData(gl.ARRAY_BUFFER, data, gl.STATIC_DRAW);
  [3, 3, 3, 3, 2].reduce((offset, size, i) => {
    gl.enableVertexAttribArray(i);
    gl.vertexAttribPointer(i, size, gl.FLOAT, false, STRIDE * 4, offset * 4);
    return offset + size;
  }, 0);
  gl.enable(gl.DEPTH_TEST);
  gl.enable(gl.BLEND);
  gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA);
  gl.clearColor(0, 0, 0, 0);

  const DISTANCE = 4.2;
  return {
    draw({ turn, rise, light }: Pose) {
      const { width, height } = canvas;
      if (!width || !height) return;
      gl.viewport(0, 0, width, height);
      gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT);
      // La chambre d'un photographe d'architecture : l'œil monte, les verticales restent droites.
      const middle = (FRAME.top + FRAME.bottom) / 2;
      const y = middle + rise;
      const [near, far] = [DISTANCE - 1, DISTANCE + 1];
      const h = (FRAME_RATIO / 2) * (near / DISTANCE);
      const w = (h * width) / height;
      const shift = -rise * (near / DISTANCE);
      const [t, b] = [shift + h, shift - h];
      const projection = [near / w, 0, 0, 0, 0, (2 * near) / (t - b), 0, 0, 0, (t + b) / (t - b), -(far + near) / (far - near), -1, 0, 0, (-2 * far * near) / (far - near), 0];
      const view = [1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1, 0, 0, -y, -DISTANCE, 1];
      gl.uniformMatrix4fv(u.camera, false, multiply(projection, view));
      gl.uniform2f(u.turn, Math.cos(turn), Math.sin(turn));
      gl.uniform2f(u.light, light, 0);
      gl.uniform1f(u.pixel, (HEIGHT * FRAME_RATIO) / height);
      for (const mirror of [-1, 1]) {
        gl.uniform1f(u.mirror, mirror);
        // Vu dans le sol, le volume est regardé d'en dessous.
        gl.uniform3f(u.eye, 0, mirror * y, DISTANCE);
        gl.drawArrays(gl.TRIANGLES, 0, data.length / STRIDE);
      }
    },
    dispose() {
      gl.deleteBuffer(buffer);
      gl.deleteProgram(program);
      gl.getExtension("WEBGL_lose_context")?.loseContext();
    },
  };
}

export const RATIO = (2 * HALF) / HEIGHT;
