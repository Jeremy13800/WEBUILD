import type { MediaAsset, MediaKind } from "../types";

/** Limites de la V1 : les images restent dans le navigateur. */
export const MEDIA_LIMITS = {
  maxBytes: 5 * 1024 * 1024,
  maxExtras: 6,
  /** Au-delà, l'image est refusée (protection contre les images malformées ou démesurées). */
  maxSide: 12_000,
  maxPixels: 50_000_000,
  /** Plus grand côté conservé pour l'aperçu, selon l'usage. */
  previewSide: { logo: 800, hero: 1800, extra: 1200 } as Record<MediaKind, number>,
} as const;

export const ACCEPTED_TYPES = ["image/jpeg", "image/png", "image/webp"] as const;
export type AcceptedType = (typeof ACCEPTED_TYPES)[number];

/** Type réel d'après les premiers octets (le type annoncé par le navigateur ne suffit pas). */
export function sniffImageType(head: Uint8Array): AcceptedType | null {
  if (head.length >= 3 && head[0] === 0xff && head[1] === 0xd8 && head[2] === 0xff) return "image/jpeg";
  if (head.length >= 8 && [0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a].every((b, i) => head[i] === b)) return "image/png";
  if (
    head.length >= 12 &&
    String.fromCharCode(...head.slice(0, 4)) === "RIFF" &&
    String.fromCharCode(...head.slice(8, 12)) === "WEBP"
  ) {
    return "image/webp";
  }
  return null;
}

export type MediaCheck = { ok: true; type: AcceptedType } | { ok: false; message: string };

/** Contrôle d'un fichier avant tout traitement : taille, type annoncé et type réel. */
export function checkImageFile(file: { name: string; size: number; type: string }, head: Uint8Array): MediaCheck {
  if (file.size === 0) return { ok: false, message: `« ${file.name} » est vide.` };
  if (file.size > MEDIA_LIMITS.maxBytes) {
    return { ok: false, message: `« ${file.name} » dépasse ${MEDIA_LIMITS.maxBytes / 1024 / 1024} Mo.` };
  }
  const sniffed = sniffImageType(head);
  const declared = (ACCEPTED_TYPES as readonly string[]).includes(file.type);
  if (!sniffed || !declared || sniffed !== file.type) {
    return { ok: false, message: `« ${file.name} » n'est pas une image JPEG, PNG ou WebP valide.` };
  }
  return { ok: true, type: sniffed };
}

export function fitWithin(width: number, height: number, maxSide: number): { width: number; height: number } {
  const scale = Math.min(1, maxSide / Math.max(width, height));
  return { width: Math.max(1, Math.round(width * scale)), height: Math.max(1, Math.round(height * scale)) };
}

let counter = 0;
const nextId = (kind: MediaKind) => `${kind}-${Date.now().toString(36)}-${(counter++).toString(36)}`;

export type MediaResult = { ok: true; asset: MediaAsset } | { ok: false; message: string };

/**
 * Lit, contrôle puis redimensionne une image pour l'aperçu. Le résultat est un
 * Object URL local : rien n'est envoyé à un serveur. Le logo PNG conserve sa
 * transparence ; les photographies sont ré-encodées en WebP.
 */
export async function processImage(file: File, kind: MediaKind): Promise<MediaResult> {
  try {
    const head = new Uint8Array(await file.slice(0, 16).arrayBuffer());
    const check = checkImageFile(file, head);
    if (!check.ok) return check;

    const bitmap = await createImageBitmap(file, { imageOrientation: "from-image" }).catch(() => null);
    if (!bitmap) return { ok: false, message: `« ${file.name} » n'a pas pu être lue : le fichier est peut-être corrompu.` };

    const { width, height } = bitmap;
    if (width > MEDIA_LIMITS.maxSide || height > MEDIA_LIMITS.maxSide || width * height > MEDIA_LIMITS.maxPixels) {
      bitmap.close();
      return { ok: false, message: `« ${file.name} » a une résolution trop élevée (maximum ${MEDIA_LIMITS.maxSide} px de côté).` };
    }

    const target = fitWithin(width, height, MEDIA_LIMITS.previewSide[kind]);
    const keepAlpha = kind === "logo" && check.type !== "image/jpeg";
    let blob: Blob | null = file;
    if (target.width !== width || target.height !== height || check.type !== "image/jpeg") {
      const canvas = document.createElement("canvas");
      canvas.width = target.width;
      canvas.height = target.height;
      const ctx = canvas.getContext("2d");
      if (!ctx) {
        bitmap.close();
        return { ok: false, message: "Votre navigateur ne permet pas de préparer cette image." };
      }
      ctx.drawImage(bitmap, 0, 0, target.width, target.height);
      blob = await new Promise<Blob | null>((resolve) =>
        canvas.toBlob(resolve, keepAlpha ? "image/png" : "image/webp", 0.86),
      );
    }
    const brightness = kind === "hero" ? measureBrightness(bitmap) : undefined;
    bitmap.close();
    if (!blob) return { ok: false, message: `« ${file.name} » n'a pas pu être préparée.` };

    return {
      ok: true,
      asset: { id: nextId(kind), kind, name: file.name.slice(0, 80), width: target.width, height: target.height, url: URL.createObjectURL(blob), brightness },
    };
  } catch {
    return { ok: false, message: `« ${file.name} » n'a pas pu être traitée.` };
  }
}

/**
 * Luminosité des zones claires d'une image (80e centile de la luminance relative, 0 à 1),
 * calculée sur une miniature : rien ne quitte le navigateur.
 */
export function measureBrightness(bitmap: ImageBitmap): number | undefined {
  try {
    const w = 32;
    const h = Math.max(1, Math.round((32 * bitmap.height) / bitmap.width));
    const canvas = document.createElement("canvas");
    canvas.width = w;
    canvas.height = h;
    const ctx = canvas.getContext("2d", { willReadFrequently: true });
    if (!ctx) return undefined;
    ctx.drawImage(bitmap, 0, 0, w, h);
    const data = ctx.getImageData(0, 0, w, h).data;
    const lin = (v: number) => ((v /= 255) <= 0.04045 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4);
    const lums: number[] = [];
    for (let i = 0; i < data.length; i += 4) lums.push(0.2126 * lin(data[i]) + 0.7152 * lin(data[i + 1]) + 0.0722 * lin(data[i + 2]));
    lums.sort((a, b) => a - b);
    return lums[Math.min(lums.length - 1, Math.floor(lums.length * 0.8))];
  } catch {
    return undefined;
  }
}

/**
 * Voile de lisibilité (0 à 0,62) pour une photographie importée sous du texte clair (Signature) :
 * nul pour une image sombre, maximal pour une image très claire. Inconnu : voile moyen.
 */
export function personalScrim(brightness: number | undefined): number {
  if (brightness === undefined) return 0.3;
  return Math.max(0, Math.min(0.62, (brightness - 0.12) * 0.8));
}

export function revokeAsset(asset: MediaAsset | null | undefined) {
  if (asset) URL.revokeObjectURL(asset.url);
}
