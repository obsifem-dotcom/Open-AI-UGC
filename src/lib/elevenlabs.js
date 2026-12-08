// ElevenLabs Multilingual v2 Voice Engine for UGCore Studio

export const ELEVENLABS_PROFILE_VOICE_MAP = {
  "es-latam-commercial": "EXAVITQu4vr4xnSDxMaL", // Sarah — Warm, clear, mature female
  "es-latam-female-viral": "Xb7hH8MSUJpSbSDYk0k2", // Alice — Engaging, clear female
  "es-latam-female-young": "cgSgspJ2msm6clMCkdW9", // Jessica — Expressive, young female
  "es-latam-male-dynamic": "TX3LPaxmHKxFdv7VOQHJ", // Liam — Energetic creator male
  "es-latam-male-deep": "pNInz6obpgDQGcFmaJgB", // Adam — Deep authoritative male
  "es-latam-male-young": "iP95p4xoKVk53GoZ742B", // Chris — Casual friendly male
  "es-es-commercial": "XrExE9yKIg1WjnnlVkGX", // Matilda — Editorial female
  "es-es-male-pro": "nPczCjzI2devNBz1zQrb", // Brian — Calm broadcast male
  "en-us-commercial": "EXAVITQu4vr4xnSDxMaL",
  "en-us-male-pro": "TX3LPaxmHKxFdv7VOQHJ",
  "pt-br-commercial": "EXAVITQu4vr4xnSDxMaL",
  "pt-br-male-dynamic": "TX3LPaxmHKxFdv7VOQHJ",
  "fr-fr-commercial": "XrExE9yKIg1WjnnlVkGX",
  "it-it-commercial": "nPczCjzI2devNBz1zQrb",
  "de-de-commercial": "pNInz6obpgDQGcFmaJgB",
};

export const ELEVENLABS_SPEED_MAP = {
  "ultra-slow": 0.78,
  relaxed: 0.85,
  calm: 0.92,
  natural: 1.0,
};

export function resolveElevenLabsVoiceId({
  elevenLabsVoiceId = "",
  voiceProfileId = "",
  isMale = false,
  defaultVoiceId = "",
} = {}) {
  if (typeof elevenLabsVoiceId === "string" && elevenLabsVoiceId.trim().length > 3) {
    return elevenLabsVoiceId.trim();
  }
  if (typeof defaultVoiceId === "string" && defaultVoiceId.trim().length > 3) {
    return defaultVoiceId.trim();
  }
  if (voiceProfileId && ELEVENLABS_PROFILE_VOICE_MAP[voiceProfileId]) {
    return ELEVENLABS_PROFILE_VOICE_MAP[voiceProfileId];
  }
  return isMale ? "TX3LPaxmHKxFdv7VOQHJ" : "EXAVITQu4vr4xnSDxMaL";
}

export function resolveElevenLabsSpeed(voiceSpeedId = "relaxed") {
  const val = ELEVENLABS_SPEED_MAP[voiceSpeedId];
  if (typeof val === "number") return Math.max(0.7, Math.min(1.2, val));
  return 0.92;
}

