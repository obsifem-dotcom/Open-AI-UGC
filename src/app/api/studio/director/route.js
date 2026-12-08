import { NextResponse } from "next/server";
import { getReplicateToken } from "@/lib/auth";
import { TOOL_CREDIT_COSTS } from "@/lib/plans";

export const dynamic = "force-dynamic";
export const maxDuration = 60;

const STYLE_DIRECTIVES = {
  cinematic:
    "Cinematic photorealistic 4K film look, warm golden-hour natural lighting, shallow depth of field, rich realistic textures, subtle handheld camera drift",
  wellness:
    "Serene holistic wellness sanctuary aesthetic, soft morning sunlight filtering through sheer linen curtains, natural wood, green plants, warm calming color palette, ultra realistic photography",
  ugc:
    "Authentic modern UGC creator style, crisp ring/window light, inviting aesthetic home or studio backdrop, natural gestures and eye contact, crisp 4K smartphone commercial quality",
  documentary:
    "High-end YouTube documentary visual storytelling, dramatic atmospheric lighting, rich environmental context, expressive wide and close-up compositions, vivid photorealism",
  luxury:
    "Editorial luxury brand commercial, glossy studio rim lighting, clean minimalist architecture, warm neutral tones, macro texture detail, high-fashion film color grading",
};

function buildFallbackStoryboard({ topic, durationSeconds, styleKey, tone }) {
  const cleanTopic = (topic || "Bienestar integral y transformación personal").trim();
  const styleDesc = STYLE_DIRECTIVES[styleKey] || STYLE_DIRECTIVES.cinematic;

  // Determine optimal scene count (compact for shorts, structured chapters for up to 30 min)
  let sceneCount = 4;
  if (durationSeconds <= 15) sceneCount = 2;
  else if (durationSeconds <= 30) sceneCount = 4;
  else if (durationSeconds <= 60) sceneCount = 6;
  else if (durationSeconds <= 180) sceneCount = 8;
  else if (durationSeconds <= 300) sceneCount = 10;
  else if (durationSeconds <= 600) sceneCount = 12;
  else if (durationSeconds <= 1200) sceneCount = 16;
  else sceneCount = 20; // Up to 30 minutes (20 visual chapters × ~90s or multi-part narration)

  const secondsPerScene = Math.max(6, Math.round(durationSeconds / sceneCount));
  const cameraMoves = [
    "slow-zoom-in",
    "pan-right",
    "slow-zoom-out",
    "pan-left",
  ];

  const arcTemplates = [
    {
      role: "Gancho Inicial",
      visual: `Opening hero medium shot introducing ${cleanTopic}, expressive presenter in natural authentic setting, ${styleDesc}`,
      script: `¿Alguna vez te has preguntado cómo transformar realmente tu experiencia con ${cleanTopic}? Quédate estos minutos porque lo que vas a descubrir hoy marca un antes y un después.`,
    },
    {
      role: "El Problema Real",
      visual: `Atmospheric close-up illustrating everyday stress and tension before discovering ${cleanTopic}, dramatic soft shadows transitioning into warm light, ${styleDesc}`,
      script: `La mayoría de las personas intenta resolver esto con soluciones rápidas que no llegan a la raíz. El resultado casi siempre es cansancio, frustración y volver al punto de partida.`,
    },
    {
      role: "La Solución y Enfoque",
      visual: `Vivid detailed scene showing ${cleanTopic} in action, natural hands, authentic tools and serene environment, warm sunlight, ${styleDesc}`,
      script: `Cuando aplicas ${cleanTopic} de forma consciente y paso a paso, todo cambia: recuperas claridad, equilibrio y resultados reales que se sienten desde el primer encuentro.`,
    },
    {
      role: "Profundización Práctica",
      visual: `Editorial wide-to-medium shot highlighting authentic details, textures, and peaceful human connection around ${cleanTopic}, ${styleDesc}`,
      script: `El secreto está en los detalles: respirar con intención, cuidar cada paso del proceso y crear un espacio donde cuerpo y mente trabajen en completa armonía.`,
    },
    {
      role: "Historia y Transformación",
      visual: `Warm uplifting portrait of a calm, smiling person enjoying the benefits of ${cleanTopic} in an inspiring real-world setting, ${styleDesc}`,
      script: `Quienes integran esta práctica en su semana notan cómo baja la tensión, mejora su descanso y vuelve una sensación genuina de bienestar y confianza.`,
    },
    {
      role: "Cierre y Llamado a la Acción",
      visual: `Inspiring closing medium shot looking warmly into camera with gentle smile and welcoming gesture, luminous background, ${styleDesc}`,
      script: `Si esto resonó contigo, da el primer paso hoy mismo. Escríbenos o toca el enlace para comenzar tu experiencia personalizada con ${cleanTopic}.`,
    },
  ];

  const isLongFormat = durationSeconds >= 300; // 5 to 30 min

  const scenes = Array.from({ length: sceneCount }, (_, idx) => {
    const template =
      idx === 0
        ? arcTemplates[0]
        : idx === sceneCount - 1
        ? arcTemplates[arcTemplates.length - 1]
        : arcTemplates[1 + ((idx - 1) % (arcTemplates.length - 2))];

    const extendedParagraph = isLongFormat
      ? ` En este capítulo ${idx + 1}, profundizamos con calma en cómo integrar ${cleanTopic} en tu vida diaria. Tómate un momento para observar lo que sientes, soltar las tensiones acumuladas y permitir que cada paso de este proceso actúe de manera natural y sostenida. La constancia y la presencia consciente convierten pequeños momentos en cambios profundos y duraderos.`
      : "";

    return {
      id: `scene-${idx + 1}`,
      index: idx + 1,
      title:
        sceneCount > 6
          ? `Capítulo ${idx + 1}: ${template.role}`
          : `Escena ${idx + 1}: ${template.role}`,
      durationSeconds: secondsPerScene,
      cameraMotion: cameraMoves[idx % cameraMoves.length],
      visualPrompt: `${template.visual}. Tone: ${tone || "cálido y profesional"}.`,
      spokenScript: `${template.script}${extendedParagraph}`,
    };
  });

  return {
    title: cleanTopic.slice(0, 80),
    scenes,
  };
}

