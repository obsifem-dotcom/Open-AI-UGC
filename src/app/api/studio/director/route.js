import { NextResponse } from "next/server";
import { getReplicateToken } from "@/lib/auth";
import { TOOL_CREDIT_COSTS } from "@/lib/plans";

export const dynamic = "force-dynamic";
export const maxDuration = 60;

const STYLE_DIRECTIVES_ES = {
  cinematic:
    "Estética cinematográfica fotorrealista 4K, iluminación cálida natural de hora dorada, desenfoque de fondo elegante, texturas orgánicas reales y movimiento suave de cámara",
  wellness:
    "Santuario sereno de bienestar holístico, luz suave de mañana entrando por cortinas de lino blanco, madera natural, plantas verdes, paleta cálida relajante, fotografía hiperrealista 4K",
  ugc:
    "Estilo creador UGC comercial moderno y auténtico, luz natural nítida de ventana, espacio estético acogedor, gestos cercanos, contacto visual natural y calidad de cámara profesional 4K",
  documentary:
    "Narrativa visual estilo documental premium para YouTube, iluminación atmosférica emotiva, contextos reales detallados, planos abiertos y primeros planos expresivos en 4K",
  luxury:
    "Comercial editorial de marca premium, iluminación limpia de estudio, arquitectura minimalista cálida, tonos neutros elegantes y detalles macro de alta definición",
};

function looksLikeEnglish(text) {
  if (!text || typeof text !== "string") return false;
  const englishHits = (
    text.match(
      /\b(the|and|with|you|your|this|that|from|have|into|welcome|discover|today|video|scene|light|camera|woman|man|peaceful|calm|stress)\b/gi
    ) || []
  ).length;
  const spanishHits = (
    text.match(
      /\b(el|la|los|las|que|con|para|una|uno|del|por|como|este|esta|hoy|hola|tu|tus|bienestar|calma|luz|escena|cámara)\b/gi
    ) || []
  ).length;
  return englishHits >= 3 && englishHits > spanishHits;
}

