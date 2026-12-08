import { NextResponse } from "next/server";
import { getServerSession } from "next-auth/next";
import {
  authOptions,
  getElevenLabsApiKey,
  DEFAULT_ELEVENLABS_VOICE_ID,
  isAdminEmail,
} from "@/lib/auth";
import {
  resolveElevenLabsSpeed,
  resolveElevenLabsVoiceId,
  synthesizeSpeechElevenLabs,
} from "@/lib/elevenlabs";
import { TOOL_CREDIT_COSTS } from "@/lib/plans";
import { safeDeductCredits, safeGetUserBalance } from "@/lib/runtime-store";

export const dynamic = "force-dynamic";
export const maxDuration = 60;

export async function POST(req) {
  try {
    const session = await getServerSession(authOptions);
    const body = await req.json();
    const headerKey = (req.headers.get("x-elevenlabs-api-key") || "").trim();
    const bodyKey =
      typeof body.elevenLabsApiKey === "string"
        ? body.elevenLabsApiKey.trim()
        : "";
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
            "El motor de voz HD no está configurado todavía en el servidor.",
          needsApiKey: true,
        },
        { status: 400 }
      );
    }

    const rawText = typeof body.text === "string" ? body.text.trim() : "";
    const text =
      rawText.slice(0, 2500) ||
      "Hola, esta es una prueba de tu voz en español para tu próximo video en UGCore Studio.";

    const candidateEmail = (session?.user?.email || body.userEmail || "")
      .toLowerCase()
      .trim();
    const isAdmin = Boolean(
      session?.user?.isAdmin ||
        session?.user?.role === "admin" ||
        isAdminEmail(candidateEmail)
    );

    // 3 CR por cada bloque de ~500 caracteres (protege el margen en videos largos de 20-30 min)
    const charBlocks = Math.max(1, Math.ceil(text.length / 500));
    const creditCost = charBlocks * TOOL_CREDIT_COSTS.voice;

    if (!isAdmin && session?.user) {
      const balance = await safeGetUserBalance({
        userId: session.user.id,
        email: session.user.email,
        isAdmin: false,
      });
      if ((balance?.credits ?? 0) < creditCost) {
        return NextResponse.json(
          {
            error: `Créditos insuficientes. Esta locución (${text.length} caracteres) requiere ${creditCost} créditos y tienes ${balance?.credits ?? 0}. Recarga en /pricing.`,
          },
          { status: 403 }
        );
      }
    }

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

    let remainingCredits = isAdmin ? 999999 : null;
    if (!isAdmin && session?.user) {
      const deducted = await safeDeductCredits({
        userId: session.user.id,
        email: session.user.email,
        amount: creditCost,
      });
      remainingCredits = deducted?.credits ?? null;
    }

    return NextResponse.json({
      success: true,
      provider: "ugcore-voice-hd",
      voiceId: result.voiceId,
      audioUrl: result.dataUrl,
      characterCount: text.length,
      creditsUsed: isAdmin ? 0 : creditCost,
      remainingCredits,
    });
  } catch (error) {
    console.error("[UGCORE_VOICE_TTS_ERROR]", error);
    return NextResponse.json(
      { error: error.message || "Error al generar la voz HD" },
      { status: 500 }
    );
  }
}