export async function POST(req) {
  try {
    const body = await req.json();
    const topic = typeof body.topic === "string" ? body.topic.trim() : "";
    if (!topic) {
      return NextResponse.json(
        { error: "Describe primero tu idea o tema para que el Director IA arme las escenas." },
        { status: 400 }
      );
    }

    const durationSeconds = Math.max(
      15,
      Math.min(1800, Number(body.durationSeconds) || 30)
    );
    const styleKey = typeof body.style === "string" ? body.style : "cinematic";
    const tone = typeof body.tone === "string" ? body.tone : "cálido, humano y persuasivo";
    const styleDesc = STYLE_DIRECTIVES[styleKey] || STYLE_DIRECTIVES.cinematic;

    const estimatedMinutes = Math.max(1, Math.ceil(durationSeconds / 60));
    const estimatedCredits =
      durationSeconds <= 30
        ? TOOL_CREDIT_COSTS["wan-s2v"]
        : estimatedMinutes * TOOL_CREDIT_COSTS.fullVideoPerMin;

    let result = buildFallbackStoryboard({
      topic,
      durationSeconds,
      styleKey,
      tone,
    });

    // Try Replicate LLM (Llama 3) for even richer custom creative storyboards when available
    const replicateToken = getReplicateToken();
    const targetScenes = result.scenes.length;
    const wordsPerScene = Math.min(
      55,
      Math.max(16, Math.round((durationSeconds / targetScenes) * 2.1))
    );

    if (replicateToken && targetScenes <= 12) {
      try {
        const llmPrompt = `Eres un director creativo de video comercial y YouTube. Crea un guion audiovisual para: "${topic}".
Duración total: ${durationSeconds} segundos (${targetScenes} escenas).
Estilo visual: ${styleDesc}.
Tono de voz: ${tone}.

Devuelve ÚNICAMENTE un JSON válido (sin texto antes ni después) con esta estructura exacta:
{
  "title": "Título atractivo en español",
  "scenes": [
    {
      "title": "Nombre corto de la escena",
      "visualPrompt": "Detailed vivid visual prompt in English describing scene, real-world setting, lighting, objects, camera movement, and photorealistic style (NO dialogue here)",
      "spokenScript": "Texto exacto en español natural para ser leído en voz alta (${wordsPerScene} palabras aprox, sin acotaciones ni corchetes)"
    }
  ]
}
Genera exactamente ${targetScenes} escenas en el arreglo "scenes".`;

        const controller = new AbortController();
        const timer = setTimeout(() => controller.abort(), 16000);

        const repRes = await fetch(
          "https://api.replicate.com/v1/models/meta/meta-llama-3-8b-instruct/predictions",
          {
            method: "POST",
            headers: {
              Authorization: `Bearer ${replicateToken}`,
              "Content-Type": "application/json",
              Prefer: "wait=15",
            },
            body: JSON.stringify({
              input: {
                prompt: llmPrompt,
                max_tokens: 1800,
                temperature: 0.7,
              },
            }),
            signal: controller.signal,
          }
        );
        clearTimeout(timer);

        if (repRes.ok) {
          const repData = await repRes.json();
          const rawOutput = Array.isArray(repData.output)
            ? repData.output.join("")
            : typeof repData.output === "string"
            ? repData.output
            : "";
          const jsonMatch = rawOutput.match(/\{[\s\S]*\}/);
          if (jsonMatch) {
            const parsed = JSON.parse(jsonMatch[0]);
            if (Array.isArray(parsed?.scenes) && parsed.scenes.length > 0) {
              const secondsPerScene = Math.max(
                6,
                Math.round(durationSeconds / parsed.scenes.length)
              );
              const cameraMoves = [
                "slow-zoom-in",
                "pan-right",
                "slow-zoom-out",
                "pan-left",
              ];
              result = {
                title: parsed.title || topic.slice(0, 80),
                scenes: parsed.scenes.map((sc, idx) => ({
                  id: `scene-${idx + 1}`,
                  index: idx + 1,
                  title: sc.title || `Escena ${idx + 1}`,
                  durationSeconds: secondsPerScene,
                  cameraMotion: cameraMoves[idx % cameraMoves.length],
                  visualPrompt: String(sc.visualPrompt || "").trim(),
                  spokenScript: String(sc.spokenScript || "").trim(),
                })),
              };
            }
          }
        }
      } catch (llmErr) {
        console.warn("[DIRECTOR_LLM_FALLBACK]", llmErr?.message || llmErr);
      }
    }

    return NextResponse.json({
      success: true,
      title: result.title,
      durationSeconds,
      estimatedCredits,
      sceneCount: result.scenes.length,
      scenes: result.scenes,
    });
  } catch (error) {
    console.error("[DIRECTOR_ERROR]", error);
    return NextResponse.json(
      { error: error.message || "No se pudo generar el guion con el Director IA." },
      { status: 500 }
    );
  }
}