function buildSpanishStoryboard({ topic, durationSeconds, styleKey, tone }) {
  const cleanTopic = (
    topic || "Bienestar integral y transformación personal"
  ).trim();
  const styleDesc =
    STYLE_DIRECTIVES_ES[styleKey] || STYLE_DIRECTIVES_ES.cinematic;

  let sceneCount = 4;
  if (durationSeconds <= 15) sceneCount = 2;
  else if (durationSeconds <= 30) sceneCount = 4;
  else if (durationSeconds <= 60) sceneCount = 6;
  else if (durationSeconds <= 180) sceneCount = 8;
  else if (durationSeconds <= 300) sceneCount = 10;
  else if (durationSeconds <= 600) sceneCount = 12;
  else if (durationSeconds <= 1200) sceneCount = 16;
  else sceneCount = 20;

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
      visual: `Plano medio cinematográfico presentando ${cleanTopic}, persona cálida y expresiva en un entorno real y luminoso con elementos naturales, ${styleDesc}`,
      script: `¿Alguna vez te has preguntado cómo transformar realmente tu experiencia con ${cleanTopic}? Quédate conmigo porque lo que vas a descubrir hoy marca un verdadero antes y un después.`,
    },
    {
      role: "El Problema Real",
      visual: `Primer plano atmosférico mostrando el cansancio del día a día antes de descubrir ${cleanTopic}, sombras suaves que se transforman lentamente en luz cálida, ${styleDesc}`,
      script: `La mayoría de las personas intenta salir adelante con soluciones rápidas que no llegan a la raíz. El resultado casi siempre es agotamiento, tensión y volver al mismo punto de partida.`,
    },
    {
      role: "La Solución y Enfoque",
      visual: `Escena vívida y detallada mostrando ${cleanTopic} en acción, manos naturales, elementos auténticos en un ambiente sereno bañado por luz cálida de mañana, ${styleDesc}`,
      script: `Cuando integras ${cleanTopic} de forma consciente y paso a paso, todo comienza a cambiar: recuperas claridad, equilibrio y resultados reales que se sienten desde el primer encuentro.`,
    },
    {
      role: "Profundización Práctica",
      visual: `Plano abierto y detalle editorial destacando texturas reales, armonía visual y conexión humana serena alrededor de ${cleanTopic}, ${styleDesc}`,
      script: `El secreto está en los pequeños detalles: respirar con intención, cuidar cada momento del proceso y crear un espacio donde cuerpo y mente trabajen en total armonía.`,
    },
    {
      role: "Transformación y Beneficios",
      visual: `Retrato cálido e inspirador de una persona tranquila y sonriente disfrutando los beneficios de ${cleanTopic} en un espacio lleno de vida y luz natural, ${styleDesc}`,
      script: `Quienes incorporan esta práctica en su semana notan cómo baja el estrés, mejora profundamente su descanso y vuelve una sensación genuina de paz y bienestar.`,
    },
    {
      role: "Cierre y Llamado a la Acción",
      visual: `Plano medio final mirando con calidez a la cámara, sonrisa serena y gesto de bienvenida sobre un fondo luminoso y armonioso, ${styleDesc}`,
      script: `Si este mensaje resonó contigo, da el primer paso hoy mismo. Escríbenos o toca el enlace para comenzar tu experiencia personalizada con ${cleanTopic}.`,
    },
  ];

  const isLongFormat = durationSeconds >= 300;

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
      visualPrompt: `${template.visual}. Tono visual: ${tone || "cálido y profesional"}.`,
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
        {
          error:
            "Describe primero tu idea o tema para que el Director IA arme las escenas.",
        },
        { status: 400 }
      );
    }

    const durationSeconds = Math.max(
      15,
      Math.min(1800, Number(body.durationSeconds) || 30)
    );
    const styleKey = typeof body.style === "string" ? body.style : "cinematic";
    const tone =
      typeof body.tone === "string"
        ? body.tone
        : "cálido, humano y persuasivo";
    const styleDesc =
      STYLE_DIRECTIVES_ES[styleKey] || STYLE_DIRECTIVES_ES.cinematic;

    const estimatedMinutes = Math.max(1, Math.ceil(durationSeconds / 60));
    const estimatedCredits =
      durationSeconds <= 30
        ? TOOL_CREDIT_COSTS["wan-s2v"]
        : estimatedMinutes * TOOL_CREDIT_COSTS.fullVideoPerMin;

    const fallbackResult = buildSpanishStoryboard({
      topic,
      durationSeconds,
      styleKey,
      tone,
    });
    let result = fallbackResult;

    const replicateToken = getReplicateToken();
    const targetScenes = fallbackResult.scenes.length;
    const wordsPerScene = Math.min(
      65,
      Math.max(18, Math.round((durationSeconds / targetScenes) * 2.1))
    );

    if (replicateToken && targetScenes <= 12) {
      try {
        const llmPrompt = `INSTRUCCIÓN OBLIGATORIA: Responde 100% EN ESPAÑOL LATINOAMERICANO. PROHIBIDO usar palabras en inglés en cualquier campo del JSON.

Eres un director creativo hispanohablante de video comercial, bienestar y YouTube. Crea un guion audiovisual completamente en español para este tema: "${topic}".
Duración total: ${durationSeconds} segundos (${targetScenes} escenas).
Estilo visual: ${styleDesc}.
Tono de voz: ${tone}.

Devuelve ÚNICAMENTE un JSON válido en español (sin texto antes ni después) con esta estructura exacta:
{
  "title": "Título atractivo en español",
  "scenes": [
    {
      "title": "Nombre corto de la escena en español",
      "visualPrompt": "Descripción visual detallada EN ESPAÑOL de lo que se ve en la escena: lugar real, objetos, luz cálida, colores, ropa, expresión y movimiento de cámara (SIN diálogos aquí)",
      "spokenScript": "Texto exacto EN ESPAÑOL natural y fluido para ser leído en voz alta (${wordsPerScene} palabras aprox., sin acotaciones ni corchetes ni inglés)"
    }
  ]
}
Genera exactamente ${targetScenes} escenas en el arreglo "scenes", TODAS escritas 100% en español.`;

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
                system_prompt:
                  "Eres un director creativo y guionista profesional hispanohablante. SIEMPRE respondes 100% en español natural de Latinoamérica. Nunca escribes en inglés.",
                prompt: llmPrompt,
                max_tokens: 1800,
                temperature: 0.65,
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
                title:
                  parsed.title && !looksLikeEnglish(parsed.title)
                    ? parsed.title
                    : fallbackResult.title,
                scenes: parsed.scenes.map((sc, idx) => {
                  const fb =
                    fallbackResult.scenes[idx] || fallbackResult.scenes[0];
                  const rawVis = String(sc.visualPrompt || "").trim();
                  const rawSpoken = String(sc.spokenScript || "").trim();
                  const rawTitle = String(sc.title || "").trim();
                  return {
                    id: `scene-${idx + 1}`,
                    index: idx + 1,
                    title:
                      rawTitle && !looksLikeEnglish(rawTitle)
                        ? rawTitle
                        : fb.title,
                    durationSeconds: secondsPerScene,
                    cameraMotion: cameraMoves[idx % cameraMoves.length],
                    visualPrompt:
                      rawVis && !looksLikeEnglish(rawVis)
                        ? rawVis
                        : fb.visualPrompt,
                    spokenScript:
                      rawSpoken && !looksLikeEnglish(rawSpoken)
                        ? rawSpoken
                        : fb.spokenScript,
                  };
                }),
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
      {
        error:
          error.message ||
          "No se pudo generar el guion con el Director IA.",
      },
      { status: 500 }
    );
  }
}
