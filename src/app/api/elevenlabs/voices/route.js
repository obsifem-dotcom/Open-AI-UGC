import { NextResponse } from "next/server";
import { getElevenLabsApiKey, DEFAULT_ELEVENLABS_VOICE_ID } from "@/lib/auth";

export const dynamic = "force-dynamic";

export async function GET(req) {
  try {
    const headerKey = (req.headers.get("x-elevenlabs-api-key") || "").trim();
    const apiKey = headerKey || getElevenLabsApiKey();

    if (!apiKey) {
      return NextResponse.json({
        configured: false,
        source: null,
        defaultVoiceId: DEFAULT_ELEVENLABS_VOICE_ID || null,
        voices: [],
        subscription: null,
      });
    }

    const [voicesRes, subRes] = await Promise.all([
      fetch("https://api.elevenlabs.io/v1/voices", {
        headers: { "xi-api-key": apiKey },
        cache: "no-store",
      }),
      fetch("https://api.elevenlabs.io/v1/user/subscription", {
        headers: { "xi-api-key": apiKey },
        cache: "no-store",
      }).catch(() => null),
    ]);

    if (!voicesRes.ok) {
      const errText = await voicesRes.text();
      return NextResponse.json(
        {
          configured: false,
          error:
            voicesRes.status === 401
              ? "API Key de ElevenLabs inválida. Verifica tu clave en ElevenLabs."
              : `No se pudo conectar con ElevenLabs (${voicesRes.status}): ${errText}`,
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
      source: headerKey ? "client" : "server",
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