export async function synthesizeSpeechElevenLabs({
  text,
  apiKey,
  voiceId,
  modelId = "eleven_multilingual_v2",
  speed = 0.92,
}) {
  const cleanText = (text || "").trim();
  if (!cleanText) {
    throw new Error("No hay texto o guion para sintetizar la voz en ElevenLabs.");
  }
  if (!apiKey) {
    throw new Error("Falta la clave ELEVENLABS_API_KEY para generar voz con ElevenLabs.");
  }

  const chosenVoiceId = (voiceId || "EXAVITQu4vr4xnSDxMaL").trim();
  const clampedSpeed = Math.max(0.7, Math.min(1.2, Number(speed) || 0.92));

  const res = await fetch(
    `https://api.elevenlabs.io/v1/text-to-speech/${encodeURIComponent(chosenVoiceId)}?output_format=mp3_44100_128`,
    {
      method: "POST",
      headers: {
        "xi-api-key": apiKey.trim(),
        "Content-Type": "application/json",
        Accept: "audio/mpeg",
      },
      body: JSON.stringify({
        text: cleanText,
        model_id: modelId,
        voice_settings: {
          stability: 0.5,
          similarity_boost: 0.78,
          style: 0.15,
          use_speaker_boost: true,
          speed: clampedSpeed,
        },
      }),
    }
  );

  if (!res.ok) {
    const errText = await res.text();
    let detail = errText;
    try {
      const parsed = JSON.parse(errText);
      detail = parsed?.detail?.message || parsed?.detail || parsed?.error || errText;
    } catch (_) {}

    if (res.status === 401) {
      throw new Error(
        "API Key de ElevenLabs inválida o sin permisos de Text-to-Speech. Revisa tu ELEVENLABS_API_KEY."
      );
    }
    if (res.status === 402 || res.status === 429) {
      throw new Error(
        `Créditos o cuota de ElevenLabs agotados (${res.status}): ${detail}`
      );
    }
    if (res.status === 404) {
      throw new Error(
        `La voz seleccionada de ElevenLabs (${chosenVoiceId}) no existe en tu cuenta.`
      );
    }
    throw new Error(`Error en ElevenLabs (${res.status}): ${detail}`);
  }

  const arrayBuffer = await res.arrayBuffer();
  const buffer = Buffer.from(arrayBuffer);
  const dataUrl = `data:audio/mpeg;base64,${buffer.toString("base64")}`;

  return {
    buffer,
    mimeType: "audio/mpeg",
    dataUrl,
    voiceId: chosenVoiceId,
  };
}

/**
 * Sube un buffer de audio MP3 a Replicate Files API para entregar una URL HTTPS rápida a SadTalker.
 * Si falla, devuelve el data URI base64 como respaldo compatible.
 */
export async function uploadAudioToReplicateFiles({
  buffer,
  dataUrl,
  replicateToken,
  filename = "elevenlabs-speech.mp3",
}) {
  return uploadBufferToReplicateFiles({
    buffer,
    dataUrl,
    mimeType: "audio/mpeg",
    replicateToken,
    filename,
  });
}

export async function uploadBufferToReplicateFiles({
  buffer,
  dataUrl,
  mimeType = "application/octet-stream",
  replicateToken,
  filename = "ugcore-asset.bin",
}) {
  if (!replicateToken || !buffer) {
    return dataUrl;
  }

  try {
    const formData = new FormData();
    const blob = new Blob([buffer], { type: mimeType });
    formData.append("content", blob, filename);

    const uploadRes = await fetch("https://api.replicate.com/v1/files", {
      method: "POST",
      headers: {
        Authorization: `Bearer ${replicateToken}`,
      },
      body: formData,
    });

    if (uploadRes.ok) {
      const uploadData = await uploadRes.json();
      const fileUrl = uploadData?.urls?.get;
      if (typeof fileUrl === "string" && fileUrl.startsWith("http")) {
        return fileUrl;
      }
    } else {
      const errText = await uploadRes.text();
      console.warn(`[REPLICATE_FILE_UPLOAD_FALLBACK] ${uploadRes.status}: ${errText}`);
    }
  } catch (err) {
    console.warn("[REPLICATE_FILE_UPLOAD_ERROR]", err?.message || err);
  }

  return dataUrl;
}

export async function ensureReplicateMediaUrl({
  mediaUrl,
  replicateToken,
  defaultMime = "image/jpeg",
  filename = "ugcore-source.jpg",
}) {
  if (!mediaUrl || typeof mediaUrl !== "string") return mediaUrl;
  if (!mediaUrl.startsWith("data:") || !replicateToken) {
    return mediaUrl;
  }
  try {
    const match = mediaUrl.match(/^data:([^;]+);base64,(.+)$/);
    if (!match) return mediaUrl;
    const mimeType = match[1] || defaultMime;
    const buffer = Buffer.from(match[2], "base64");
    return await uploadBufferToReplicateFiles({
      buffer,
      dataUrl: mediaUrl,
      mimeType,
      replicateToken,
      filename,
    });
  } catch {
    return mediaUrl;
  }
}
