import { NextResponse } from "next/server";
import { getServerSession } from "next-auth/next";
import sharp from "sharp";
import {
  authOptions,
  DEFAULT_FAL_KEY,
  DEFAULT_MUAPI_KEY,
  getReplicateToken,
  getElevenLabsApiKey,
  DEFAULT_ELEVENLABS_VOICE_ID,
  isServerMasterKey,
  isAdminEmail,
} from "@/lib/auth";
import {
  resolveElevenLabsSpeed,
  resolveElevenLabsVoiceId,
  synthesizeSpeechElevenLabs,
  uploadAudioToReplicateFiles,
  ensureReplicateMediaUrl,
} from "@/lib/elevenlabs";
import { TIMELINE_TRANSITIONS } from "@/lib/ugcore-v3";
import { formatCreationResponse } from "@/lib/creations";
import {
  safeGetUserBalance,
  safeGetUserCustomApiKey,
  safeCreateCreation,
  safeDeductCredits,
} from "@/lib/runtime-store";

export const dynamic = "force-dynamic";
export const maxDuration = 60;

const REPLICATE_MODEL_MAP = {
  "wan-s2v": "wan-video/wan-2.2-s2v",
  "veo-3-fast": "google/veo-3.1-fast",
  "omni-human": "bytedance/omni-human",
  "ltx-video": "lightricks/ltx-video:8c47da666861d081eeb4d1261853087de23923a268a69b63febdf5dc1dee08e4",
  "sync-lipsync": "cjwbw/sadtalker:a519cc0cfebaaeade068b23899165a11ec76aaa1d2b313d40d214f204ec957a3",
  "cogvideox-5b": "lucataco/cogvideox-5b:04e6378e99b0c202517865768cf3d5f9923838421b1933ec09c3143c72b8c566",
  "hunyuan-video": "lightricks/ltx-video:8c47da666861d081eeb4d1261853087de23923a268a69b63febdf5dc1dee08e4",
  "animatediff-v3": "lightricks/ltx-video:8c47da666861d081eeb4d1261853087de23923a268a69b63febdf5dc1dee08e4",
  "stable-video-diffusion": "stability-ai/stable-video-diffusion:3f0457e4619daac51203dedb472816fd449cb99edfe01c21a16664c3e69f183f",
  "fast-svd": "lightricks/ltx-video:8c47da666861d081eeb4d1261853087de23923a268a69b63febdf5dc1dee08e4",
  "seedance-2": "lightricks/ltx-video:8c47da666861d081eeb4d1261853087de23923a268a69b63febdf5dc1dee08e4",
  "grok-video": "lightricks/ltx-video:8c47da666861d081eeb4d1261853087de23923a268a69b63febdf5dc1dee08e4",
  "veo-3-1": "lightricks/ltx-video:8c47da666861d081eeb4d1261853087de23923a268a69b63febdf5dc1dee08e4",
  "happy-horse": "lightricks/ltx-video:8c47da666861d081eeb4d1261853087de23923a268a69b63febdf5dc1dee08e4",
};

const FAL_MODEL_MAP = {
  "sync-lipsync": "fal-ai/sync-lipsync",
  "ltx-video": "fal-ai/ltx-video",
  "cogvideox-5b": "fal-ai/cogvideox-5b",
  "hunyuan-video": "fal-ai/hunyuan-video",
  "animatediff-v3": "fal-ai/ltx-video",
  "stable-video-diffusion": "fal-ai/fast-svd",
  "fast-svd": "fal-ai/fast-svd",
  "seedance-2": "fal-ai/ltx-video",
  "grok-video": "fal-ai/cogvideox-5b",
  "veo-3-1": "fal-ai/hunyuan-video",
  "happy-horse": "fal-ai/ltx-video",
};

const MODEL_ENDPOINTS = {
  "wan-s2v": {
    imageToVideo: "/api/v1/wan-s2v-image-to-video",
    textToVideo: "/api/v1/wan-s2v-text-to-video",
    imageField: "image",
    minDuration: 3,
    maxDuration: 15,
    defaultDuration: 8,
    isOpenSource: false,
  },
  "veo-3-fast": {
    imageToVideo: "/api/v1/veo3-fast-image-to-video",
    textToVideo: "/api/v1/veo3-fast-text-to-video",
    imageField: "image",
    minDuration: 4,
    maxDuration: 8,
    defaultDuration: 8,
    isOpenSource: false,
  },
  "omni-human": {
    imageToVideo: "/api/v1/omni-human-image-to-video",
    textToVideo: "/api/v1/omni-human-text-to-video",
    imageField: "image",
    minDuration: 3,
    maxDuration: 15,
    defaultDuration: 8,
    isOpenSource: false,
  },
  "sync-lipsync": {
    imageToVideo: "/api/v1/sync-lipsync-image-to-video",
    textToVideo: "/api/v1/sync-lipsync-text-to-video",
    imageField: "image_url",
    minDuration: 3,
    maxDuration: 15,
    defaultDuration: 5,
    isOpenSource: false,
  },
  "grok-video": {
    imageToVideo: "/api/v1/grok-imagine-image-to-video",
    textToVideo: "/api/v1/grok-imagine-text-to-video",
    imageField: "images_list",
    minDuration: 6,
    maxDuration: 30,
    defaultDuration: 6,
  },
  "veo-3-1": {
    imageToVideo: "/api/v1/veo3.1-image-to-video",
    textToVideo: "/api/v1/veo3.1-text-to-video",
    imageField: "image_url",
    minDuration: 8,
    maxDuration: 8,
    defaultDuration: 8,
    fixedDuration: 8,
  },
  "happy-horse": {
    imageToVideo: "/api/v1/happy-horse-1-image-to-video-720p",
    textToVideo: "/api/v1/happy-horse-1-text-to-video-720p",
    imageField: "images_list",
    minDuration: 3,
    maxDuration: 15,
    defaultDuration: 5,
  },
  "seedance-2": {
    imageToVideo: "/api/v1/seedance-2-image-to-video",
    imageField: "images_list",
    minDuration: 4,
    maxDuration: 15,
    defaultDuration: 5,
  },
  "cogvideox-5b": {
    imageToVideo: "/api/v1/cogvideox-5b-image-to-video",
    textToVideo: "/api/v1/cogvideox-5b-text-to-video",
    imageField: "images_list",
    minDuration: 5,
    maxDuration: 10,
    defaultDuration: 6,
    isOpenSource: true,
  },
  "ltx-video": {
    imageToVideo: "/api/v1/ltx-video-image-to-video",
    textToVideo: "/api/v1/ltx-video-text-to-video",
    imageField: "images_list",
    minDuration: 5,
    maxDuration: 10,
    defaultDuration: 5,
    isOpenSource: true,
  },
  "animatediff-v3": {
    imageToVideo: "/api/v1/animatediff-v3-image-to-video",
    textToVideo: "/api/v1/animatediff-v3-text-to-video",
    imageField: "images_list",
    minDuration: 4,
    maxDuration: 16,
    defaultDuration: 5,
    isOpenSource: true,
  },
  "hunyuan-video": {
    imageToVideo: "/api/v1/hunyuan-video-image-to-video",
    textToVideo: "/api/v1/hunyuan-video-text-to-video",
    imageField: "images_list",
    minDuration: 5,
    maxDuration: 10,
    defaultDuration: 5,
    isOpenSource: true,
  },
  "stable-video-diffusion": {
    imageToVideo: "/api/v1/svd-xt-image-to-video",
    textToVideo: null,
    imageField: "images_list",
    minDuration: 4,
    maxDuration: 5,
    defaultDuration: 4,
    isOpenSource: true,
  },
};

function clamp(val, min, max) {
  return Math.max(min, Math.min(max, val));
}

