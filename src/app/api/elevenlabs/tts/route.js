import { NextResponse } from "next/server";
import { getElevenLabsApiKey, DEFAULT_ELEVENLABS_VOICE_ID } from "@/lib/auth";
import {
  resolveElevenLabsSpeed,
  resolveElevenLabsVoiceId,
  synthesizeSpeechElevenLabs,
} from "@/lib/elevenlabs";

export const dynamic = "force-dynamic";
export const maxDuration = 60;

export async function POST(req) {
  try {
    const body = await req.json();
    const headerKey = (req.headers.get("x-elevenlabs-api-key") || "").trim();
    const bodyKey = typeof body.elevenLabsApiKey === "string" ? body.elevenLabsApiKey.trim() : "";
    const clientCandidate = headerKey || bodyKey;
    const validClientKey =
      clientCandidate.length >= 20 && clientCandidate.startsWith("sk_")
        ? clientCandidate
        : "";
    const serverKey = getElevenLabsApiKey();
    const apiKey = serverKey || validClientKey;

    if (!apiKey) {
      return NextResponse.json(
        {
          error:
            "ElevenLabs no está configurado todavía. Agrega ELEVENLABS_API_KEY en Vercel o pega tu clave en el panel de voz.",
          needsApiKey: true,
        },
        { status: 400 }
      );
    }

    const rawText = typeof body.text === "string" ? body.text.trim() : "";
    const text =
      rawText.slice(0, 350) ||
      "Hola, esta es una prueba de tu voz en español con ElevenLabs para tu próximo video en UGCore Studio.";

    const voiceId = resolveElevenLabsVoiceId({
      elevenLabsVoiceId: body.voiceId || body.elevenLabsVoiceId,
      voiceProfileId: body.voiceProfileId,
      isMale: body.gender === "male",
      defaultVoiceId: DEFAULT_ELEVENLABS_VOICE_ID,
    });

    const speed = resolveElevenLabsSpeed(body.voiceSpeedId || "relaxed");

    const result = await synthesizeSpeechElevenLabs({
      text,
      apiKey,
      voiceId,
      speed,
    });

    return NextResponse.json({
      success: true,
      provider: "elevenlabs",
      voiceId: result.voiceId,
      audioUrl: result.dataUrl,
    });
  } catch (error) {
    console.error("[ELEVENLABS_TTS_ERROR]", error);
    return NextResponse.json(
      { error: error.message || "Error al generar la voz en ElevenLabs" },
      { status: 500 }
    );
  }
}
