import { NextResponse } from "next/server";
import { getServerSession } from "next-auth/next";
import { authOptions, getReplicateToken, isAdminEmail } from "@/lib/auth";
import { ensureReplicateMediaUrl } from "@/lib/elevenlabs";
import { TOOL_CREDIT_COSTS } from "@/lib/plans";
import { safeDeductCredits, safeGetUserBalance } from "@/lib/runtime-store";

export const dynamic = "force-dynamic";
export const maxDuration = 60;

async function pollReplicatePrediction(predictionUrl, replicateToken, maxSeconds = 45) {
  for (let i = 0; i < maxSeconds; i++) {
    await new Promise((r) => setTimeout(r, 1000));
    const check = await fetch(predictionUrl, {
      headers: { Authorization: `Bearer ${replicateToken}` },
      cache: "no-store",
    });
    if (!check.ok) continue;
    const data = await check.json();
    if (data.status === "succeeded" && data.output) {
      return typeof data.output === "string" ? data.output : data.output[0];
    }
    if (data.status === "failed" || data.status === "canceled") {
      throw new Error(data.error || "Falló la generación de imagen en Replicate.");
    }
  }
  throw new Error("Tiempo de espera agotado generando la imagen.");
}

export async function POST(req) {
  try {
    const session = await getServerSession(authOptions);
    const body = await req.json();

    const prompt = typeof body.prompt === "string" ? body.prompt.trim() : "";
    if (!prompt) {
      return NextResponse.json(
        { error: "Describe la imagen o escena que deseas crear." },
        { status: 400 }
      );
    }

    const mode = body.mode === "kontext" && body.inputImage ? "kontext" : "generate";
    const aspectRatio =
      body.aspectRatio === "16:9" || body.aspectRatio === "1:1" || body.aspectRatio === "9:16"
        ? body.aspectRatio
        : "9:16";

    const candidateEmail = (session?.user?.email || body.userEmail || "")
      .toLowerCase()
      .trim();
    const isAdmin = Boolean(
      session?.user?.isAdmin ||
        session?.user?.role === "admin" ||
        isAdminEmail(candidateEmail)
    );

    const creditCost =
      mode === "kontext" ? TOOL_CREDIT_COSTS.imageKontext : TOOL_CREDIT_COSTS.image;

    if (!isAdmin && session?.user) {
      const balance = await safeGetUserBalance({
        userId: session.user.id,
        email: session.user.email,
        isAdmin: false,
      });
      if ((balance?.credits ?? 0) < creditCost) {
        return NextResponse.json(
          {
            error: `Créditos insuficientes. Esta imagen requiere ${creditCost} créditos y tienes ${balance?.credits ?? 0}. Recarga en /pricing.`,
          },
          { status: 403 }
        );
      }
    }

    const replicateToken = getReplicateToken();
    if (!replicateToken) {
      return NextResponse.json(
        { error: "Falta REPLICATE_API_TOKEN en Vercel para generar imágenes." },
        { status: 400 }
      );
    }

    const ownerModel =
      mode === "kontext"
        ? "black-forest-labs/flux-kontext-pro"
        : "black-forest-labs/flux-schnell";

    const input =
      mode === "kontext"
        ? {
            prompt,
            input_image: await ensureReplicateMediaUrl({
              mediaUrl: body.inputImage,
              replicateToken,
              defaultMime: "image/jpeg",
              filename: "ugcore-kontext-ref.jpg",
            }),
            aspect_ratio: aspectRatio,
            output_format: "jpg",
          }
        : {
            prompt,
            aspect_ratio: aspectRatio,
            num_outputs: 1,
            output_format: "jpg",
            output_quality: 90,
          };

    const res = await fetch(
      `https://api.replicate.com/v1/models/${ownerModel}/predictions`,
      {
        method: "POST",
        headers: {
          Authorization: `Bearer ${replicateToken}`,
          "Content-Type": "application/json",
          Prefer: "wait=55",
        },
        body: JSON.stringify({ input }),
      }
    );

    if (!res.ok) {
      const errText = await res.text();
      let detail = errText;
      try {
        const parsed = JSON.parse(errText);
        detail = parsed.detail || parsed.error || errText;
      } catch (_) {}
      return NextResponse.json(
        { error: `Error en Estudio de Imágenes (${res.status}): ${detail}` },
        { status: res.status === 402 ? 402 : 500 }
      );
    }

    const data = await res.json();
    let imageUrl = null;
    if (data.status === "succeeded" && data.output) {
      imageUrl = typeof data.output === "string" ? data.output : data.output[0];
    } else if (data.urls?.get || data.id) {
      const pollUrl =
        data.urls?.get || `https://api.replicate.com/v1/predictions/${data.id}`;
      imageUrl = await pollReplicatePrediction(pollUrl, replicateToken, 40);
    }

    if (!imageUrl) {
      throw new Error("Replicate no devolvió una imagen válida.");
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
      imageUrl,
      model: ownerModel,
      mode,
      aspectRatio,
      creditsUsed: isAdmin ? 0 : creditCost,
      remainingCredits,
    });
  } catch (error) {
    console.error("[STUDIO_IMAGE_ERROR]", error);
    return NextResponse.json(
      { error: error.message || "Error al generar la imagen." },
      { status: 500 }
    );
  }
}