function splitDurationIntoChunks(totalDuration, model) {
  if (model.fixedDuration) {
    const count = Math.max(
      1,
      Math.min(20, Math.round(totalDuration / model.fixedDuration))
    );
    return new Array(count).fill(model.fixedDuration);
  }

  if (totalDuration <= model.maxDuration) {
    return [clamp(totalDuration, model.minDuration, model.maxDuration)];
  }

  const count = Math.max(
    2,
    Math.min(20, Math.ceil(totalDuration / model.maxDuration))
  );
  const base = Math.floor(totalDuration / count);
  const remainder = totalDuration % count;

  return Array.from({ length: count }, (_, idx) => {
    const raw = idx < remainder ? base + 1 : base;
    return clamp(raw, model.minDuration, model.maxDuration);
  });
}

function splitPromptAcrossSegments(prompt, segmentCount) {
  if (segmentCount <= 1) return [prompt];

  const paragraphs = prompt
    .split(/\n+/)
    .map((line) => line.trim())
    .filter(Boolean);

  if (paragraphs.length >= segmentCount) {
    const result = [];
    const perSegment = paragraphs.length / segmentCount;
    for (let i = 0; i < segmentCount; i++) {
      const start = Math.floor(i * perSegment);
      const end =
        i === segmentCount - 1
          ? paragraphs.length
          : Math.floor((i + 1) * perSegment);
      const chunkText = paragraphs
        .slice(start, Math.max(start + 1, end))
        .join(" ");
      result.push(chunkText);
    }
    return result;
  }

  const sentences = prompt
    .split(/(?<=[.!?])\s+/)
    .map((s) => s.trim())
    .filter(Boolean);

  if (sentences.length >= segmentCount) {
    const result = [];
    const perSegment = sentences.length / segmentCount;
    for (let i = 0; i < segmentCount; i++) {
      const start = Math.floor(i * perSegment);
      const end =
        i === segmentCount - 1
          ? sentences.length
          : Math.floor((i + 1) * perSegment);
      const chunkText = sentences
        .slice(start, Math.max(start + 1, end))
        .join(" ");
      result.push(chunkText);
    }
    return result;
  }

  return Array.from(
    { length: segmentCount },
    (_, i) =>
      `${prompt} (Continuous scene part ${i + 1} of ${segmentCount}, maintaining same character and setting)`
  );
}

function buildSegments({
  prompt,
  settings,
  scenes,
  model,
  consistencyDirective = "",
}) {
  const prefix = consistencyDirective ? `${consistencyDirective} ` : "";

  const validScenes = Array.isArray(scenes)
    ? scenes
        .map((s) => ({
          prompt: typeof s?.prompt === "string" ? s.prompt.trim() : "",
          duration:
            typeof s?.duration === "number" ? s.duration : model.defaultDuration,
          transition: typeof s?.transition === "string" ? s.transition : "cut",
        }))
        .filter((s) => s.prompt.length > 0)
    : [];

  if (validScenes.length > 0) {
    const expanded = [];
    for (const scene of validScenes) {
      const transObj = TIMELINE_TRANSITIONS.find(
        (t) => t.id === scene.transition
      );
      const transDirective = transObj
        ? ` [Transition: ${transObj.directive}]`
        : "";
      const durations = splitDurationIntoChunks(scene.duration, model);
      const prompts = splitPromptAcrossSegments(scene.prompt, durations.length);
      durations.forEach((dur, idx) => {
        let p = `${prefix}${prompts[idx] || scene.prompt}${transDirective}`.trim();
        if (
          (p.includes('"') || /speaking/i.test(p) || /voz/i.test(p)) &&
          !/pace|unhurried|pausad|calm|slowly/i.test(p)
        ) {
          p = `${p} [Lip-sync & Voice: speaking slowly at a calm, unhurried, relaxed pace with clear deliberate pauses between sentences]`;
        }
        expanded.push({
          prompt: p,
          duration: dur,
        });
      });
    }
    return expanded.slice(0, 20);
  }

  const requestedDuration =
    typeof settings.duration === "number"
      ? settings.duration
      : model.defaultDuration;
  const durations = splitDurationIntoChunks(requestedDuration, model);
  const prompts = splitPromptAcrossSegments(prompt, durations.length);

  return durations.map((dur, idx) => {
    let p = `${prefix}${prompts[idx] || prompt}`.trim();
    if (
      (p.includes('"') || /speaking/i.test(p) || /voz/i.test(p)) &&
      !/pace|unhurried|pausad|calm|slowly/i.test(p)
    ) {
      p = `${p} [Lip-sync & Voice: speaking slowly at a calm, unhurried, relaxed pace with clear deliberate pauses between sentences]`;
    }
    return {
      prompt: p,
      duration: dur,
    };
  });
}

