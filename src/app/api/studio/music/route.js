import { NextResponse } from "next/server";
import { getServerSession } from "next-auth/next";
import { authOptions, getReplicateToken, isAdminEmail } from "@/lib/auth";
import { TOOL_CREDIT_COSTS } from "@/lib/plans";
import { safeDeductCredits, safeGetUserBalance } from "@/lib/runtime-store";

export const dynamic = "force-dynamic";
export const maxDuration = 60;

async function resolveMusicGenVersion(replicateToken) {
  try {
    const res = await fetch("https://api.replicate.com/v1/models/meta/musicgen", {
      headers: { Authorization: `Bearer ${replicateToken}` },
      cache: "no-store",
    });
    if (res.ok) {
      const data = await res.json();
      if (data?.latest_version?.id) return data.latest_version.id;
    }
  } catch (_) {}
  return "671ac645ce5e552cc63a54a2bbff63fcf798043055d2dac5fc9e36a837eedcfb";
}

export async function POST(req) {
  try {
    const session = await getServerSession(authOptions);
    const body = await req.json();

    const prompt = typeof body.prompt === "string" ? body.prompt.trim() : "";
    if (!prompt) {
      return NextResponse.json(
        { error: "Describe el estilo de música o sonido ambiental que deseas crear." },
        { status: 400 }
      );
    }

    const duration = Math.max(8, Math.min(30, Number(body.duration) || 15));
    const candidateEmail = (session?.user?.email || body.userEmail || "")
      .toLowerCase()
      .trim();
    const isAdmin = Boolean(
      session?.user?.isAdmin ||
        session?.user?.role === "admin" ||
        isAdminEmail(candidateEmail)
    );
    const creditCost = TOOL_CREDIT_COSTS.music;

    if (!isAdmin && session?.user) {
      const balance = await safeGetUserBalance({
        userId: session.user.id,
        email: session.user.email,
        isAdmin: false,
      });
      if ((balance?.credits ?? 0) < creditCost) {
        return NextResponse.json(
          {
            error: `Créditos insuficientes. Generar música requiere ${creditCost} créditos y tienes ${balance?.credits ?? 0}.`,
          },
          { status: 403 }
        );
      }
    }

    const replicateToken = getReplicateToken();
    if (!replicateToken) {
      return NextResponse.json(
        { error: "Falta REPLICATE_API_TOKEN en Vercel para generar música." },
        { status: 400 }
      );
    }

    const versionId = await resolveMusicGenVersion(replicateToken);
    const res = await fetch("https://api.replicate.com/v1/predictions", {
      method: "POST",
      headers: {
        Authorization: `Bearer ${replicateToken}`,
        "Content-Type": "application/json",
        Prefer: "wait=55",
      },
      body: JSON.stringify({
        version: versionId,
        input: {
          prompt,
          duration,
          model_version: "stereo-melody-large",
          output_format: "mp3",
          normalization_strategy: "peak",
        },
      }),
    });

    if (!res.ok) {
      const errText = await res.text();
      return NextResponse.json(
        { error: `Error en Estudio de Música (${res.status}): ${errText}` },
        { status: res.status === 402 ? 402 : 500 }
      );
    }

    let data = await res.json();
    let audioUrl = null;
    if (data.status === "succeeded" && data.output) {
      audioUrl = typeof data.output === "string" ? data.output : data.output[0];
    } else if (data.urls?.get || data.id) {
      const pollUrl =
        data.urls?.get || `https://api.replicate.com/v1/predictions/${data.id}`;
      for (let i = 0; i < 40; i++) {
        await new Promise((r) => setTimeout(r, 1000));
        const check = await fetch(pollUrl, {
          headers: { Authorization: `Bearer ${replicateToken}` },
          cache: "no-store",
        });
        if (!check.ok) continue;
        data = await check.json();
        if (data.status === "succeeded" && data.output) {
          audioUrl = typeof data.output === "string" ? data.output : data.output[0];
          break;
        }
        if (data.status === "failed" || data.status === "canceled") {
          throw new Error(data.error || "Falló la generación de música.");
        }
      }
    }

    if (!audioUrl) {
      throw new Error("Tiempo de espera agotado generando la música.");
    }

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
      audioUrl,
      duration,
      prompt,
      creditsUsed: isAdmin ? 0 : creditCost,
      remainingCredits,
    });
  } catch (error) {
    console.error("[STUDIO_MUSIC_ERROR]", error);
    return NextResponse.json(
      { error: error.message || "Error al generar música IA." },
      { status: 500 }
    );
  }
}

