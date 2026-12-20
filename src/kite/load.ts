// Loads the patang (a 43 KB model made in Blender) and its papers once per page, for every canvas on it.
// Each paper is RGBA: the colour, and in A how much light gets through (1 = one sheet of tissue).
import { Color, LinearMipmapLinearFilter, Mesh, NoColorSpace, SRGBColorSpace, Texture, Vector3 } from 'three';
import { GLTFLoader } from 'three/examples/jsm/loaders/GLTFLoader.js';
import { MeshoptDecoder } from 'three/examples/jsm/libs/meshopt_decoder.module.js';
import { bake } from './geo';
import type { KiteParts } from './kites';

let parts: Promise<KiteParts> | null = null;

export function loadKiteParts(): Promise<KiteParts> {
  parts ??= new GLTFLoader().setMeshoptDecoder(MeshoptDecoder).loadAsync('/models/patang.glb').then((g) => {
    const s = g.scene; s.updateMatrixWorld(true);
    const root = s.getObjectByName('PKite')!;
    const at = (name: string) => root.worldToLocal(s.getObjectByName(name)!.getWorldPosition(new Vector3()));
    const tail = bake(s.getObjectByName('PTail') as Mesh, root);
    return {
      frame: bake(s.getObjectByName('PFrame') as Mesh, root),
      sail: bake(s.getObjectByName('PSail') as Mesh, root),
      tail,
      knot: at('PKnot'),
      kannaTop: at('PKannaTop'),
      kannaBottom: at('PKannaBottom'),
      tailTop: new Vector3(0, tail.boundingBox!.max.y, (tail.boundingBox!.min.z + tail.boundingBox!.max.z) / 2),
    };
  });
  return parts;
}

// the projects' kites also come at 1024 px, for the one big kite on a page
const BIG = new Set(['swarvani', 'd-design', 'jev-mail', 'shipsafe', 'claude-bootstrap', 'claude-notify', 'commitchain']);
const decoded = new Map<string, Promise<ImageBitmap | HTMLImageElement>>();

// decode once per page; keep the colour as painted (no premultiplied alpha, no colour conversion)
function decode(url: string) {
  let p = decoded.get(url);
  if (!p) {
    p = (async () => {
      try {
        const res = await fetch(url);
        if (!res.ok) throw new Error(`${res.status} ${url}`);
        return await createImageBitmap(await res.blob(), { premultiplyAlpha: 'none', colorSpaceConversion: 'none' });
      } catch {
        return await new Promise<HTMLImageElement>((ok, fail) => {
          const img = new Image(); img.decoding = 'async';
          img.onload = () => ok(img); img.onerror = fail; img.src = url;
        });
      }
    })();
    decoded.set(url, p);
  }
  return p;
}

function texture(img: ImageBitmap | HTMLImageElement, srgb: boolean, anisotropy: number) {
  const t = new Texture(img);
  t.flipY = false;                               // glTF UVs
  t.colorSpace = srgb ? SRGBColorSpace : NoColorSpace;
  t.anisotropy = anisotropy;
  t.minFilter = LinearMipmapLinearFilter;
  t.needsUpdate = true;
  return t;
}

// A kite's paper for one renderer (textures can't be shared between WebGL contexts).
export async function paper(name: string, size = 512, anisotropy = 4): Promise<Texture> {
  const file = size > 512 && BIG.has(name) ? `${name}-1024` : name;
  return texture(await decode(`/textures/patang/${file}.webp`), true, anisotropy);
}

// The crinkles of the tissue, shared by every design.
export async function crinkles(anisotropy = 4): Promise<Texture> {
  return texture(await decode('/textures/patang/paper-normal.webp'), false, anisotropy);
}

// The light every kite canvas uses. Day: the sun behind the kites (they face +z) and a little to the left,
// so the paper glows; soft sky light on the side you see. Night: the moon in the sun's place, dim and cool,
// so the paper glows only faintly; a dark blue sky above; and warm light from below, from the lanterns on
// the strings and the lit city.
type V3 = [number, number, number];
type Light = { sunDir: V3; sun: V3; sky: V3; ground: V3; keyDir: V3; key: V3 };
const LIGHT: Record<'day' | 'night', Light> = {
  day: { sunDir: [-0.3, 0.55, -0.78], sun: [1.0, 0.96, 0.88], sky: [0.6, 0.63, 0.68], ground: [0.5, 0.46, 0.42], keyDir: [-0.55, 0.62, 0.56], key: [0.44, 0.44, 0.43] },
  night: { sunDir: [-0.2, 0.75, -0.62], sun: [0.3, 0.36, 0.52], sky: [0.12, 0.15, 0.25], ground: [0.55, 0.36, 0.18], keyDir: [0.15, -0.55, 0.82], key: [0.34, 0.22, 0.11] },
};

export function daylight() {
  const l = LIGHT.day;
  return {
    uSunDir: { value: new Vector3(...l.sunDir).normalize() },
    uSunColor: { value: new Color(...l.sun) },
    uSkyColor: { value: new Color(...l.sky) },
    uGroundColor: { value: new Color(...l.ground) },
    uKeyDir: { value: new Vector3(...l.keyDir).normalize() },
    uKeyColor: { value: new Color(...l.key) },
  };
}

// switch a canvas's light between day and night in place (every kite's materials share these uniforms)
export function setSkyLight(u: ReturnType<typeof daylight>, night: boolean) {
  const l = night ? LIGHT.night : LIGHT.day;
  u.uSunDir.value.set(...l.sunDir).normalize();
  u.uSunColor.value.setRGB(...l.sun);
  u.uSkyColor.value.setRGB(...l.sky);
  u.uGroundColor.value.setRGB(...l.ground);
  u.uKeyDir.value.set(...l.keyDir).normalize();
  u.uKeyColor.value.setRGB(...l.key);
}
