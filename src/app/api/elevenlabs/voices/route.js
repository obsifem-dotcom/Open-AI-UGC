import { NextResponse } from "next/server";
import { getElevenLabsApiKeyInfo, DEFAULT_ELEVENLABS_VOICE_ID } from "@/lib/auth";

export const dynamic = "force-dynamic";

export async function GET(req) {
  try {
    const rawHeaderKey = (req.headers.get("x-elevenlabs-api-key") || "")
      .trim()
      .replace(/^["']+|["']+$/g, "")
      .trim();
    const serverInfo = getElevenLabsApiKeyInfo();
    const validHeaderKey =
      rawHeaderKey.length >= 20 && rawHeaderKey.startsWith("sk_")
        ? rawHeaderKey
        : "";
    let apiKey = validHeaderKey || serverInfo.key;
    let usingServerKey = !validHeaderKey;
    let clearLocalKey = Boolean(rawHeaderKey && !validHeaderKey && serverInfo.key);

    if (!apiKey) {
      return NextResponse.json({
        configured: false,
        source: null,
        defaultVoiceId: DEFAULT_ELEVENLABS_VOICE_ID || null,
        voices: [],
        subscription: null,
      });
    }

    const fetchElevenLabs = async (key) =>
      Promise.all([
        fetch("https://api.elevenlabs.io/v1/voices", {
          headers: { "xi-api-key": key },
          cache: "no-store",
        }),
        fetch("https://api.elevenlabs.io/v1/user/subscription", {
          headers: { "xi-api-key": key },
          cache: "no-store",
        }).catch(() => null),
      ]);

    let [voicesRes, subRes] = await fetchElevenLabs(apiKey);

    // If a stale browser key failed with 401 but Vercel server key exists, automatically recover with server key
    if (!voicesRes.ok && voicesRes.status === 401 && !usingServerKey && serverInfo.key && serverInfo.key !== apiKey) {
      apiKey = serverInfo.key;
      usingServerKey = true;
      clearLocalKey = true;
      [voicesRes, subRes] = await fetchElevenLabs(apiKey);
    }

    if (!voicesRes.ok) {
      const errText = await voicesRes.text();
      let detailStatus = null;
      let detailMessage = errText;
      try {
        const parsed = JSON.parse(errText);
        detailStatus = parsed?.detail?.status || null;
        detailMessage = parsed?.detail?.message || parsed?.detail || errText;
      } catch (_) {}

      // If the key is valid for TTS but simply lacks voices_read permission, still allow TTS!
      if (detailStatus === "missing_permissions") {
        let subscription = null;
        if (subRes && subRes.ok) {
          const subData = await subRes.json();
          const used = Number(subData?.character_count || 0);
          const limit = Number(subData?.character_limit || 0);
          subscription = {
            tier: subData?.tier || "free",
            characterCount: used,
            characterLimit: limit,
            charactersRemaining: Math.max(0, limit - used),
          };
        }
        return NextResponse.json({
          configured: true,
          source: usingServerKey ? "server" : "client",
          envName: usingServerKey ? serverInfo.envName : "header",
          clearLocalKey,
          limitedPermissions: true,
          warning: detailMessage,
          defaultVoiceId: DEFAULT_ELEVENLABS_VOICE_ID || null,
          voices: [],
          subscription,
        });
      }

      return NextResponse.json(
        {
          configured: false,
          envName: usingServerKey ? serverInfo.envName : "header",
          keyLength: apiKey.length,
          hasSkPrefix: apiKey.startsWith("sk_"),
          elevenLabsStatus: detailStatus,
          elevenLabsMessage: detailMessage,
          error:
            voicesRes.status === 401
              ? `ElevenLabs rechazó la clave (${detailStatus || "401"}): ${detailMessage}`
              : `No se pudo conectar con ElevenLabs (${voicesRes.status}): ${detailMessage}`,
          voices: [],
        },
        { status: voicesRes.status === 401 ? 401 : 502 }
      );
    }

    const voicesData = await voicesRes.json();
    const rawVoices = Array.isArray(voicesData?.voices) ? voicesData.voices : [];

    // Ordenar primero las voces clonadas/personales del usuario, luego las predefinidas
    const voices = rawVoices
      .map((v) => ({
        voice_id: v.voice_id,
        name: v.name,
        category: v.category || "premade",
        preview_url: v.preview_url || null,
        labels: v.labels || {},
      }))
      .sort((a, b) => {
        const score = (cat) =>
          cat === "cloned" ? 0 : cat === "generated" ? 1 : cat === "professional" ? 2 : 3;
        return score(a.category) - score(b.category);
      });

    let subscription = null;
    if (subRes && subRes.ok) {
      const subData = await subRes.json();
      const used = Number(subData?.character_count || 0);
      const limit = Number(subData?.character_limit || 0);
      subscription = {
        tier: subData?.tier || "free",
        characterCount: used,
        characterLimit: limit,
        charactersRemaining: Math.max(0, limit - used),
      };
    }

    return NextResponse.json({
      configured: true,
      source: usingServerKey ? "server" : "client",
      clearLocalKey,
      defaultVoiceId: DEFAULT_ELEVENLABS_VOICE_ID || null,
      voices,
      subscription,
    });
  } catch (error) {
    console.error("[ELEVENLABS_VOICES_ERROR]", error);
    return NextResponse.json(
      {
        configured: false,
        error: error.message || "Error consultando ElevenLabs",
        voices: [],
      },
      { status: 500 }
    );
  }
}