function extractSpeechDialogue(promptText, userScript = "") {
  // 1. Si el usuario proporcionó un guion directo en la UI, usarlo prioritariamente
  if (userScript && typeof userScript === "string" && userScript.trim().length > 3) {
    return userScript.trim().slice(0, 500);
  }

  if (!promptText || typeof promptText !== "string") {
    return "Hola, te doy la bienvenida. Hoy quiero compartir contigo este producto increíble.";
  }

  // 2. Extraer si hay texto entre comillas (el guion hablado explícito)
  const quoteMatches = promptText.match(/"([^"]{4,})"/g);
  if (quoteMatches && quoteMatches.length > 0) {
    const combinedQuotes = quoteMatches
      .map((q) => q.replace(/"/g, "").trim())
      .filter((q) => q.length > 0)
      .join(" ");
    if (combinedQuotes.length >= 5) {
      return combinedQuotes.slice(0, 500);
    }
  }

  // 3. Extraer después de "Guion:", "Script:", "Voz:", "Diálogo:", o frases habladas
  const scriptRegex = /(?:guion|script|di[aá]logo|voz|texto|mensaje|speech)\s*:\s*([^\n\r]+)/i;
  const scriptMatch = promptText.match(scriptRegex);
  if (scriptMatch && scriptMatch[1] && scriptMatch[1].trim().length >= 5) {
    return scriptMatch[1].trim().slice(0, 500);
  }

  // 4. Limpieza de directivas técnicas de cámara, estudio y renderizado
  let cleaned = promptText
    .replace(/\[.*?\]/g, "")
    .replace(/@image\d+[^,.]*[,.]?/gi, "")
    .replace(/Photorealistic Digital Twin[^.]*\./gi, "")
    .replace(/Audio Synthesizer:[^.]*\./gi, "")
    .replace(/Virtual Studio:[^.]*\./gi, "")
    .replace(/Compositing:[^.]*\./gi, "")
    .replace(/Voice pacing:[^.]*\./gi, "")
    .replace(/Voice:[^.]*\./gi, "")
    .replace(/Lip-sync:[^.]*\./gi, "")
    .replace(/Speaking in.*?deliberate pauses:?/gi, "")
    .replace(/The influencer[^.]*\./gi, "")
    .replace(/Shot style:[^.]*\./gi, "")
    .replace(/Lighting:[^.]*\./gi, "")
    .replace(/Camera:[^.]*\./gi, "")
    .replace(/\s+/g, " ")
    .trim();

  if (cleaned.length >= 6) {
    return cleaned.slice(0, 500);
  }

  return promptText.slice(0, 300);
}

/**
 * Combina la foto de fondo, el avatar (creador) y opcionalmente una tarjeta de producto
 * para producir una sola imagen vertical 9:16 (720x1280) que servirá como source_image para SadTalker / LTX-Video.
 */
async function compositeAvatarWithBackground({
  avatarUrl,
  backgroundUrl,
  productUrl = null,
  replicateToken = "",
  width = 720,
  height = 1280,
}) {
  if (!backgroundUrl && !productUrl) {
    return avatarUrl;
  }

  try {
    async function fetchBuffer(url) {
      if (!url || typeof url !== "string") return null;
      if (url.startsWith("data:")) {
        const base64Data = url.split(",")[1];
        return Buffer.from(base64Data, "base64");
      }
      const headers = {};
      if (url.startsWith("https://api.replicate.com/") && replicateToken) {
        headers.Authorization = `Bearer ${replicateToken}`;
      }
      const res = await fetch(url, { headers });
      if (!res.ok) {
        console.warn(`[COMPOSITE_FETCH_FAILED] ${res.status} for ${url.slice(0, 80)}`);
        return null;
      }
      return Buffer.from(await res.arrayBuffer());
    }

    const [backgroundBuffer, avatarBuffer, productBuffer] = await Promise.all([
      fetchBuffer(backgroundUrl),
      fetchBuffer(avatarUrl),
      fetchBuffer(productUrl),
    ]);

    if (!avatarBuffer) {
      return avatarUrl || backgroundUrl;
    }

    // Lienzo base: si hay fondo, redimensionar a 720x1280
    let baseCanvas;
    if (backgroundBuffer) {
      baseCanvas = sharp(backgroundBuffer)
        .resize(width, height, { fit: "cover", position: "center" })
        .toFormat("png");
    } else {
      baseCanvas = sharp({
        create: {
          width,
          height,
          channels: 4,
          background: { r: 20, g: 20, b: 25, alpha: 1 },
        },
      }).toFormat("png");
    }

    const composites = [];

    // Detectar si el avatar es recorte PNG con transparencia real o foto opaca (JPEG/PNG sólido)
    const rawAvatarMeta = await sharp(avatarBuffer).metadata();
    const isTransparentCutout =
      rawAvatarMeta.format === "png" && Boolean(rawAvatarMeta.hasAlpha);

    if (isTransparentCutout || !backgroundBuffer) {
      // Recorte transparente o sin fondo: plano medio amplio
      const avatarWidth = Math.round(width * 0.85);
      const avatarHeight = Math.round(height * 0.78);

      const resizedAvatar = await sharp(avatarBuffer)
        .resize(avatarWidth, avatarHeight, {
          fit: "contain",
          background: { r: 0, g: 0, b: 0, alpha: 0 },
        })
        .toFormat("png")
        .toBuffer();

      const avatarMeta = await sharp(resizedAvatar).metadata();
      const finalAvWidth = avatarMeta.width || avatarWidth;
      const finalAvHeight = avatarMeta.height || avatarHeight;
      const avatarLeft = Math.round((width - finalAvWidth) / 2);
      const avatarTop = Math.round(height - finalAvHeight);

      composites.push({
        input: resizedAvatar,
        left: Math.max(0, avatarLeft),
        top: Math.max(0, avatarTop),
      });
    } else {
      // Foto de creador normal sobre foto de fondo: marco retrato editorial redondeado y limpio
      // para lucir el fondo 9:16 alrededor y mantener el rostro nítido para SadTalker full-frame
      const frameW = Math.round(width * 0.74); // ~532px
      const frameH = Math.round(height * 0.58); // ~742px
      const radius = 40;

      const roundedMask = Buffer.from(
        `<svg width="${frameW}" height="${frameH}"><rect x="0" y="0" width="${frameW}" height="${frameH}" rx="${radius}" ry="${radius}" fill="white"/></svg>`
      );

      const borderOverlay = Buffer.from(
        `<svg width="${frameW}" height="${frameH}"><rect x="3" y="3" width="${frameW - 6}" height="${frameH - 6}" rx="${radius - 2}" ry="${radius - 2}" fill="none" stroke="rgba(255,255,255,0.75)" stroke-width="6"/></svg>`
      );

      const framedAvatar = await sharp(avatarBuffer)
        .resize(frameW, frameH, { fit: "cover", position: "attention" })
        .ensureAlpha()
        .composite([
          { input: roundedMask, blend: "dest-in" },
          { input: borderOverlay, blend: "over" },
        ])
        .toFormat("png")
        .toBuffer();

      const avatarLeft = Math.round((width - frameW) / 2);
      const avatarTop = Math.round(height * 0.23);

      composites.push({
        input: framedAvatar,
        left: Math.max(0, avatarLeft),
        top: Math.max(0, avatarTop),
      });
    }

    // Tarjeta de producto opcional en esquina
    if (productBuffer) {
      const badgeSize = Math.round(width * 0.28); // ~200px
      const resizedProduct = await sharp(productBuffer)
        .resize(badgeSize, badgeSize, {
          fit: "cover",
          position: "center",
        })
        .composite([
          {
            input: Buffer.from(
              `<svg><rect x="0" y="0" width="${badgeSize}" height="${badgeSize}" rx="20" ry="20"/></svg>`
            ),
            blend: "dest-in",
          },
        ])
        .toFormat("png")
        .toBuffer();

      composites.push({
        input: resizedProduct,
        left: width - badgeSize - 24,
        top: 36,
      });
    }

    const finalBuffer = await baseCanvas
      .composite(composites)
      .jpeg({ quality: 90 })
      .toBuffer();

    return `data:image/jpeg;base64,${finalBuffer.toString("base64")}`;
  } catch (err) {
    console.error("[COMPOSITE_AVATAR_ERROR]", err?.message || err);
    return avatarUrl;
  }
}

async function synthesizeSpeechReplicate({ text, replicateToken, voice = "ef_dora" }) {
  const cleanText = (text || "").trim();
  if (!cleanText) {
    throw new Error("No hay texto o diálogo para sintetizar la voz.");
  }

  const postRes = await fetch("https://api.replicate.com/v1/predictions", {
    method: "POST",
    headers: {
      Authorization: `Bearer ${replicateToken}`,
      "Content-Type": "application/json",
      Prefer: "wait=60",
    },
    body: JSON.stringify({
      version: "f559560eb822dc509045f3921a1921234918b91739db4bf3daab2169b71c7a13",
      input: {
        text: cleanText,
        voice,
        speed: 1.0,
      },
    }),
  });

  if (!postRes.ok) {
    const errText = await postRes.text();
    throw new Error(`Error en síntesis de voz Replicate (${postRes.status}): ${errText}`);
  }

  let data = await postRes.json();
  if (data.status === "succeeded" && data.output) {
    return typeof data.output === "string" ? data.output : data.output[0];
  }

  const pollUrl = data.urls?.get || `https://api.replicate.com/v1/predictions/${data.id}`;
  for (let i = 0; i < 30; i++) {
    await new Promise((r) => setTimeout(r, 1000));
    const check = await fetch(pollUrl, {
      headers: { Authorization: `Bearer ${replicateToken}` },
    });
    if (check.ok) {
      data = await check.json();
      if (data.status === "succeeded" && data.output) {
        return typeof data.output === "string" ? data.output : data.output[0];
      }
      if (data.status === "failed" || data.status === "canceled") {
        throw new Error(data.error || "Falló la síntesis de voz en Replicate.");
      }
    }
  }
  throw new Error("Tiempo de espera agotado al sintetizar la voz en Replicate.");
}

const replicateVersionCache = new Map();

async function resolveReplicateModelMeta({ ownerModel, fallbackVersion, replicateToken }) {
  const cached = replicateVersionCache.get(ownerModel);
  if (cached && Date.now() - cached.ts < 30 * 60 * 1000) {
    return cached;
  }

  try {
    const res = await fetch(`https://api.replicate.com/v1/models/${ownerModel}`, {
      headers: { Authorization: `Bearer ${replicateToken}` },
      cache: "no-store",
    });
    if (res.ok) {
      const data = await res.json();
      const latestId = data?.latest_version?.id || null;
      const inputProps =
        data?.latest_version?.openapi_schema?.components?.schemas?.Input?.properties || null;
      if (latestId || inputProps) {
        const entry = { versionId: latestId || fallbackVersion, inputProps, ts: Date.now() };
        replicateVersionCache.set(ownerModel, entry);
        return entry;
      }
    }
  } catch (err) {
    console.warn(`[REPLICATE_META_FALLBACK:${ownerModel}]`, err?.message || err);
  }

  return { versionId: fallbackVersion, inputProps: null, ts: Date.now() };
}

/**
 * Integra de forma fotorrealista el rostro exacto del usuario dentro de la escena creativa
 * descrita en la Caja 1 (Prompt Visual), usando Flux Kontext Pro (~4-5s) antes de animar el video.
 */
async function fusePersonIntoCreativeScene({
  avatarUrl,
  visualPrompt,
  aspectRatio = "9:16",
  replicateToken,
}) {
  if (!avatarUrl || !visualPrompt || visualPrompt.trim().length < 8 || !replicateToken) {
    return null;
  }

  try {
    const uploadedAvatar = await ensureReplicateMediaUrl({
      mediaUrl: avatarUrl,
      replicateToken,
      defaultMime: "image/jpeg",
      filename: "ugcore-avatar-ref.jpg",
    });

    const normalizedAspect =
      aspectRatio === "16:9" || aspectRatio === "9:16" || aspectRatio === "1:1"
        ? aspectRatio
        : "9:16";

    const fusionPrompt = [
      "Preserve the EXACT same person, face, facial features, eyes, hair, and likeness from the reference photo, clearly visible facing the camera in a natural photorealistic medium shot with head, face, and upper torso clearly framed.",
      `Place this exact person seamlessly inside the following newly created scene (DO NOT keep the original photo background; build the full requested setting, environment, lighting, wardrobe, and objects): ${visualPrompt.trim()}.`,
      "Cinematic natural lighting, authentic realistic skin texture, sharp focus on the person's face, vivid commercial film still, no text, no watermarks.",
    ].join(" ");

    const res = await fetch(
      "https://api.replicate.com/v1/models/black-forest-labs/flux-kontext-pro/predictions",
      {
        method: "POST",
        headers: {
          Authorization: `Bearer ${replicateToken}`,
          "Content-Type": "application/json",
          Prefer: "wait=45",
        },
        body: JSON.stringify({
          input: {
            prompt: fusionPrompt,
            input_image: uploadedAvatar,
            aspect_ratio: normalizedAspect,
            output_format: "jpg",
          },
        }),
      }
    );

    if (!res.ok) {
      console.warn(`[SCENE_FUSION_HTTP_${res.status}]`);
      return null;
    }

    const data = await res.json();
    if (data.status === "succeeded" && data.output) {
      return typeof data.output === "string" ? data.output : data.output[0] || null;
    }

    const pollUrl =
      data.urls?.get || (data.id ? `https://api.replicate.com/v1/predictions/${data.id}` : null);
    if (pollUrl) {
      for (let i = 0; i < 20; i++) {
        await new Promise((r) => setTimeout(r, 1000));
        const check = await fetch(pollUrl, {
          headers: { Authorization: `Bearer ${replicateToken}` },
          cache: "no-store",
        });
        if (!check.ok) continue;
        const pollData = await check.json();
        if (pollData.status === "succeeded" && pollData.output) {
          return typeof pollData.output === "string"
            ? pollData.output
            : pollData.output[0] || null;
        }
        if (pollData.status === "failed" || pollData.status === "canceled") {
          break;
        }
      }
    }
  } catch (err) {
    console.warn("[SCENE_FUSION_FALLBACK]", err?.message || err);
  }

  return null;
}

function buildSadTalkerInput({ sourceImage, drivenAudio, inputProps }) {
  const input = {
    source_image: sourceImage,
    driven_audio: drivenAudio,
  };

  if (inputProps && typeof inputProps === "object") {
    if ("preprocess" in inputProps) input.preprocess = "full";
    if ("still" in inputProps) input.still = true;
    else if ("still_mode" in inputProps) input.still_mode = true;
    if ("enhancer" in inputProps) input.enhancer = "gfpgan";
    else if ("use_enhancer" in inputProps) input.use_enhancer = true;
    if ("use_eyeblink" in inputProps) input.use_eyeblink = true;
    if ("size_of_image" in inputProps) input.size_of_image = 256;
    return input;
  }

  // Fallback seguro compatible con cjwbw/sadtalker:a519cc0c...
  return {
    ...input,
    preprocess: "full",
    still: true,
    enhancer: "gfpgan",
  };
}

async function createReplicateOfficialPrediction({
  ownerModel,
  fallbackVersion = null,
  input,
  replicateToken,
}) {
  // 1. Intentar endpoint oficial de Replicate (/v1/models/{owner}/{name}/predictions)
  let res = await fetch(
    `https://api.replicate.com/v1/models/${ownerModel}/predictions`,
    {
      method: "POST",
      headers: {
        Authorization: `Bearer ${replicateToken}`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify({ input }),
    }
  );

  // 2. Si el modelo requiere versión explícita (modelos comunitarios), resolver latest_version.id
  if (res.status === 404 || res.status === 422) {
    const meta = await resolveReplicateModelMeta({
      ownerModel,
      fallbackVersion,
      replicateToken,
    });
    if (meta?.versionId) {
      res = await fetch("https://api.replicate.com/v1/predictions", {
        method: "POST",
        headers: {
          Authorization: `Bearer ${replicateToken}`,
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          version: meta.versionId,
          input,
        }),
      });
    }
  }

  if (!res.ok) {
    const errText = await res.text();
    let detail = errText;
    try {
      const parsed = JSON.parse(errText);
      detail = parsed.detail || parsed.error || errText;
    } catch (_) {}
    if (res.status === 401) {
      throw new Error(
        "Error de autenticación en el motor de video. Verifica la configuración del servidor."
      );
    }
    if (res.status === 402) {
      throw new Error(
        "Saldo temporalmente agotado en el motor de video. Contacta al administrador."
      );
    }
    throw new Error(`Error en el motor UGCore (${res.status}): ${detail}`);
  }

  const data = await res.json();
  if (!data?.id) {
    throw new Error("El motor de video no devolvió un identificador de tarea válido.");
  }
  return data.id;
}

function calculateCreditsForDuration(modelId, duration) {
  if (modelId === "wan-s2v") return 15;
  if (modelId === "omni-human") return 25;
  if (modelId === "veo-3-fast" || modelId === "veo-3-1") {
    const clips = Math.max(1, Math.ceil((Number(duration) || 8) / 8));
    return clips * 60;
  }
  if (modelId === "sync-lipsync") return 8;
  if (modelId === "ltx-video") return 8;
  return 10;
}

export async function POST(req) {
  try {
    const session = await getServerSession(authOptions);
    const body = await req.json();
    const isSandboxRequested = Boolean(
      body.sandbox === true ||
      body.isSandbox === true ||
      body.testMode === true ||
      req.headers.get("x-sandbox-mode") === "true"
    );

    const providedEmail = (
      body.email ||
      body.userEmail ||
      req.headers.get("x-user-email") ||
      ""
    ).toLowerCase().trim();
    const providedAdminKey = (
      body.adminKey ||
      body.adminPassword ||
      req.headers.get("x-admin-key") ||
      ""
    ).trim();

    const candidateEmail = session?.user?.email || providedEmail;
    const isAdmin = Boolean(
      session?.user?.isAdmin ||
      session?.user?.role === "admin" ||
      isAdminEmail(candidateEmail) ||
      (providedAdminKey && isServerMasterKey(providedAdminKey))
    );

    if (!session?.user && !isAdmin && !isSandboxRequested) {
      return NextResponse.json(
        {
          error:
            "Inicia sesión o activa tu Demo Gratis (+300 CR) para generar videos.",
        },
        { status: 401 }
      );
    }

    const activeUser = session?.user || {
      id: isAdmin ? "admin-obsifem" : "guest_" + Math.random().toString(36).slice(2, 9),
      name: isAdmin ? "Administrador UGCore" : "Invitado Demo",
      email: candidateEmail || (isAdmin ? "obsifem@gmail.com" : "guest@ugcorestudio.vercel.app"),
      isAdmin,
      role: isAdmin ? "admin" : "guest",
      credits: isAdmin ? 999999 : 300,
      assignedCredits: isAdmin ? 999999 : 300,
      planId: isAdmin ? "business" : "demo",
      planName: isAdmin ? "Plan Maestro Admin" : "Demo Gratuito",
    };

    const isValidMediaUri = (u) =>
      typeof u === "string" &&
      (u.trim().startsWith("http") || u.trim().startsWith("data:"));

    const { modelId } = body;
    const rawPrompt =
      typeof body.prompt === "string" ? body.prompt.trim() : "";
    const visualPrompt =
      typeof body.visualPrompt === "string" ? body.visualPrompt.trim() : "";
    const userScript =
      typeof body.spokenScript === "string" && body.spokenScript.trim()
        ? body.spokenScript.trim()
        : typeof body.userScript === "string"
        ? body.userScript.trim()
        : "";
    const avatarUrl = isValidMediaUri(body.avatarUrl)
      ? body.avatarUrl.trim()
      : null;
    const sceneAlreadyFused = body.sceneAlreadyFused === true;
    const backgroundUrl = isValidMediaUri(body.backgroundUrl)
      ? body.backgroundUrl.trim()
      : null;
    const productUrls = Array.isArray(body.productUrls)
      ? body.productUrls.filter(isValidMediaUri).map((u) => u.trim())
      : [];
    const voiceEngine =
      typeof body.voiceEngine === "string" ? body.voiceEngine.trim().toLowerCase() : "auto";
    const voiceProfileId =
      typeof body.voiceProfileId === "string" ? body.voiceProfileId.trim() : "";
    const voiceSpeedId =
      typeof body.voiceSpeedId === "string" ? body.voiceSpeedId.trim() : "relaxed";
    const elevenLabsVoiceId =
      typeof body.elevenLabsVoiceId === "string" ? body.elevenLabsVoiceId.trim() : "";
    const clientElKey = (
      (req.headers.get("x-elevenlabs-api-key") || "").trim() ||
      (typeof body.elevenLabsApiKey === "string" ? body.elevenLabsApiKey.trim() : "")
    ).trim();
    const validClientElKey =
      clientElKey.length >= 20 && clientElKey.startsWith("sk_") ? clientElKey : "";
    const elevenLabsApiKey = (getElevenLabsApiKey() || validClientElKey).trim();
    const shouldUseElevenLabs = Boolean(
      elevenLabsApiKey && voiceEngine !== "kokoro"
    );
    const settings =
      body.settings && typeof body.settings === "object" ? body.settings : {};
    const scenes = Array.isArray(body.scenes) ? body.scenes : [];
    const images = Array.isArray(body.images)
      ? body.images.filter(
          (image) => typeof image === "string" && image.trim()
        )
      : [];

    const headerApiKey = req.headers.get("x-custom-api-key");
    const bodyApiKey =
      typeof body.customApiKey === "string" ? body.customApiKey.trim() : "";
    const storedCustomKey = await safeGetUserCustomApiKey({
      userId: activeUser.id,
      email: activeUser.email,
    });
    const rawCustomKey = (
      headerApiKey ||
      bodyApiKey ||
      storedCustomKey ||
      ""
    ).trim();

    const isUsingCustomKey = Boolean(
      !isAdmin && rawCustomKey.length > 0 && !isServerMasterKey(rawCustomKey)
    );

    const isPayingCustomer = Boolean(
      activeUser.planId &&
        activeUser.planId !== "demo" &&
        activeUser.planId !== "free"
    );

    // Motor Oficial: Replicate (Acelerado con NVIDIA) / Fal.ai
    const replicateToken = (
      (rawCustomKey && (rawCustomKey.startsWith("r8_") || !rawCustomKey.startsWith("fal_")))
        ? rawCustomKey
        : getReplicateToken()
    ).trim();

    const falApiKey = (
      (rawCustomKey && rawCustomKey.startsWith("fal_"))
        ? rawCustomKey
        : DEFAULT_FAL_KEY
    ).trim();

    // Preferir Replicate por su velocidad de GPUs NVIDIA y Spend Limits estrictos
    const activeEngine = replicateToken ? "replicate" : (falApiKey ? "fal" : null);

    // Modo Sandbox / Demo: Solo se activa si el usuario lo solicita explícitamente
    const isSandbox = Boolean(
      body.sandbox === true ||
      body.isSandbox === true ||
      body.testMode === true ||
      req.headers.get("x-sandbox-mode") === "true"
    );

    if (!isSandbox && !activeEngine) {
      return NextResponse.json(
        {
          error:
            "No se ha configurado la clave de IA (REPLICATE_API_TOKEN o FAL_KEY). Agrega tu token de Replicate en las Variables de Entorno de Vercel. Si solo deseas probar la interfaz sin consumir saldo, activa el Modo Demostración.",
          needsApiKey: true,
        },
        { status: 400 }
      );
    }

    const model = MODEL_ENDPOINTS[modelId] || MODEL_ENDPOINTS["ltx-video"];
    if (!model) {
      return NextResponse.json(
        { error: "Modelo seleccionado no válido" },
        { status: 400 }
      );
    }

    const consistencyDirective =
      typeof body.consistencyDirective === "string"
        ? body.consistencyDirective.trim()
        : "";

    const segments = buildSegments({
      prompt: rawPrompt || visualPrompt,
      settings,
      scenes,
      model,
      consistencyDirective,
    });

    if (!segments.length || segments.every((s) => !s.prompt)) {
      return NextResponse.json(
        { error: "El guion o prompt es obligatorio" },
        { status: 400 }
      );
    }

    const endpointPath = images.length ? model.imageToVideo : model.textToVideo;
    if (!endpointPath) {
      return NextResponse.json(
        { error: "Este modelo requiere al menos una imagen de referencia" },
        { status: 400 }
      );
    }

    const totalDuration = segments.reduce((sum, seg) => sum + seg.duration, 0);
    const resolution = settings.resolution || "";
    const creditCost = calculateCreditsForDuration(
      modelId,
      totalDuration,
      resolution
    );

    // Check buyer credits safely (never throws prisma.user error)
    const userBalance = await safeGetUserBalance({
      userId: activeUser.id,
      email: activeUser.email,
      isAdmin,
    });

    // MODO PRUEBAS / SANDBOX: Genera videos de prueba inmediatamente con 0 consumo de MuAPI
    if (isSandbox) {
      const sampleLibrary = [
        "https://commondatastorage.googleapis.com/gtv-videos-bucket/sample/ForBiggerBlazes.mp4",
        "https://commondatastorage.googleapis.com/gtv-videos-bucket/sample/ForBiggerEscapes.mp4",
        "https://commondatastorage.googleapis.com/gtv-videos-bucket/sample/ForBiggerFun.mp4",
        "https://commondatastorage.googleapis.com/gtv-videos-bucket/sample/ForBiggerJoy.mp4",
        "https://commondatastorage.googleapis.com/gtv-videos-bucket/sample/WeAreGoingOnBullrun.mp4",
      ];

      const isMulti = segments.length > 1;
      const sampleUrls = segments.map(
        (_, idx) => sampleLibrary[idx % sampleLibrary.length]
      );
      const chosenUrl = isMulti ? JSON.stringify(sampleUrls) : sampleUrls[0];
      const sandboxReqIds = segments.map(
        (_, idx) => `sandbox_req_${Date.now()}_${idx + 1}`
      );

      const combinedPrompt =
        rawPrompt ||
        segments.map((s, idx) => `[Escena ${idx + 1}] ${s.prompt}`).join("\n");

      const creation = await safeCreateCreation({
        userId: activeUser.id,
        userEmail: activeUser.email,
        prompt: combinedPrompt,
        requestIds: sandboxReqIds,
        modelId,
        aspectRatio: settings.aspect_ratio || "9:16",
        resolution: settings.resolution || "720p",
        duration: totalDuration,
        mode: settings.mode || "normal",
        images,
        status: "completed",
        url: chosenUrl,
      });

      const formattedCreation = formatCreationResponse(creation);

      return NextResponse.json({
        success: true,
        ...formattedCreation,
        creationId: creation.id,
        status: "completed",
        sandbox: true,
        segmentsTotal: segments.length,
        totalDuration,
        remainingCredits: userBalance?.credits || 999999,
        message:
          "Video generado exitosamente en Modo Pruebas sin consumir créditos de MuAPI.",
      });
    }

    if (!isAdmin && !isUsingCustomKey) {
      const availableCredits =
        typeof userBalance?.credits === "number"
          ? userBalance.credits
          : typeof activeUser.credits === "number"
          ? activeUser.credits
          : 0;

      if (availableCredits < creditCost) {
        return NextResponse.json(
          {
            error: `Créditos insuficientes. Este video requiere ${creditCost} créditos y tienes ${availableCredits} créditos disponibles. Ve a Precios (/pricing) para recargar tu paquete.`,
          },
          { status: 403 }
        );
      }
    }

    // Enviar cada escena al motor activo (Replicate acelerado por NVIDIA o Fal.ai)
    const falEndpoint = FAL_MODEL_MAP[modelId] || "fal-ai/ltx-video";
    const requestIds = [];

    // Fallback de avatar si no se proporcionó una imagen
    const DEFAULT_SPIRITUAL_AVATAR = "https://images.unsplash.com/photo-1544005313-94ddf0286df2?auto=format&fit=crop&w=600&q=80";
    const effectiveAvatarUrl = avatarUrl || (images && images.length > 0 ? images[0] : DEFAULT_SPIRITUAL_AVATAR);
    const activeImages = images && images.length > 0 ? images : [effectiveAvatarUrl];

    for (const segment of segments) {
      // =========================================================================
      // RUTA A: UGCORE CINEMA 4K (Veo 3.1 Reference-to-Video + Fusión Creativa de Rostro y Caja 1)
      // =========================================================================
      if (activeEngine === "replicate" && (modelId === "veo-3-fast" || modelId === "veo-3-1")) {
        const sceneVisual =
          visualPrompt ||
          segment.prompt
            .replace(/\[.*?\]/g, "")
            .replace(/Audio Synthesizer:[^.]*\./gi, "")
            .replace(/\s+/g, " ")
            .trim() ||
          "Cinematic hyper-realistic vertical video, warm natural studio light, vivid organic textures, smooth steady camera motion";

        const dialogueLine =
          segments.length === 1 && userScript
            ? userScript
            : "";

        const hasPersonRef = Boolean(avatarUrl && body.useAvatarForVeo !== false);
        const subjectDirective = hasPersonRef
          ? "Feature the EXACT same person and face from the reference image clearly visible on camera in a natural medium close-up shot (eyes, face, and upper body clearly framed), seamlessly living and moving inside this newly created scene—do NOT reproduce a static raw photo."
          : "Create a vivid, dynamic, newly composed cinematic video scene with real camera movement and rich environmental depth—do NOT freeze on a static photo.";

        const speechDirective = dialogueLine
          ? `The presenter looks naturally toward the camera with expressive facial expressions and authentic hand gestures, speaking clearly in warm natural Latin American Spanish with accurate lip-sync, saying: "${dialogueLine}"`
          : "Smooth, lifelike cinematic movement, natural expressions, and rich atmospheric audio.";

        const veoPrompt = `VISUAL SCENE DIRECTION (FOLLOW STRICTLY): ${sceneVisual}. ${subjectDirective} ${speechDirective}`;

        const requestedAspect =
          settings.aspect_ratio === "16:9" || settings.aspect_ratio === "9:16"
            ? settings.aspect_ratio
            : "9:16";

        const allowedDurs = [4, 6, 8];
        const targetDur = Number(segment.duration || settings.duration || 8);
        const snappedDuration = allowedDurs.reduce((prev, curr) =>
          Math.abs(curr - targetDur) < Math.abs(prev - targetDur) ? curr : prev
        );

        const rawRefCandidates = [
          hasPersonRef ? avatarUrl : null,
          backgroundUrl,
          ...productUrls,
        ]
          .filter(Boolean)
          .slice(0, 3);

        let uploadedRefs = [];
        if (rawRefCandidates.length > 0) {
          uploadedRefs = await Promise.all(
            rawRefCandidates.map((refUrl, idx) =>
              ensureReplicateMediaUrl({
                mediaUrl: refUrl,
                replicateToken,
                defaultMime: "image/jpeg",
                filename: `ugcore-veo-ref-${idx + 1}.jpg`,
              })
            )
          );
        }

        let fusedCreativeFrameUrl = null;
        const getOrCreateFusedFrame = async () => {
          if (fusedCreativeFrameUrl) return fusedCreativeFrameUrl;
          if (!hasPersonRef) return null;
          if (sceneAlreadyFused) {
            fusedCreativeFrameUrl = uploadedRefs[0] || avatarUrl;
            return fusedCreativeFrameUrl;
          }
          if (visualPrompt && visualPrompt.length >= 8) {
            fusedCreativeFrameUrl = await fusePersonIntoCreativeScene({
              avatarUrl,
              visualPrompt: sceneVisual,
              aspectRatio: requestedAspect,
              replicateToken,
            });
          }
          return fusedCreativeFrameUrl;
        };

        // Plan ordenado de intentos:
        // 1) Si el usuario ya fusionó su escena en el botón de vista previa -> animar esa escena exacta con veo-3.1-fast
        // 2) Si subió fotos + Caja 1 -> Reference-to-Video (reference_images, SIN bloquear el frame 1 con image)
        // 3) Si reference_images no está disponible en veo-3.1-fast -> fusionar rostro + Caja 1 con Flux Kontext Pro y animar la nueva escena en veo-3.1-fast
        // 4) Fallback final -> google/veo-3.1 (reference_images o escena fusionada)
        const veoPlan = [];
        if (sceneAlreadyFused && uploadedRefs[0]) {
          veoPlan.push({ model: "google/veo-3.1-fast", mode: "approved_frame" });
          veoPlan.push({ model: "google/veo-3.1", mode: "approved_frame" });
        } else if (uploadedRefs.length > 0) {
          veoPlan.push({ model: "google/veo-3.1-fast", mode: "reference_images" });
          if (hasPersonRef && visualPrompt && visualPrompt.length >= 8) {
            veoPlan.push({ model: "google/veo-3.1-fast", mode: "fused_scene_image" });
          }
          veoPlan.push({ model: "google/veo-3.1", mode: "reference_images" });
          if (hasPersonRef) {
            veoPlan.push({ model: "google/veo-3.1", mode: "fused_scene_image" });
          } else {
            veoPlan.push({ model: "google/veo-3.1-fast", mode: "text_only" });
          }
        } else {
          veoPlan.push({ model: "google/veo-3.1-fast", mode: "text_only" });
          veoPlan.push({ model: "google/veo-3.1", mode: "text_only" });
        }

        let repId = null;
        let lastVeoErr = null;

        for (const step of veoPlan) {
          try {
            const veoMeta = await resolveReplicateModelMeta({
              ownerModel: step.model,
              fallbackVersion: null,
              replicateToken,
            });
            const veoProps = veoMeta?.inputProps || null;

            if (step.mode === "reference_images" && veoProps && !("reference_images" in veoProps)) {
              // Este modelo no declara reference_images: saltar al paso siguiente (escena fusionada creativa)
              continue;
            }

            const veoInput = {
              prompt: veoPrompt,
            };

            if (!veoProps || "aspect_ratio" in veoProps) {
              veoInput.aspect_ratio = requestedAspect;
            }
            if (!veoProps || "duration" in veoProps) {
              // reference_images en Veo 3.1 requiere estrictamente duration: 8
              veoInput.duration = step.mode === "reference_images" ? 8 : snappedDuration;
            }
            if (!veoProps || "generate_audio" in veoProps) {
              veoInput.generate_audio = true;
            }

            if (step.mode === "reference_images") {
              veoInput.reference_images = uploadedRefs;
            } else if (step.mode === "approved_frame") {
              veoInput.image = uploadedRefs[0];
            } else if (step.mode === "fused_scene_image") {
              const fusedUrl = await getOrCreateFusedFrame();
              if (!fusedUrl) continue;
              veoInput.image = fusedUrl;
            }

            repId = await createReplicateOfficialPrediction({
              ownerModel: step.model,
              input: veoInput,
              replicateToken,
            });
            break;
          } catch (err) {
            lastVeoErr = err;
            console.warn(`[VEO_STEP_FALLBACK:${step.model}:${step.mode}]`, err?.message || err);
          }
        }

        if (!repId) {
          throw lastVeoErr || new Error("No se pudo iniciar UGCore Cinema 4K.");
        }
        requestIds.push(`rep:veo31fast:${repId}`);
        continue;
      }

      // =========================================================================
      // RUTA B: MODELOS CON VOZ ELEVENLABS + SINCRONIZACIÓN LABIAL / CUERPO
      // (Wan 2.2 S2V Creativo, ByteDance Omni-Human Ultra-Realista, o SadTalker)
      // =========================================================================
      const hasAvatarImage = Boolean(effectiveAvatarUrl);
      const isAudioDrivenModel =
        modelId === "wan-s2v" ||
        modelId === "omni-human" ||
        modelId === "sync-lipsync" ||
        body.creationStyleMode === "avatar" ||
        (hasAvatarImage &&
          modelId !== "ltx-video" &&
          body.creationStyleMode !== "cinematic");

      if (hasAvatarImage && isAudioDrivenModel) {
        try {
          // 1. Extraer SOLO el guion hablado (NUNCA leer el Prompt Visual de Caja 1 en voz alta)
          const spokenText = extractSpeechDialogue(
            segment.prompt,
            segments.length === 1 ? userScript : ""
          );

          // 2. Construir la escena visual respetando la Caja 1 (Prompt Visual) + Rostro real del usuario
          let preparedSceneImage = null;
          if (
            activeEngine === "replicate" &&
            avatarUrl &&
            visualPrompt &&
            visualPrompt.length >= 8 &&
            !sceneAlreadyFused
          ) {
            preparedSceneImage = await fusePersonIntoCreativeScene({
              avatarUrl,
              visualPrompt,
              aspectRatio: settings.aspect_ratio || "9:16",
              replicateToken,
            });
          }

          const compositedImage =
            preparedSceneImage ||
            (await compositeAvatarWithBackground({
              avatarUrl: effectiveAvatarUrl,
              backgroundUrl,
              productUrl: productUrls[0] || null,
              replicateToken,
              width: settings.aspect_ratio === "16:9" ? 960 : 540,
              height: settings.aspect_ratio === "16:9" ? 540 : 960,
            }));

          const finalSourceImage =
            activeEngine === "replicate"
              ? await ensureReplicateMediaUrl({
                  mediaUrl: compositedImage,
                  replicateToken,
                  defaultMime: "image/jpeg",
                  filename: "ugcore-avatar-scene.jpg",
                })
              : compositedImage;

          if (activeEngine === "replicate") {
            // A. Sintetizar la voz HD: prioridad Audio propio > ElevenLabs Multilingual v2 > Kokoro-82M
            const isMale =
              /male|hombre|masculin|alex|carlos|pedro/i.test(segment.prompt) ||
              body.voiceGender === "male" ||
              voiceProfileId.includes("male");

            let audioUrl = body.customVoiceAudioUrl
              ? await ensureReplicateMediaUrl({
                  mediaUrl: body.customVoiceAudioUrl,
                  replicateToken,
                  defaultMime: "audio/mpeg",
                  filename: "ugcore-custom-voice.mp3",
                })
              : null;

            if (!audioUrl && shouldUseElevenLabs) {
              const resolvedVoiceId = resolveElevenLabsVoiceId({
                elevenLabsVoiceId,
                voiceProfileId,
                isMale,
                defaultVoiceId: DEFAULT_ELEVENLABS_VOICE_ID,
              });
              const resolvedSpeed = resolveElevenLabsSpeed(voiceSpeedId);
              const elevenResult = await synthesizeSpeechElevenLabs({
                text: spokenText,
                apiKey: elevenLabsApiKey,
                voiceId: resolvedVoiceId,
                speed: resolvedSpeed,
              });
              audioUrl = await uploadAudioToReplicateFiles({
                buffer: elevenResult.buffer,
                dataUrl: elevenResult.dataUrl,
                replicateToken,
              });
            }

            if (!audioUrl) {
              const chosenVoice = isMale ? "em_alex" : "ef_dora";
              audioUrl = await synthesizeSpeechReplicate({
                text: spokenText,
                replicateToken,
                voice: chosenVoice,
              });
            }

            if (!audioUrl) {
              throw new Error("No se pudo obtener la URL del audio sintetizado.");
            }

            // B1. WAN 2.2 S2V — Avatar Creativo HD que obedece el Prompt Visual (Caja 1) + Audio ElevenLabs (Caja 2)
            if (modelId === "wan-s2v") {
              const creativePrompt =
                visualPrompt ||
                "Vivid realistic commercial UGC presenter speaking warmly to camera, natural hand gestures, subtle expressive head and body movement, soft cinematic studio lighting, shallow depth of field, high detail";

              const wanMeta = await resolveReplicateModelMeta({
                ownerModel: "wan-video/wan-2.2-s2v",
                fallbackVersion: null,
                replicateToken,
              });
              const wanProps = wanMeta?.inputProps || {};
              const wanInput = {
                prompt: creativePrompt,
                image: finalSourceImage,
                audio: audioUrl,
              };
              if ("interpolate" in wanProps) wanInput.interpolate = true;

              const repId = await createReplicateOfficialPrediction({
                ownerModel: "wan-video/wan-2.2-s2v",
                input: wanInput,
                replicateToken,
              });
              requestIds.push(`rep:wans2v:${repId}`);
              continue;
            }

            // B2. BYTEDANCE OMNI-HUMAN — Actuación Humana Ultra-Realista + Audio ElevenLabs
            if (modelId === "omni-human") {
              const repId = await createReplicateOfficialPrediction({
                ownerModel: "bytedance/omni-human",
                input: {
                  image: finalSourceImage,
                  audio: audioUrl,
                },
                replicateToken,
              });
              requestIds.push(`rep:omnihuman:${repId}`);
              continue;
            }

            // B3. SADTALKER — Opción económica rápida
            const sadMeta = await resolveReplicateModelMeta({
              ownerModel: "cjwbw/sadtalker",
              fallbackVersion: "a519cc0cfebaaeade068b23899165a11ec76aaa1d2b313d40d214f204ec957a3",
              replicateToken,
            });
            const sadTalkerInput = buildSadTalkerInput({
              sourceImage: finalSourceImage,
              drivenAudio: audioUrl,
              inputProps: sadMeta.inputProps,
            });

            const repId = await createReplicateOfficialPrediction({
              ownerModel: "cjwbw/sadtalker",
              fallbackVersion: sadMeta.versionId,
              input: sadTalkerInput,
              replicateToken,
            });
            requestIds.push(`rep:sadtalker:${repId}`);
            continue;
          }

          if (activeEngine === "fal") {
            let audioUrl = body.customVoiceAudioUrl || null;

            if (!audioUrl && shouldUseElevenLabs) {
              const isMale =
                /male|hombre|masculin|alex|carlos|pedro/i.test(segment.prompt) ||
                body.voiceGender === "male" ||
                voiceProfileId.includes("male");
              const resolvedVoiceId = resolveElevenLabsVoiceId({
                elevenLabsVoiceId,
                voiceProfileId,
                isMale,
                defaultVoiceId: DEFAULT_ELEVENLABS_VOICE_ID,
              });
              const resolvedSpeed = resolveElevenLabsSpeed(voiceSpeedId);
              const elevenResult = await synthesizeSpeechElevenLabs({
                text: spokenText,
                apiKey: elevenLabsApiKey,
                voiceId: resolvedVoiceId,
                speed: resolvedSpeed,
              });
              audioUrl = elevenResult.dataUrl;
            }

            if (!audioUrl) {
              // 2. Sintetizar la voz en español HD con Fal.ai (Minimax Speech-02-HD)
              const ttsRes = await fetch("https://fal.run/fal-ai/minimax/speech-02-hd", {
                method: "POST",
                headers: {
                  Authorization: `Key ${falApiKey}`,
                  "Content-Type": "application/json",
                },
                body: JSON.stringify({ prompt: spokenText }),
              });

              if (!ttsRes.ok) {
                const ttsErr = await ttsRes.text();
                throw new Error(`Error en síntesis de voz Fal.ai (${ttsRes.status}): ${ttsErr}`);
              }

              const ttsData = await ttsRes.json();
              audioUrl = ttsData?.audio?.url;
            }

            if (!audioUrl) {
              throw new Error("No se devolvió la URL del audio sintetizado.");
            }

            // 3. Animar los labios del avatar con definición y sonido sincronizado (Sync Labs v3)
            const lipsyncRes = await fetch("https://queue.fal.run/fal-ai/sync-lipsync/v3/image-to-video", {
              method: "POST",
              headers: {
                Authorization: `Key ${falApiKey}`,
                "Content-Type": "application/json",
              },
              body: JSON.stringify({
                image_url: finalSourceImage,
                audio_url: audioUrl,
              }),
            });

            if (!lipsyncRes.ok) {
              const lipErr = await lipsyncRes.text();
              throw new Error(`Error en sincronización labial Fal.ai (${lipsyncRes.status}): ${lipErr}`);
            }

            const lipsyncData = await lipsyncRes.json();
            const reqId = lipsyncData.request_id || lipsyncData.id;
            if (reqId) {
              requestIds.push(`fal:fal-ai/sync-lipsync:${reqId}`);
              continue;
            }
          }
        } catch (lipsyncErr) {
          console.error("[LIPSYNC_ERROR]", lipsyncErr?.message || lipsyncErr);
          if (
            modelId === "wan-s2v" ||
            modelId === "omni-human" ||
            modelId === "sync-lipsync"
          ) {
            throw lipsyncErr;
          }
        }
      }

      // 2. MODO CINEMÁTICO / B-ROLL DE PRODUCTO (LTX-Video en Replicate o Fal.ai)
      if (activeEngine === "replicate") {
        const repModel = REPLICATE_MODEL_MAP[modelId] || REPLICATE_MODEL_MAP["ltx-video"];
        const versionId = repModel.includes(":")
          ? repModel.split(":")[1]
          : "8c47da666861d081eeb4d1261853087de23923a268a69b63febdf5dc1dee08e4";

        let cleanVisualPrompt = (visualPrompt || segment.prompt)
          .replace(/\[Lip-sync.*?\]/gi, "")
          .replace(/Audio Synthesizer:[^.]*\./gi, "")
          .replace(/"[^"]*"/g, "")
          .replace(/\s+/g, " ")
          .trim();

        if (!cleanVisualPrompt || cleanVisualPrompt.length < 5) {
          cleanVisualPrompt = "Cinematic product commercial B-roll shot, commercial studio lighting, smooth camera movement, 4k high definition";
        }

        const repInput = {
          prompt: cleanVisualPrompt,
          aspect_ratio:
            settings.aspect_ratio === "16:9" ||
            settings.aspect_ratio === "9:16" ||
            settings.aspect_ratio === "1:1"
              ? settings.aspect_ratio
              : "9:16",
        };

        let bRollImage = productUrls[0] || backgroundUrl || (avatarUrl || null);
        if (avatarUrl && visualPrompt && visualPrompt.length >= 8 && !sceneAlreadyFused) {
          const fusedBRoll = await fusePersonIntoCreativeScene({
            avatarUrl,
            visualPrompt: cleanVisualPrompt,
            aspectRatio: repInput.aspect_ratio,
            replicateToken,
          });
          if (fusedBRoll) bRollImage = fusedBRoll;
        }
        if (bRollImage) {
          const uploadedBRoll = await ensureReplicateMediaUrl({
            mediaUrl: bRollImage,
            replicateToken,
            defaultMime: "image/jpeg",
            filename: "ugcore-cine-scene.jpg",
          });
          repInput.image = uploadedBRoll;
          repInput.input_image = uploadedBRoll;
        }

        const repResponse = await fetch("https://api.replicate.com/v1/predictions", {
          method: "POST",
          headers: {
            Authorization: `Bearer ${replicateToken}`,
            "Content-Type": "application/json",
          },
          body: JSON.stringify({
            version: versionId,
            input: repInput,
          }),
        });

        if (!repResponse.ok) {
          const errText = await repResponse.text();
          let parsedMsg = errText;
          try {
            const errObj = JSON.parse(errText);
            parsedMsg = errObj.detail || errObj.error || errText;
          } catch (_) {}

          if (repResponse.status === 401) {
            throw new Error("Token de Replicate inválido o expirado. Verifica tu REPLICATE_API_TOKEN en Vercel.");
          }
          if (repResponse.status === 402) {
            throw new Error("Saldo agotado o límite de gasto alcanzado en Replicate. Revisa tu panel en replicate.com/account/billing.");
          }
          throw new Error(`Error en Replicate (${repResponse.status}): ${parsedMsg}`);
        }

        const repData = await repResponse.json();
        const repId = repData.id;
        if (!repId) {
          throw new Error("Replicate no devolvió un ID de predicción válido.");
        }
        const safeModelSlug = String(repModel).split(":")[0].replace(/[^A-Za-z0-9_-]/g, "_");
        requestIds.push(`rep:${safeModelSlug}:${repId}`);
        continue;
      }

      // Si el motor activo es Fal.ai para B-Roll:
      const falQueueUrl = `https://queue.fal.run/${falEndpoint}`;
      const falPayload = {
        prompt: segment.prompt,
        aspect_ratio:
          settings.aspect_ratio === "16:9" ||
          settings.aspect_ratio === "9:16" ||
          settings.aspect_ratio === "1:1"
            ? settings.aspect_ratio
            : "9:16",
      };

      if (activeImages.length) {
        falPayload.image_url = activeImages[0];
      }

      const falResponse = await fetch(falQueueUrl, {
        method: "POST",
        headers: {
          Authorization: `Key ${falApiKey}`,
          "Content-Type": "application/json",
        },
        body: JSON.stringify(falPayload),
      });

      if (!falResponse.ok) {
        const errorText = await falResponse.text();
        throw new Error(
          `Error de Fal.ai (${falResponse.status}): ${errorText}`
        );
      }

      const falData = await falResponse.json();
      const falReqId = falData.request_id || falData.id;
      if (!falReqId) {
        throw new Error("Fal.ai no devolvió un ID de tarea válido");
      }
      requestIds.push(`fal:${falEndpoint}:${falReqId}`);
    }

    const combinedPrompt =
      rawPrompt ||
      segments.map((s, idx) => `[Escena ${idx + 1}] ${s.prompt}`).join("\n");

    // Safe creation storage (works with Prisma DB AND stateless fallback if DB is unreachable)
    const creation = await safeCreateCreation({
      userId: activeUser.id,
      userEmail: activeUser.email,
      prompt: combinedPrompt,
      requestIds,
      modelId,
      aspectRatio: settings.aspect_ratio,
      resolution: settings.resolution,
      duration: totalDuration,
      mode: settings.mode,
      images,
    });

    // Deduct buyer credits safely
    if (!isAdmin && !isUsingCustomKey && creditCost > 0) {
      await safeDeductCredits({
        userId: activeUser.id,
        email: activeUser.email,
        amount: creditCost,
      });
    }

    const updatedBalance = await safeGetUserBalance({
      userId: activeUser.id,
      email: activeUser.email,
      isAdmin,
    });

    const formattedCreation = formatCreationResponse(creation);

    return NextResponse.json({
      success: true,
      ...formattedCreation,
      creationId: creation.id,
      requestId: creation.requestId,
      segmentsTotal: requestIds.length,
      totalDuration,
      creditCost,
      remainingCredits: updatedBalance.credits,
    });
  } catch (error) {
    console.error("[GENERATE_ERROR]", error);
    return NextResponse.json(
      { error: error.message || "Error interno al generar el video" },
      { status: 500 }
    );
  }
}
