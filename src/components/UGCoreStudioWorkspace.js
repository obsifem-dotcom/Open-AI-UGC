"use client";

import { useState, useEffect, useRef } from "react";
import { useSession } from "next-auth/react";
import Link from "next/link";
import toast from "react-hot-toast";
import {
  FiFilm,
  FiVideo,
  FiImage,
  FiMic,
  FiMusic,
  FiFolder,
  FiCreditCard,
  FiZap,
  FiPlay,
  FiPause,
  FiDownload,
  FiUpload,
  FiLoader,
  FiArrowRight,
  FiVolume2,
  FiSliders,
} from "react-icons/fi";
import SeamlessVideoPlayer from "@/components/SeamlessVideoPlayer";
import { TOOL_CREDIT_COSTS } from "@/lib/plans";

const VIDEO_MODELS = [
  {
    id: "wan-s2v",
    name: "UGCore Avatar Pro (Creativo + Voz HD)",
    badge: "Recomendado",
    credits: TOOL_CREDIT_COSTS["wan-s2v"],
    desc: "Obedece tu Prompt Visual (Caja 1) con movimiento natural de cuerpo, manos y cámara + voz natural en español (Caja 2).",
  },
  {
    id: "veo-3-fast",
    name: "UGCore Cinema 4K (Escenas Vivas + Audio)",
    badge: "Hiperrealista",
    credits: TOOL_CREDIT_COSTS["veo-3-fast"],
    desc: "Videos vívidos cinematográficos con entornos, luz real y audio/diálogo nativo en español.",
  },
  {
    id: "omni-human",
    name: "UGCore Human HD (Actuación Corporal)",
    badge: "Ultra-Realista",
    credits: TOOL_CREDIT_COSTS["omni-human"],
    desc: "Actuación humana y gestos corporales hiperrealistas a partir de tu foto + tu voz de estudio.",
  },
  {
    id: "sync-lipsync",
    name: "UGCore Express (Avatar Rápido)",
    badge: "Económico",
    credits: TOOL_CREDIT_COSTS["sync-lipsync"],
    desc: "Anima el rostro y los labios sobre tu foto fija + fondo con voz sincronizada en español.",
  },
  {
    id: "ltx-video",
    name: "UGCore B-Roll (Solo Visual Cinemático)",
    badge: "Solo Visual",
    credits: TOOL_CREDIT_COSTS["ltx-video"],
    desc: "Tomas cinemáticas de producto, naturaleza o ambiente sin voz hablada (usa solo Caja 1).",
  },
];

const DURATION_PRESETS = [
  { label: "15s", seconds: 15, tag: "Hook" },
  { label: "30s", seconds: 30, tag: "Reel" },
  { label: "1 min", seconds: 60, tag: "TikTok/Short" },
  { label: "3 min", seconds: 180, tag: "Mini Doc" },
  { label: "5 min", seconds: 300, tag: "YouTube" },
  { label: "10 min", seconds: 600, tag: "YouTube Pro" },
  { label: "20 min", seconds: 1200, tag: "Largo" },
  { label: "30 min", seconds: 1800, tag: "Máximo 30m" },
];

const VISUAL_STYLES = [
  { id: "wellness", label: "🌿 Bienestar & Natural" },
  { id: "cinematic", label: "🎬 Cinematográfico 4K" },
  { id: "ugc", label: "📱 UGC Comercial Moderno" },
  { id: "documentary", label: "🎥 Documental YouTube" },
  { id: "luxury", label: "✨ Editorial Lujo" },
];

const MUSIC_PRESETS = [
  {
    label: "🔔 Cuencos Tibetanos & Calma",
    prompt:
      "Peaceful Tibetan singing bowls, gentle warm ambient pads, healing meditation frequency, soft slow calming soundscape, no drums",
  },
  {
    label: "🌿 Bosque & Piano Relajante",
    prompt:
      "Soft acoustic piano with subtle morning nature breeze, warm peaceful wellness spa instrumental music, slow soothing melody",
  },
  {
    label: "✨ Comercial UGC Moderno",
    prompt:
      "Upbeat warm modern lifestyle commercial background music, light acoustic guitar, soft lo-fi beat, positive inspiring feel",
  },
  {
    label: "🎬 Documental Inspirador",
    prompt:
      "Cinematic inspiring documentary soundtrack, gentle strings and soft atmospheric piano, emotional uplifting progression",
  },
];

const VOICE_SPEEDS = [
  { id: "ultra-slow", label: "0.78x Muy Serena" },
  { id: "relaxed", label: "0.85x Pausada" },
  { id: "calm", label: "0.92x Suave" },
  { id: "natural", label: "1.0x Natural" },
];

async function compressImageInBrowser(file, maxDim = 1080, quality = 0.82) {
  if (!file || !file.type?.startsWith("image/")) {
    return { file, dataUrl: null };
  }
  try {
    const url = URL.createObjectURL(file);
    const img = await new Promise((resolve, reject) => {
      const i = new Image();
      i.onload = () => resolve(i);
      i.onerror = reject;
      i.src = url;
    });
    URL.revokeObjectURL(url);

    let { width, height } = img;
    if (width > maxDim || height > maxDim) {
      const scale = Math.min(maxDim / width, maxDim / height);
      width = Math.max(1, Math.round(width * scale));
      height = Math.max(1, Math.round(height * scale));
    }

    const canvas = document.createElement("canvas");
    canvas.width = width;
    canvas.height = height;
    const ctx = canvas.getContext("2d");
    ctx.drawImage(img, 0, 0, width, height);

    const outMime =
      file.type === "image/png" && file.size < 450000 ? "image/png" : "image/jpeg";
    const blob = await new Promise((resolve) =>
      canvas.toBlob(resolve, outMime, outMime === "image/jpeg" ? quality : undefined)
    );
    if (!blob) return { file, dataUrl: null };

    const ext = outMime === "image/png" ? "png" : "jpg";
    const cleanName = (file.name || "photo").replace(/\.[^.]+$/, "");
    const optFile = new File([blob], `${cleanName}.${ext}`, { type: outMime });
    const dataUrl = canvas.toDataURL(
      outMime,
      outMime === "image/jpeg" ? quality : undefined
    );
    return { file: optFile, dataUrl };
  } catch {
    return { file, dataUrl: null };
  }
}

export default function UGCoreStudioWorkspace({ onSwitchToClassic }) {
  const { data: session, update: updateSession } = useSession();

  const isAdmin = Boolean(
    session?.user?.isAdmin ||
      session?.user?.role === "admin" ||
      (session?.user?.email &&
        ["obsifem@gmail.com", "bizboxmari777@gmail.com"].includes(
          session.user.email.toLowerCase().trim()
        ))
  );

  const userCredits = isAdmin
    ? 999999
    : typeof session?.user?.credits === "number"
    ? session.user.credits
    : 50;

  // Navigation tab: "full-video" | "video" | "image" | "voice" | "music"
  const [activeTab, setActiveTab] = useState("video");

  // Shared ElevenLabs state
  const [elConfigured, setElConfigured] = useState(false);
  const [elVoices, setElVoices] = useState([]);
  const [elSubscription, setElSubscription] = useState(null);
  const [selectedVoiceId, setSelectedVoiceId] = useState("");
  const [voiceSpeedId, setVoiceSpeedId] = useState("relaxed");

  // 1. VIDEO STUDIO STATE
  const [videoModelId, setVideoModelId] = useState("wan-s2v");
  const [aspectRatio, setAspectRatio] = useState("9:16");
  const [visualPrompt, setVisualPrompt] = useState("");
  const [spokenScript, setSpokenScript] = useState("");
  const [avatarUrl, setAvatarUrl] = useState("");
  const [sceneAlreadyFused, setSceneAlreadyFused] = useState(false);
  const [backgroundUrl, setBackgroundUrl] = useState("");
  const [isUploadingAsset, setIsUploadingAsset] = useState(false);
  const [isIntegratingKontext, setIsIntegratingKontext] = useState(false);
  const [isGeneratingVideo, setIsGeneratingVideo] = useState(false);
  const [activeVideoGen, setActiveVideoGen] = useState(null);
  const avatarInputRef = useRef(null);
  const bgInputRef = useRef(null);

  // 2. FULL VIDEO CREATOR (up to 30 min) STATE
  const [fullTopic, setFullTopic] = useState("");
  const [fullDurationSec, setFullDurationSec] = useState(60);
  const [fullStyle, setFullStyle] = useState("wellness");
  const [fullAspect, setFullAspect] = useState("9:16");
  const [fullTitle, setFullTitle] = useState("");
  const [fullScenes, setFullScenes] = useState([]);
  const [isPlanningFull, setIsPlanningFull] = useState(false);
  const [isProducingFull, setIsProducingFull] = useState(false);
  const [producingProgress, setProducingProgress] = useState("");
  const [fullMusicUrl, setFullMusicUrl] = useState("");
  const [isPlayingFullPreview, setIsPlayingFullPreview] = useState(false);
  const [playingSceneIdx, setPlayingSceneIdx] = useState(0);
  const [isExportingFull, setIsExportingFull] = useState(false);
  const [exportProgress, setExportProgress] = useState("");
  const fullNarrationRef = useRef(null);
  const fullMusicRef = useRef(null);

  // 3. IMAGE STUDIO STATE
  const [imgPrompt, setImgPrompt] = useState("");
  const [imgAspect, setImgAspect] = useState("9:16");
  const [imgRefUrl, setImgRefUrl] = useState("");
  const [imgMode, setImgMode] = useState("generate"); // "generate" | "kontext"
  const [isGeneratingImg, setIsGeneratingImg] = useState(false);
  const [generatedImages, setGeneratedImages] = useState([]);
  const imgRefInputRef = useRef(null);

  // 4. VOICE STUDIO STATE
  const [voiceStudioText, setVoiceStudioText] = useState("");
  const [isGeneratingVoice, setIsGeneratingVoice] = useState(false);
  const [generatedVoices, setGeneratedVoices] = useState([]);

  // 5. MUSIC STUDIO STATE
  const [musicPrompt, setMusicPrompt] = useState(MUSIC_PRESETS[0].prompt);
  const [musicDuration, setMusicDuration] = useState(15);
  const [isGeneratingMusic, setIsGeneratingMusic] = useState(false);
  const [generatedTracks, setGeneratedTracks] = useState([]);

  // Load ElevenLabs voices on mount
  useEffect(() => {
    let active = true;
    (async () => {
      try {
        const res = await fetch("/api/elevenlabs/voices");
        const data = await res.json();
        if (!active) return;
        if (res.ok && data.configured) {
          setElConfigured(true);
          const list = Array.isArray(data.voices) ? data.voices : [];
          setElVoices(list);
          setElSubscription(data.subscription || null);
          const preferred =
            list.find((v) => /nicole|español|spanish/i.test(v.name)) ||
            list.find((v) => v.category === "cloned" || v.category === "professional") ||
            list[0];
          if (preferred?.voice_id) {
            setSelectedVoiceId(preferred.voice_id);
          }
        }
      } catch (_) {}
    })();
    return () => {
      active = false;
    };
  }, []);

  // Poll active video generation
  useEffect(() => {
    const activeStatuses = ["processing", "pending", "starting", "queued"];
    if (!activeVideoGen?.id || !activeStatuses.includes(activeVideoGen.status)) {
      return;
    }
    const interval = setInterval(async () => {
      try {
        const res = await fetch(
          `/api/creations/${encodeURIComponent(activeVideoGen.id)}`
        );
        if (res.ok) {
          const data = await res.json();
          setActiveVideoGen(data);
          syncToGalleryArchive({
            id: data.id || activeVideoGen.id,
            type: "video",
            status: data.status,
            url: data.url || null,
            urls: data.urls || [],
            title: data.title || activeVideoGen.title,
            prompt: data.prompt || activeVideoGen.prompt || activeVideoGen.title,
            modelId: data.modelId || videoModelId,
            aspectRatio: data.aspectRatio || aspectRatio,
            duration: data.duration || 8,
            error: data.error || null,
          });
          if (!activeStatuses.includes(data.status)) {
            clearInterval(interval);
            if (data.status === "completed") {
              toast.success("🎬 ¡Tu video está listo y guardado en Mi Biblioteca!");
            }
          }
        } else if (res.status === 401 || res.status === 403 || res.status === 404) {
          const err = await res.json().catch(() => ({}));
          setActiveVideoGen((prev) =>
            prev
              ? {
                  ...prev,
                  status: "failed",
                  error: err.error || `Error al consultar estado (HTTP ${res.status})`,
                }
              : prev
          );
          clearInterval(interval);
        }
      } catch (_) {}
    }, 3500);
    return () => clearInterval(interval);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [activeVideoGen]);

  // Stop Full Video Player cleanly on unmount
  useEffect(() => {
    return () => {
      if (fullNarrationRef.current) fullNarrationRef.current.pause();
      if (fullMusicRef.current) fullMusicRef.current.pause();
    };
  }, []);

  const syncCredits = (remaining) => {
    if (typeof remaining === "number" && !isAdmin) {
      updateSession({ credits: remaining }).catch(() => {});
    }
  };

  // Sincroniza automáticamente cada video, imagen, audio o proyecto en Mi Biblioteca (/gallery)
  const syncToGalleryArchive = (creationObj) => {
    if (!creationObj || !creationObj.id || typeof window === "undefined") return;
    try {
      const email = session?.user?.email || null;
      const cleanEmail = email
        ? email.toLowerCase().trim().replace(/[^a-z0-9]/g, "_")
        : "guest";
      const key = `ugcore_creations_${cleanEmail}_v1`;
      const enriched = {
        userId: session?.user?.id || null,
        userEmail: email,
        createdAt: new Date().toISOString(),
        ...creationObj,
      };
      const raw = window.localStorage.getItem(key);
      const list = raw ? JSON.parse(raw) : [];
      const arr = Array.isArray(list) ? list : [];
      const idx = arr.findIndex((c) => c.id === creationObj.id);
      const merged = idx >= 0 ? { ...arr[idx], ...enriched } : enriched;
      const next =
        idx >= 0
          ? [merged, ...arr.filter((_, i) => i !== idx)]
          : [merged, ...arr];
      window.localStorage.setItem(key, JSON.stringify(next.slice(0, 60)));
    } catch (_) {}
  };

  // Upload helper with automatic compression
  const handleFileUpload = async (file, onSuccess) => {
    if (!file) return;
    setIsUploadingAsset(true);
    try {
      const { file: optFile, dataUrl } = await compressImageInBrowser(file, 1080, 0.82);
      if (optFile.size > 4_000_000) {
        toast.error("La imagen supera 4 MB o está en formato no compatible. Usa JPG o PNG.");
        return;
      }
      const fd = new FormData();
      fd.append("file", optFile);
      const res = await fetch("/api/upload", { method: "POST", body: fd });
      let finalUrl = dataUrl;
      if (res.ok) {
        const txt = await res.text();
        try {
          const parsed = JSON.parse(txt);
          finalUrl = parsed.url || dataUrl;
        } catch {}
      }
      if (!finalUrl) throw new Error("No se pudo procesar la imagen.");
      onSuccess(finalUrl);
      toast.success("Imagen cargada y optimizada.");
    } catch (err) {
      toast.error(err?.message || "Error al subir imagen.");
    } finally {
      setIsUploadingAsset(false);
    }
  };

  // Integrate Avatar into Realistic Scene via Flux Kontext before Video
  const handleIntegrateWithKontext = async () => {
    if (!avatarUrl) {
      toast.error("Sube primero tu foto de personaje/avatar.");
      return;
    }
    const sceneInstruction =
      visualPrompt.trim() ||
      "Place this exact person naturally in a serene sunlit wellness studio with plants, warm wooden tones, soft natural daylight, candid realistic 4K portrait photography";
    setIsIntegratingKontext(true);
    try {
      const res = await fetch("/api/studio/image", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          mode: "kontext",
          prompt: `Keep the exact face and identity of this person. ${sceneInstruction}`,
          inputImage: avatarUrl,
          aspectRatio,
          userEmail: session?.user?.email || null,
        }),
      });
      const data = await res.json();
      if (!res.ok || !data.imageUrl) {
        throw new Error(data.error || "No se pudo integrar la escena.");
      }
      setAvatarUrl(data.imageUrl);
      setSceneAlreadyFused(true);
      setBackgroundUrl(""); // Already fused photorealistically!
      syncCredits(data.remainingCredits);
      toast.success("✨ ¡Escena fotorrealista creada! Ahora dale a Generar Video.");
    } catch (err) {
      toast.error(err?.message || "Error integrando escena realista.");
    } finally {
      setIsIntegratingKontext(false);
    }
  };

  // Generate Single Creative Video
  const handleGenerateVideo = async () => {
    if (!visualPrompt.trim() && !spokenScript.trim()) {
      toast.error("Escribe tu Prompt Visual (Caja 1) y/o tu Guion Hablado (Caja 2).");
      return;
    }
    if (
      ["wan-s2v", "omni-human", "sync-lipsync"].includes(videoModelId) &&
      !spokenScript.trim()
    ) {
      toast.error("Escribe en la Caja 2 el guion exacto que dirá la voz.");
      return;
    }

    setIsGeneratingVideo(true);
    try {
      const res = await fetch("/api/generate", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          modelId: videoModelId,
          prompt: spokenScript.trim() || visualPrompt.trim(),
          visualPrompt: visualPrompt.trim(),
          spokenScript: spokenScript.trim(),
          userScript: spokenScript.trim(),
          settings: {
            aspect_ratio: aspectRatio,
            duration: videoModelId === "veo-3-fast" ? 8 : 8,
            resolution: "720p",
          },
          avatarUrl: avatarUrl || null,
          sceneAlreadyFused,
          backgroundUrl: backgroundUrl || null,
          images: [avatarUrl, backgroundUrl].filter(Boolean),
          voiceEngine: elConfigured ? "elevenlabs" : "auto",
          voiceSpeedId,
          elevenLabsVoiceId: selectedVoiceId || null,
          creationStyleMode: videoModelId === "ltx-video" ? "cinematic" : "avatar",
          isAdmin,
          userEmail: session?.user?.email || null,
        }),
      });

      const raw = await res.text();
      let data = {};
      try {
        data = raw ? JSON.parse(raw) : {};
      } catch {
        throw new Error(
          res.status === 413
            ? "La imagen supera el límite permitido. Sube una foto JPG/PNG estándar."
            : `Error del servidor (${res.status}).`
        );
      }
      if (!res.ok || data.error) {
        throw new Error(data.error || "No se pudo iniciar la generación del video.");
      }

      syncCredits(data.remainingCredits);
      const newGen = {
        id: data.creationId || data.id,
        type: "video",
        status: data.status || "processing",
        url: data.url || null,
        urls: data.urls || [],
        title: (spokenScript || visualPrompt).slice(0, 60),
        prompt: (spokenScript || visualPrompt).trim(),
        modelId: videoModelId,
        aspectRatio,
        duration: 8,
      };
      setActiveVideoGen(newGen);
      syncToGalleryArchive(newGen);
      toast.success("🚀 Video enviado al motor UGCore GPU. También quedará guardado en Mi Biblioteca.");
    } catch (err) {
      toast.error(err?.message || "Error al generar el video.");
    } finally {
      setIsGeneratingVideo(false);
    }
  };

  // Preview Voice in Video Studio
  const handleQuickVoiceTest = async (textOverride = null) => {
    const sample = (textOverride || spokenScript || "").trim();
    if (!sample) {
      toast.error("Escribe primero un texto en la Caja 2 (Guion Hablado).");
      return;
    }
    const loadingToast = toast.loading("Generando vista previa de voz HD...");
    try {
      const res = await fetch("/api/elevenlabs/tts", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          text: sample.slice(0, 260),
          voiceId: selectedVoiceId || undefined,
          voiceSpeedId,
        }),
      });
      const data = await res.json();
      toast.dismiss(loadingToast);
      if (!res.ok || !data.audioUrl) {
        throw new Error(data.error || "No se pudo sintetizar la voz.");
      }
      const audio = new Audio(data.audioUrl);
      await audio.play();
      toast.success("🔊 Reproduciendo vista previa de voz HD.");
    } catch (err) {
      toast.dismiss(loadingToast);
      toast.error(err?.message || "Error probando voz.");
    }
  };

  // FULL VIDEO CREATOR: Step 1 — AI Director Storyboard (15s to 30 min)
  const handleRunDirector = async () => {
    if (!fullTopic.trim()) {
      toast.error("Escribe tu idea o tema para el video.");
      return;
    }
    setIsPlanningFull(true);
    try {
      const res = await fetch("/api/studio/director", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          topic: fullTopic.trim(),
          durationSeconds: fullDurationSec,
          style: fullStyle,
          tone: "cálido, humano, claro y persuasivo",
        }),
      });
      const data = await res.json();
      if (!res.ok || !Array.isArray(data.scenes)) {
        throw new Error(data.error || "No se pudo planificar el video.");
      }
      setFullTitle(data.title || fullTopic.slice(0, 60));
      setFullScenes(
        data.scenes.map((sc) => ({
          ...sc,
          imageUrl: null,
          audioUrl: null,
          status: "draft",
        }))
      );
      toast.success(
        `✨ Director IA creó ${data.scenes.length} escenas (${Math.round(
          fullDurationSec / 60 >= 1 ? fullDurationSec / 60 : fullDurationSec
        )}${fullDurationSec >= 60 ? " min" : "s"}). Puedes editar cualquier texto antes de producir.`
      );
    } catch (err) {
      toast.error(err?.message || "Error con el Director IA.");
    } finally {
      setIsPlanningFull(false);
    }
  };

  // FULL VIDEO CREATOR: Produce single scene or all scenes (Flux Image + ElevenLabs Audio)
  const produceSceneAssets = async (sceneIndex) => {
    const target = fullScenes[sceneIndex];
    if (!target) return null;

    setFullScenes((prev) =>
      prev.map((s, i) => (i === sceneIndex ? { ...s, status: "generating" } : s))
    );

    try {
      const [imgRes, ttsRes] = await Promise.all([
        target.imageUrl
          ? Promise.resolve({ ok: true, json: async () => ({ imageUrl: target.imageUrl }) })
          : fetch("/api/studio/image", {
              method: "POST",
              headers: { "Content-Type": "application/json" },
              body: JSON.stringify({
                mode: "generate",
                prompt: target.visualPrompt,
                aspectRatio: fullAspect,
                userEmail: session?.user?.email || null,
              }),
            }),
        target.audioUrl
          ? Promise.resolve({ ok: true, json: async () => ({ audioUrl: target.audioUrl }) })
          : fetch("/api/elevenlabs/tts", {
              method: "POST",
              headers: { "Content-Type": "application/json" },
              body: JSON.stringify({
                text: target.spokenScript,
                voiceId: selectedVoiceId || undefined,
                voiceSpeedId,
              }),
            }),
      ]);

      const imgData = await imgRes.json();
      const ttsData = await ttsRes.json();

      if (!imgRes.ok || !imgData.imageUrl) {
        throw new Error(imgData.error || `Error generando imagen de escena ${sceneIndex + 1}`);
      }
      if (!ttsRes.ok || !ttsData.audioUrl) {
        throw new Error(ttsData.error || `Error generando voz de escena ${sceneIndex + 1}`);
      }

      syncCredits(imgData.remainingCredits);

      const updated = {
        ...target,
        imageUrl: imgData.imageUrl,
        audioUrl: ttsData.audioUrl,
        status: "ready",
      };
      setFullScenes((prev) =>
        prev.map((s, i) => (i === sceneIndex ? updated : s))
      );
      syncToGalleryArchive({
        id: `full_${(fullTitle || "proyecto").toLowerCase().replace(/[^a-z0-9]/g, "").slice(0, 16)}_${sceneIndex + 1}`,
        type: "image",
        status: "completed",
        url: imgData.imageUrl,
        title: `${fullTitle || "Creador Completo"} · ${target.title}`,
        prompt: target.spokenScript || target.visualPrompt,
        modelId: "full-video-creator",
        aspectRatio: fullAspect,
        duration: target.durationSeconds || 10,
      });
      return updated;
    } catch (err) {
      setFullScenes((prev) =>
        prev.map((s, i) =>
          i === sceneIndex ? { ...s, status: "error", error: err?.message } : s
        )
      );
      toast.error(err?.message || `Error en escena ${sceneIndex + 1}`);
      return null;
    }
  };

  const handleProduceAllScenes = async () => {
    if (!fullScenes.length) return;
    setIsProducingFull(true);
    try {
      for (let i = 0; i < fullScenes.length; i++) {
        if (fullScenes[i].status === "ready" && fullScenes[i].imageUrl && fullScenes[i].audioUrl) {
          continue;
        }
        setProducingProgress(`Produciendo escena ${i + 1} de ${fullScenes.length} (Imagen HD + Voz HD)...`);
        const ok = await produceSceneAssets(i);
        if (!ok) break;
      }
      toast.success("🎬 ¡Producción completada! Ya puedes reproducir tu video completo con narración.");
    } finally {
      setIsProducingFull(false);
      setProducingProgress("");
    }
  };

  // Play Full Multi-Scene Cinema Preview (synchronized narration + Ken Burns + music)
  const playFullSceneAt = (idx) => {
    const readyScenes = fullScenes.filter((s) => s.imageUrl && s.audioUrl);
    if (!readyScenes.length) {
      toast.error("Primero produce las escenas para reproducir el video completo.");
      return;
    }
    if (idx >= readyScenes.length) {
      setIsPlayingFullPreview(false);
      if (fullMusicRef.current) fullMusicRef.current.pause();
      return;
    }

    setPlayingSceneIdx(idx);
    setIsPlayingFullPreview(true);

    if (fullNarrationRef.current) {
      fullNarrationRef.current.pause();
    }
    const narration = new Audio(readyScenes[idx].audioUrl);
    fullNarrationRef.current = narration;
    narration.onended = () => {
      playFullSceneAt(idx + 1);
    };
    narration.play().catch(() => setIsPlayingFullPreview(false));

    if (fullMusicUrl && idx === 0) {
      if (fullMusicRef.current) fullMusicRef.current.pause();
      const bgm = new Audio(fullMusicUrl);
      bgm.loop = true;
      bgm.volume = 0.16;
      fullMusicRef.current = bgm;
      bgm.play().catch(() => {});
    }
  };

  const stopFullPreview = () => {
    setIsPlayingFullPreview(false);
    if (fullNarrationRef.current) {
      fullNarrationRef.current.pause();
      fullNarrationRef.current = null;
    }
    if (fullMusicRef.current) {
      fullMusicRef.current.pause();
      fullMusicRef.current = null;
    }
  };

  // Export Full Multi-Scene Video with synchronized Voice + Background Music + Ken Burns + Subtitles
  const handleExportFullVideo = async () => {
    const readyScenes = fullScenes.filter((s) => s.imageUrl && s.audioUrl);
    if (!readyScenes.length) {
      toast.error("Produce primero al menos 1 escena antes de descargar el video completo.");
      return;
    }
    stopFullPreview();
    setIsExportingFull(true);
    setExportProgress("Preparando lienzo y mezclador de audio...");

    let audioCtx = null;
    let musicSource = null;

    try {
      const width = fullAspect === "16:9" ? 1280 : 720;
      const height = fullAspect === "16:9" ? 720 : 1280;
      const canvas = document.createElement("canvas");
      canvas.width = width;
      canvas.height = height;
      const ctx = canvas.getContext("2d");

      const AudioContextCtor = window.AudioContext || window.webkitAudioContext;
      audioCtx = new AudioContextCtor();
      if (audioCtx.state === "suspended") {
        await audioCtx.resume();
      }
      const audioDest = audioCtx.createMediaStreamDestination();

      const loadProxiedUrl = (url) =>
        url && url.startsWith("https://")
          ? `/api/studio/media-proxy?url=${encodeURIComponent(url)}`
          : url;

      // Optional looping background music at subtle 16% volume
      if (fullMusicUrl) {
        try {
          const musicResp = await fetch(loadProxiedUrl(fullMusicUrl));
          if (musicResp.ok) {
            const musicArr = await musicResp.arrayBuffer();
            const musicBuf = await audioCtx.decodeAudioData(musicArr);
            musicSource = audioCtx.createBufferSource();
            musicSource.buffer = musicBuf;
            musicSource.loop = true;
            const bgGain = audioCtx.createGain();
            bgGain.gain.value = 0.16;
            musicSource.connect(bgGain);
            bgGain.connect(audioDest);
          }
        } catch (musicErr) {
          console.warn("[EXPORT_BGM_SKIP]", musicErr);
        }
      }

      const canvasStream = canvas.captureStream(30);
      const combinedStream = new MediaStream([
        ...canvasStream.getVideoTracks(),
        ...audioDest.stream.getAudioTracks(),
      ]);

      const mimeCandidates = [
        "video/mp4;codecs=avc1,mp4a.40.2",
        "video/mp4",
        "video/webm;codecs=vp9,opus",
        "video/webm;codecs=vp8,opus",
        "video/webm",
      ];
      const chosenMime =
        mimeCandidates.find(
          (m) => typeof MediaRecorder !== "undefined" && MediaRecorder.isTypeSupported(m)
        ) || "video/webm";

      const recorder = new MediaRecorder(combinedStream, {
        mimeType: chosenMime,
        videoBitsPerSecond: 3_500_000,
      });
      const chunks = [];
      recorder.ondataavailable = (ev) => {
        if (ev.data && ev.data.size > 0) chunks.push(ev.data);
      };

      const stopPromise = new Promise((resolve) => {
        recorder.onstop = resolve;
      });

      const wrapText = (text, maxWidth) => {
        const words = String(text || "").split(/\s+/);
        const lines = [];
        let line = "";
        for (const w of words) {
          const test = line ? `${line} ${w}` : w;
          if (ctx.measureText(test).width > maxWidth && line) {
            lines.push(line);
            line = w;
          } else {
            line = test;
          }
        }
        if (line) lines.push(line);
        return lines.slice(0, 4);
      };

      recorder.start(250);
      if (musicSource) musicSource.start(0);

      for (let i = 0; i < readyScenes.length; i++) {
        const sc = readyScenes[i];
        setExportProgress(`Grabando escena ${i + 1} de ${readyScenes.length} con voz HD...`);

        // Load scene image safely via proxy
        const imgEl = await new Promise((resolve, reject) => {
          const im = new Image();
          im.crossOrigin = "anonymous";
          im.onload = () => resolve(im);
          im.onerror = reject;
          im.src = loadProxiedUrl(sc.imageUrl);
        });

        // Decode narration audio
        const audioResp = await fetch(loadProxiedUrl(sc.audioUrl));
        const audioArr = await audioResp.arrayBuffer();
        const audioBuf = await audioCtx.decodeAudioData(audioArr);

        const sceneDurationMs = Math.max(2500, Math.ceil(audioBuf.duration * 1000) + 350);
        const voiceSrc = audioCtx.createBufferSource();
        voiceSrc.buffer = audioBuf;
        const voiceGain = audioCtx.createGain();
        voiceGain.gain.value = 1.0;
        voiceSrc.connect(voiceGain);
        voiceGain.connect(audioDest);

        const startTime = performance.now();
        voiceSrc.start(0);

        await new Promise((resolve) => {
          const renderFrame = () => {
            const elapsed = performance.now() - startTime;
            const progress = Math.min(1, elapsed / sceneDurationMs);

            // Smooth Ken Burns zoom
            const zoom =
              sc.cameraMotion === "slow-zoom-out"
                ? 1.12 - 0.12 * progress
                : 1.0 + 0.12 * progress;
            const imgRatio = imgEl.width / imgEl.height;
            const canvasRatio = width / height;
            let drawW = width;
            let drawH = height;
            if (imgRatio > canvasRatio) {
              drawH = height * zoom;
              drawW = drawH * imgRatio;
            } else {
              drawW = width * zoom;
              drawH = drawW / imgRatio;
            }
            const offsetX = (width - drawW) / 2;
            const offsetY = (height - drawH) / 2;

            ctx.fillStyle = "#090910";
            ctx.fillRect(0, 0, width, height);
            ctx.drawImage(imgEl, offsetX, offsetY, drawW, drawH);

            // Bottom cinematic gradient + crisp subtitles
            const grad = ctx.createLinearGradient(0, height * 0.65, 0, height);
            grad.addColorStop(0, "rgba(0,0,0,0)");
            grad.addColorStop(1, "rgba(0,0,0,0.88)");
            ctx.fillStyle = grad;
            ctx.fillRect(0, height * 0.65, width, height * 0.35);

            ctx.font = `bold ${fullAspect === "16:9" ? 28 : 26}px sans-serif`;
            ctx.textAlign = "center";
            const lines = wrapText(sc.spokenScript, width - 80);
            const lineHeight = 36;
            const startY = height - 56 - (lines.length - 1) * lineHeight;
            lines.forEach((ln, lIdx) => {
              ctx.fillStyle = "rgba(0,0,0,0.75)";
              ctx.fillText(ln, width / 2 + 2, startY + lIdx * lineHeight + 2);
              ctx.fillStyle = "#ffffff";
              ctx.fillText(ln, width / 2, startY + lIdx * lineHeight);
            });

            if (elapsed < sceneDurationMs) {
              requestAnimationFrame(renderFrame);
            } else {
              resolve();
            }
          };
          requestAnimationFrame(renderFrame);
        });
      }

      if (musicSource) {
        try {
          musicSource.stop();
        } catch {}
      }
      recorder.stop();
      await stopPromise;

      const blob = new Blob(chunks, { type: chosenMime });
      const ext = chosenMime.includes("mp4") ? "mp4" : "webm";
      const dlUrl = URL.createObjectURL(blob);
      const a = document.createElement("a");
      a.href = dlUrl;
      a.download = `${(fullTitle || "ugcore-video")
        .toLowerCase()
        .replace(/[^a-z0-9]+/g, "-")
        .slice(0, 40)}-completo.${ext}`;
      document.body.appendChild(a);
      a.click();
      document.body.removeChild(a);
      URL.revokeObjectURL(dlUrl);
      toast.success(`🎉 ¡Video completo descargado (.${ext}) con audio y subtítulos!`);
    } catch (err) {
      console.error("[EXPORT_FULL_VIDEO_ERROR]", err);
      toast.error(err?.message || "No se pudo exportar el video completo.");
    } finally {
      if (audioCtx) {
        try {
          await audioCtx.close();
        } catch {}
      }
      setIsExportingFull(false);
      setExportProgress("");
    }
  };

  // IMAGE STUDIO: Generate Image (Flux Schnell / Kontext)
  const handleGenerateImage = async () => {
    if (!imgPrompt.trim()) {
      toast.error("Describe la imagen que deseas crear.");
      return;
    }
    if (imgMode === "kontext" && !imgRefUrl) {
      toast.error("Sube primero tu foto de referencia para integrarla en la escena.");
      return;
    }
    setIsGeneratingImg(true);
    try {
      const res = await fetch("/api/studio/image", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          mode: imgMode,
          prompt: imgPrompt.trim(),
          aspectRatio: imgAspect,
          inputImage: imgMode === "kontext" ? imgRefUrl : null,
          userEmail: session?.user?.email || null,
        }),
      });
      const data = await res.json();
      if (!res.ok || !data.imageUrl) {
        throw new Error(data.error || "Error generando imagen.");
      }
      syncCredits(data.remainingCredits);
      const imgRecord = {
        id: `img-${Date.now()}`,
        url: data.imageUrl,
        prompt: imgPrompt.trim(),
        aspectRatio: imgAspect,
        mode: imgMode,
      };
      setGeneratedImages((prev) => [imgRecord, ...prev]);
      syncToGalleryArchive({
        id: imgRecord.id,
        type: "image",
        status: "completed",
        url: data.imageUrl,
        title: imgPrompt.trim().slice(0, 60),
        prompt: imgPrompt.trim(),
        modelId: imgMode === "kontext" ? "scene-fusion" : "vision-hd",
        aspectRatio: imgAspect,
      });
      toast.success("🖼️ ¡Imagen HD generada y guardada en Mi Biblioteca!");
    } catch (err) {
      toast.error(err?.message || "No se pudo generar la imagen.");
    } finally {
      setIsGeneratingImg(false);
    }
  };

  // VOICE STUDIO: Generate ElevenLabs MP3
  const handleGenerateVoiceStudio = async () => {
    if (!voiceStudioText.trim()) {
      toast.error("Escribe el texto para generar la locución.");
      return;
    }
    setIsGeneratingVoice(true);
    try {
      const res = await fetch("/api/elevenlabs/tts", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          text: voiceStudioText.trim(),
          voiceId: selectedVoiceId || undefined,
          voiceSpeedId,
        }),
      });
      const data = await res.json();
      if (!res.ok || !data.audioUrl) {
        throw new Error(data.error || "Error generando voz.");
      }
      const voiceName =
        elVoices.find((v) => v.voice_id === selectedVoiceId)?.name ||
        "Voz UGCore HD";
      setGeneratedVoices((prev) => [
        {
          id: `v-${Date.now()}`,
          url: data.audioUrl,
          text: voiceStudioText.trim(),
          voiceName,
        },
        ...prev,
      ]);
      toast.success("🎙️ ¡Locución HD generada!");
    } catch (err) {
      toast.error(err?.message || "Error al generar la voz.");
    } finally {
      setIsGeneratingVoice(false);
    }
  };

  // MUSIC STUDIO: Generate MusicGen track
  const handleGenerateMusic = async () => {
    if (!musicPrompt.trim()) {
      toast.error("Describe el estilo de música que deseas.");
      return;
    }
    setIsGeneratingMusic(true);
    try {
      const res = await fetch("/api/studio/music", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          prompt: musicPrompt.trim(),
          duration: musicDuration,
          userEmail: session?.user?.email || null,
        }),
      });
      const data = await res.json();
      if (!res.ok || !data.audioUrl) {
        throw new Error(data.error || "Error generando música.");
      }
      syncCredits(data.remainingCredits);
      const trackRecord = {
        id: `m-${Date.now()}`,
        url: data.audioUrl,
        prompt: musicPrompt.trim(),
        duration: musicDuration,
      };
      setGeneratedTracks((prev) => [trackRecord, ...prev]);
      syncToGalleryArchive({
        id: trackRecord.id,
        type: "audio",
        status: "completed",
        url: data.audioUrl,
        title: `Música IA (${musicDuration}s)`,
        prompt: musicPrompt.trim(),
        modelId: "ugcore-music",
        duration: musicDuration,
      });
      toast.success("🎵 ¡Pista musical generada y guardada en Mi Biblioteca!");
    } catch (err) {
      toast.error(err?.message || "Error generando música IA.");
    } finally {
      setIsGeneratingMusic(false);
    }
  };

  const navItems = [
    {
      id: "full-video",
      label: "Creador Completo",
      sub: "Videos hasta 30 min",
      icon: FiFilm,
      badge: "PRO",
    },
    {
      id: "video",
      label: "Estudio de Video",
      sub: "Avatar · Cine 4K",
      icon: FiVideo,
    },
    {
      id: "image",
      label: "Imágenes IA",
      sub: "Escenas · Fusión HD",
      icon: FiImage,
    },
    {
      id: "voice",
      label: "Estudio de Voz",
      sub: "Voces Naturales HD",
      icon: FiMic,
    },
    {
      id: "music",
      label: "Música IA",
      sub: "Fondos sonoros",
      icon: FiMusic,
    },
  ];

  const readyFullScenes = fullScenes.filter((s) => s.imageUrl && s.audioUrl);
  const currentPlayingScene = readyFullScenes[playingSceneIdx] || readyFullScenes[0];
  const selectedVideoModelObj =
    VIDEO_MODELS.find((m) => m.id === videoModelId) || VIDEO_MODELS[0];

  return (
    <div className="min-h-[calc(100vh-64px)] w-full bg-bg-page text-foreground flex flex-col lg:flex-row">
      {/* LEFT SIDEBAR — UGCore Studio Unified Navigation */}
      <aside className="w-full lg:w-64 shrink-0 border-b lg:border-b-0 lg:border-r border-glass-border bg-bg-card/70 backdrop-blur-xl p-4 flex flex-col justify-between gap-4">
        <div className="space-y-4">
          <div className="px-2">
            <div className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-violet-500/15 border border-violet-500/30 text-[10px] font-extrabold uppercase tracking-wider text-violet-300">
              <FiZap size={11} />
              <span>Estudio Creativo Todo-en-Uno</span>
            </div>
            <h1 className="mt-2 text-lg font-extrabold tracking-tight text-foreground">
              UGCore Studio
            </h1>
            <p className="text-[11px] text-muted leading-snug">
              Imágenes, Videos hasta 30 min, Voces HD y Música en un solo lugar.
            </p>
          </div>

          <nav className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-1 gap-1.5">
            {navItems.map((item) => {
              const Icon = item.icon;
              const isActive = activeTab === item.id;
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => setActiveTab(item.id)}
                  className={`w-full flex items-center justify-between gap-2 px-3 py-2.5 rounded-xl text-left transition-all cursor-pointer border ${
                    isActive
                      ? "bg-gradient-to-r from-violet-600/90 to-indigo-600/90 text-white border-violet-400/50 shadow-lg shadow-violet-600/20"
                      : "bg-transparent hover:bg-glass-hover text-foreground/80 border-transparent"
                  }`}
                >
                  <div className="flex items-center gap-2.5 min-w-0">
                    <Icon size={16} className="shrink-0" />
                    <div className="truncate">
                      <div className="text-xs font-bold leading-tight truncate">
                        {item.label}
                      </div>
                      <div
                        className={`text-[10px] truncate ${
                          isActive ? "text-violet-100" : "text-muted"
                        }`}
                      >
                        {item.sub}
                      </div>
                    </div>
                  </div>
                  {item.badge && (
                    <span
                      className={`text-[9px] font-black px-1.5 py-0.5 rounded shrink-0 ${
                        isActive
                          ? "bg-white/20 text-white"
                          : "bg-violet-500/20 text-violet-300"
                      }`}
                    >
                      {item.badge}
                    </span>
                  )}
                </button>
              );
            })}
          </nav>

          <div className="pt-2 border-t border-glass-border/60 space-y-1.5">
            <Link
              href="/gallery"
              className="w-full flex items-center gap-2.5 px-3 py-2 rounded-xl text-xs font-semibold text-muted hover:text-foreground hover:bg-glass-hover transition-colors"
            >
              <FiFolder size={15} />
              <span>Mi Biblioteca de Creaciones</span>
            </Link>
            <Link
              href="/pricing"
              className="w-full flex items-center gap-2.5 px-3 py-2 rounded-xl text-xs font-semibold text-muted hover:text-foreground hover:bg-glass-hover transition-colors"
            >
              <FiCreditCard size={15} />
              <span>Recargar Créditos ($9+)</span>
            </Link>
          </div>
        </div>

        {/* Credit Balance & Status Footer */}
        <div className="space-y-2.5">
          <div className="p-3 rounded-2xl bg-gradient-to-br from-violet-950/50 to-indigo-950/40 border border-violet-500/30 space-y-2">
            <div className="flex items-center justify-between">
              <span className="text-[10px] font-bold uppercase tracking-wider text-violet-300">
                Tu Saldo
              </span>
              <span className="text-xs font-black text-white">
                {isAdmin ? "∞ Admin" : `${userCredits.toLocaleString()} CR`}
              </span>
            </div>
            {elConfigured && (
              <div className="text-[10px] text-emerald-300 font-semibold flex items-center gap-1.5">
                <span className="w-2 h-2 rounded-full bg-emerald-400 inline-block" />
                <span>
                  Voz UGCore HD{" "}
                  {isAdmin && elSubscription
                    ? `(${elSubscription.charactersRemaining.toLocaleString()} chars)`
                    : "Activa"}
                </span>
              </div>
            )}
            <Link
              href="/pricing"
              className="w-full inline-flex items-center justify-center gap-1.5 px-3 py-2 rounded-xl bg-violet-600 hover:bg-violet-500 text-white text-[11px] font-bold transition-colors"
            >
              <FiZap size={12} />
              <span>Recargar Créditos · $9 USD</span>
            </Link>
          </div>

          {onSwitchToClassic && (
            <button
              type="button"
              onClick={onSwitchToClassic}
              className="w-full flex items-center justify-center gap-1.5 py-1.5 text-[10px] font-semibold text-muted hover:text-foreground cursor-pointer transition-colors"
            >
              <FiSliders size={11} />
              <span>Herramientas Avanzadas Clásicas</span>
            </button>
          )}
        </div>
      </aside>

      {/* MAIN STUDIO WORKSPACE */}
      <main className="flex-1 overflow-y-auto p-4 sm:p-6 lg:p-8 max-w-6xl mx-auto w-full space-y-6">
        {/* ============================================================
            TAB 1: FULL VIDEO CREATOR (15s hasta 30 minutos)
           ============================================================ */}
        {activeTab === "full-video" && (
          <div className="space-y-6">
            <div className="flex flex-wrap items-end justify-between gap-4">
              <div>
                <span className="inline-flex items-center gap-1.5 text-[11px] font-extrabold uppercase tracking-widest text-violet-400">
                  <FiFilm /> Full Video Creator · 15s hasta 30 minutos
                </span>
                <h2 className="text-2xl sm:text-3xl font-black tracking-tight mt-1">
                  Crea un video completo desde una idea
                </h2>
                <p className="text-xs sm:text-sm text-muted mt-1 max-w-2xl">
                  El Director IA divide tu idea en capítulos y escenas visuales, genera imágenes HD coherentes, narra con voces naturales de estudio y mezcla música de fondo.
                </p>
              </div>
            </div>

            {/* Brief & Controls Card */}
            <div className="rounded-2xl border border-glass-border bg-bg-card/80 p-5 space-y-4 shadow-xl">
              <div>
                <label className="text-xs font-bold uppercase tracking-wide text-foreground block mb-1.5">
                  1. ¿De qué trata tu video?
                </label>
                <textarea
                  value={fullTopic}
                  onChange={(e) => setFullTopic(e.target.value)}
                  rows={2}
                  placeholder="Ej: Guía relajante sobre cómo la terapia de sonido con cuencos tibetanos reduce el estrés, mejora el sueño y equilibra tu energía..."
                  className="w-full rounded-xl bg-bg-page border border-glass-border px-3.5 py-2.5 text-sm text-foreground placeholder-muted outline-none focus:border-violet-500"
                />
              </div>

              {/* Duration Pills (15s to 30 min) */}
              <div>
                <label className="text-xs font-bold uppercase tracking-wide text-foreground block mb-1.5">
                  2. Duración objetivo (hasta 30 minutos)
                </label>
                <div className="flex flex-wrap gap-2">
                  {DURATION_PRESETS.map((d) => (
                    <button
                      key={d.seconds}
                      type="button"
                      onClick={() => setFullDurationSec(d.seconds)}
                      className={`px-3 py-1.5 rounded-xl text-xs font-bold border transition-all cursor-pointer ${
                        fullDurationSec === d.seconds
                          ? "bg-violet-600 text-white border-violet-400 shadow-md"
                          : "bg-bg-page text-muted hover:text-foreground border-glass-border"
                      }`}
                    >
                      {d.label}{" "}
                      <span className="opacity-70 text-[10px]">· {d.tag}</span>
                    </button>
                  ))}
                </div>
              </div>

              {/* Style, Aspect Ratio, Voice */}
              <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
                <div>
                  <label className="text-[11px] font-bold uppercase text-muted block mb-1">
                    Estilo Visual
                  </label>
                  <select
                    value={fullStyle}
                    onChange={(e) => setFullStyle(e.target.value)}
                    className="w-full px-3 py-2 rounded-xl bg-bg-page border border-glass-border text-xs font-semibold text-foreground outline-none focus:border-violet-500"
                  >
                    {VISUAL_STYLES.map((st) => (
                      <option key={st.id} value={st.id}>
                        {st.label}
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className="text-[11px] font-bold uppercase text-muted block mb-1">
                    Formato
                  </label>
                  <select
                    value={fullAspect}
                    onChange={(e) => setFullAspect(e.target.value)}
                    className="w-full px-3 py-2 rounded-xl bg-bg-page border border-glass-border text-xs font-semibold text-foreground outline-none focus:border-violet-500"
                  >
                    <option value="9:16">📱 Vertical 9:16 (Reels / TikTok / Shorts)</option>
                    <option value="16:9">🖥️ Horizontal 16:9 (YouTube / Web)</option>
                  </select>
                </div>

                <div>
                  <label className="text-[11px] font-bold uppercase text-muted block mb-1">
                    Voz Narradora (UGCore Voice HD)
                  </label>
                  <select
                    value={selectedVoiceId}
                    onChange={(e) => setSelectedVoiceId(e.target.value)}
                    className="w-full px-3 py-2 rounded-xl bg-bg-page border border-emerald-500/40 text-xs font-semibold text-foreground outline-none focus:border-emerald-400"
                  >
                    {elVoices.length === 0 ? (
                      <option value="">Voz Español HD (Automática)</option>
                    ) : (
                      elVoices.map((v) => (
                        <option key={v.voice_id} value={v.voice_id}>
                          {v.category === "cloned" ? "⭐ " : "🎙️ "}
                          {v.name}
                        </option>
                      ))
                    )}
                  </select>
                </div>
              </div>

              <div className="flex flex-wrap items-center justify-between gap-3 pt-2">
                <div className="text-xs text-muted">
                  Costo estimado:{" "}
                  <strong className="text-foreground">
                    {fullDurationSec <= 30
                      ? TOOL_CREDIT_COSTS["wan-s2v"]
                      : Math.max(1, Math.ceil(fullDurationSec / 60)) *
                        TOOL_CREDIT_COSTS.fullVideoPerMin}{" "}
                    CR
                  </strong>{" "}
                  (15 CR/min • Planificar guion con Director IA es gratis)
                </div>

                <button
                  type="button"
                  disabled={isPlanningFull}
                  onClick={handleRunDirector}
                  className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-gradient-to-r from-violet-600 to-indigo-600 hover:from-violet-500 hover:to-indigo-500 text-white text-xs sm:text-sm font-extrabold shadow-lg shadow-violet-600/25 cursor-pointer disabled:opacity-50"
                >
                  {isPlanningFull ? (
                    <>
                      <FiLoader className="animate-spin" />
                      <span>Director IA creando escenas...</span>
                    </>
                  ) : (
                    <>
                      <FiZap />
                      <span>✨ Crear Guion y Escenas con Director IA</span>
                    </>
                  )}
                </button>
              </div>
            </div>

            {/* Generated Storyboard + Multi-Scene Cinema Player */}
            {fullScenes.length > 0 && (
              <div className="space-y-5">
                <div className="flex flex-wrap items-center justify-between gap-3 bg-bg-card/80 border border-glass-border rounded-2xl p-4">
                  <div>
                    <h3 className="text-base font-extrabold text-foreground">
                      📋 Guion Técnico: {fullTitle}
                    </h3>
                    <p className="text-xs text-muted">
                      {fullScenes.length} escenas · {readyFullScenes.length} producidas
                      {fullMusicUrl ? " · 🎵 Música de fondo conectada" : ""}
                    </p>
                  </div>
                  <div className="flex flex-wrap items-center gap-2">
                    <button
                      type="button"
                      disabled={isProducingFull}
                      onClick={handleProduceAllScenes}
                      className="inline-flex items-center gap-2 px-4 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-extrabold cursor-pointer disabled:opacity-50"
                    >
                      {isProducingFull ? (
                        <>
                          <FiLoader className="animate-spin" />
                          <span>{producingProgress || "Produciendo..."}</span>
                        </>
                      ) : (
                        <>
                          <FiPlay />
                          <span>🚀 Producir Todas las Escenas (Imágenes + Voz)</span>
                        </>
                      )}
                    </button>

                    {readyFullScenes.length > 0 && (
                      <>
                        <button
                          type="button"
                          onClick={() =>
                            isPlayingFullPreview ? stopFullPreview() : playFullSceneAt(0)
                          }
                          className="inline-flex items-center gap-2 px-4 py-2 rounded-xl bg-violet-600 hover:bg-violet-500 text-white text-xs font-extrabold cursor-pointer"
                        >
                          {isPlayingFullPreview ? <FiPause /> : <FiPlay />}
                          <span>
                            {isPlayingFullPreview
                              ? "Detener Reproducción"
                              : "▶️ Reproducir Video Completo"}
                          </span>
                        </button>

                        <button
                          type="button"
                          disabled={isExportingFull}
                          onClick={handleExportFullVideo}
                          className="inline-flex items-center gap-2 px-4 py-2 rounded-xl bg-indigo-600 hover:bg-indigo-500 text-white text-xs font-extrabold cursor-pointer disabled:opacity-50"
                        >
                          {isExportingFull ? (
                            <>
                              <FiLoader className="animate-spin" />
                              <span>{exportProgress || "Exportando video..."}</span>
                            </>
                          ) : (
                            <>
                              <FiDownload />
                              <span>⬇️ Descargar Video Completo</span>
                            </>
                          )}
                        </button>
                      </>
                    )}
                  </div>
                </div>

                {/* Live Full Cinema Player when scenes are ready */}
                {readyFullScenes.length > 0 && currentPlayingScene && (
                  <div className="rounded-2xl overflow-hidden border border-violet-500/40 bg-black relative mx-auto max-w-2xl shadow-2xl">
                    <div
                      className={`relative overflow-hidden ${
                        fullAspect === "9:16" ? "aspect-[9/16] max-h-[540px] mx-auto" : "aspect-video"
                      }`}
                    >
                      { }
                      <img
                        src={currentPlayingScene.imageUrl}
                        alt={currentPlayingScene.title}
                        className={`w-full h-full object-cover transition-transform duration-[8000ms] ease-linear ${
                          isPlayingFullPreview ? "scale-110" : "scale-100"
                        }`}
                      />
                      <div className="absolute inset-x-0 bottom-0 p-5 bg-gradient-to-t from-black/90 via-black/50 to-transparent text-center">
                        <span className="inline-block px-2 py-0.5 rounded bg-violet-600/90 text-[10px] font-bold text-white mb-2">
                          {currentPlayingScene.title} ({playingSceneIdx + 1}/
                          {readyFullScenes.length})
                        </span>
                        <p className="text-sm sm:text-base font-bold text-white drop-shadow leading-snug">
                          {currentPlayingScene.spokenScript}
                        </p>
                      </div>
                    </div>
                  </div>
                )}

                {/* Editable Scenes Grid */}
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  {fullScenes.map((sc, idx) => (
                    <div
                      key={sc.id}
                      className="rounded-2xl border border-glass-border bg-bg-card/80 p-4 space-y-3 flex flex-col justify-between"
                    >
                      <div className="space-y-2.5">
                        <div className="flex items-center justify-between gap-2">
                          <span className="text-xs font-extrabold text-violet-300">
                            {sc.title} · ~{sc.durationSeconds}s
                          </span>
                          <span
                            className={`text-[10px] font-bold px-2 py-0.5 rounded-full ${
                              sc.status === "ready"
                                ? "bg-emerald-500/20 text-emerald-300"
                                : sc.status === "generating"
                                ? "bg-amber-500/20 text-amber-300"
                                : "bg-glass-bg text-muted"
                            }`}
                          >
                            {sc.status === "ready"
                              ? "✅ Lista"
                              : sc.status === "generating"
                              ? "⏳ Creando..."
                              : "Borrador"}
                          </span>
                        </div>

                        {sc.imageUrl && (
                           
                          <img
                            src={sc.imageUrl}
                            alt={sc.title}
                            className="w-full h-40 object-cover rounded-xl border border-glass-border"
                          />
                        )}

                        <div>
                          <label className="text-[10px] font-bold uppercase text-violet-300 block mb-1">
                            🎬 Prompt Visual (NO se lee)
                          </label>
                          <textarea
                            value={sc.visualPrompt}
                            onChange={(e) =>
                              setFullScenes((prev) =>
                                prev.map((item, i) =>
                                  i === idx ? { ...item, visualPrompt: e.target.value } : item
                                )
                              )
                            }
                            rows={2}
                            className="w-full rounded-lg bg-bg-page border border-glass-border p-2 text-[11px] text-foreground outline-none focus:border-violet-500"
                          />
                        </div>

                        <div>
                          <label className="text-[10px] font-bold uppercase text-emerald-300 block mb-1">
                            🎙️ Guion Hablado (Voz HD)
                          </label>
                          <textarea
                            value={sc.spokenScript}
                            onChange={(e) =>
                              setFullScenes((prev) =>
                                prev.map((item, i) =>
                                  i === idx ? { ...item, spokenScript: e.target.value } : item
                                )
                              )
                            }
                            rows={2}
                            className="w-full rounded-lg bg-bg-page border border-glass-border p-2 text-[11px] text-foreground outline-none focus:border-emerald-500"
                          />
                        </div>
                      </div>

                      <div className="flex flex-wrap items-center justify-between gap-2 pt-2 border-t border-glass-border/60">
                        <button
                          type="button"
                          onClick={() => produceSceneAssets(idx)}
                          disabled={sc.status === "generating"}
                          className="px-3 py-1.5 rounded-lg bg-violet-600/20 hover:bg-violet-600/35 text-violet-200 text-[11px] font-bold cursor-pointer disabled:opacity-50"
                        >
                          {sc.imageUrl ? "🔄 Regenerar Escena" : "✨ Producir Escena"}
                        </button>
                        <button
                          type="button"
                          onClick={() => {
                            setVisualPrompt(sc.visualPrompt);
                            setSpokenScript(sc.spokenScript);
                            if (sc.imageUrl) {
                              setAvatarUrl(sc.imageUrl);
                              setSceneAlreadyFused(true);
                            }
                            setActiveTab("video");
                            toast.success("Escena enviada al Estudio de Video.");
                          }}
                          className="px-3 py-1.5 rounded-lg bg-emerald-600/20 hover:bg-emerald-600/35 text-emerald-300 text-[11px] font-bold cursor-pointer inline-flex items-center gap-1"
                        >
                          <span>Animar en Video</span>
                          <FiArrowRight size={11} />
                        </button>
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            )}
          </div>
        )}

        {/* ============================================================
            TAB 2: ESTUDIO DE VIDEO (2 Cajas + 5 Motores Replicate + ElevenLabs)
           ============================================================ */}
        {activeTab === "video" && (
          <div className="space-y-6">
            <div>
              <span className="inline-flex items-center gap-1.5 text-[11px] font-extrabold uppercase tracking-widest text-violet-400">
                <FiVideo /> Estudio de Video IA · Motor Creativo UGCore HD
              </span>
              <h2 className="text-2xl sm:text-3xl font-black tracking-tight mt-1">
                Crea videos vívidos, creativos y con voz real
              </h2>
              <p className="text-xs sm:text-sm text-muted mt-1">
                Separa siempre el <strong>Prompt Visual</strong> (lo que se ve) del <strong>Guion Hablado</strong> (lo único que dirá la voz).
              </p>
            </div>

            <div className="grid grid-cols-1 xl:grid-cols-12 gap-6 items-start">
              {/* Left Column: Controls */}
              <div className="xl:col-span-7 space-y-4">
                {/* Model Selector */}
                <div className="rounded-2xl border border-glass-border bg-bg-card/80 p-4 space-y-2.5">
                  <label className="text-xs font-extrabold uppercase tracking-wide text-foreground">
                    1. Elige el Motor de Video
                  </label>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                    {VIDEO_MODELS.map((m) => (
                      <button
                        key={m.id}
                        type="button"
                        onClick={() => setVideoModelId(m.id)}
                        className={`p-3 rounded-xl border text-left transition-all cursor-pointer ${
                          videoModelId === m.id
                            ? "bg-violet-600/15 border-violet-400 shadow-md"
                            : "bg-bg-page/70 border-glass-border hover:border-violet-500/40"
                        }`}
                      >
                        <div className="flex items-center justify-between gap-2">
                          <span className="text-xs font-extrabold text-foreground leading-tight">
                            {m.name}
                          </span>
                          <span className="text-[10px] font-black px-1.5 py-0.5 rounded bg-violet-500/20 text-violet-300 shrink-0">
                            {m.credits} CR
                          </span>
                        </div>
                        <p className="text-[10px] text-muted mt-1 leading-snug">
                          {m.desc}
                        </p>
                      </button>
                    ))}
                  </div>
                </div>

                {/* Separated 2 Boxes: Visual Prompt + Spoken Script */}
                <div className="rounded-2xl border border-glass-border bg-bg-card/80 p-4 space-y-3">
                  <div className="rounded-xl border border-violet-500/35 bg-violet-950/15 p-3 space-y-1.5">
                    <div className="flex items-center justify-between">
                      <span className="text-xs font-extrabold text-violet-300">
                        🎬 Caja 1: Prompt Visual y Escena
                      </span>
                      <span className="text-[9px] font-bold px-2 py-0.5 rounded bg-violet-500/20 text-violet-200">
                        NO se lee en voz alta
                      </span>
                    </div>
                    <textarea
                      value={visualPrompt}
                      onChange={(e) => {
                        setVisualPrompt(e.target.value);
                        if (sceneAlreadyFused) setSceneAlreadyFused(false);
                      }}
                      rows={3}
                      placeholder="Describe TODO lo que quieres que aparezca en el video: lugar, contexto, objetos (ej. cuencos tibetanos, velas, naturaleza), luz cálida, ropa, gestos de manos y movimiento de cámara..."
                      className="w-full bg-transparent text-xs sm:text-sm text-foreground placeholder-muted outline-none resize-none leading-relaxed"
                    />
                  </div>

                  <div className="rounded-xl border border-emerald-500/35 bg-emerald-950/15 p-3 space-y-1.5">
                    <div className="flex items-center justify-between gap-2 flex-wrap">
                      <span className="text-xs font-extrabold text-emerald-300">
                        🎙️ Caja 2: Guion Hablado Exacto
                      </span>
                      <button
                        type="button"
                        onClick={() => handleQuickVoiceTest()}
                        className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-emerald-600/25 hover:bg-emerald-600/40 text-emerald-200 text-[10px] font-bold cursor-pointer"
                      >
                        <FiVolume2 size={12} />
                        <span>Probar Voz HD</span>
                      </button>
                    </div>
                    <textarea
                      value={spokenScript}
                      onChange={(e) => setSpokenScript(e.target.value)}
                      rows={3}
                      placeholder="Escribe ÚNICAMENTE las palabras exactas que dirá la voz (ej: Hola, ¿sientes que el estrés no te deja descansar? Hoy quiero invitarte a vivir una experiencia de calma profunda...)"
                      className="w-full bg-transparent text-xs sm:text-sm text-foreground placeholder-muted outline-none resize-none leading-relaxed"
                    />
                  </div>
                </div>

                {/* Reference Photos + Flux Kontext Realistic Scene Integration + Voice */}
                <div className="rounded-2xl border border-glass-border bg-bg-card/80 p-4 space-y-3">
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                    {/* Avatar / Person Photo */}
                    <div className="p-3 rounded-xl bg-bg-page border border-glass-border space-y-2">
                      <div className="flex items-center justify-between">
                        <span className="text-[11px] font-bold text-foreground">
                          👤 Foto de tu Rostro / Personaje
                        </span>
                        {avatarUrl && (
                          <button
                            type="button"
                            onClick={() => {
                              setAvatarUrl("");
                              setSceneAlreadyFused(false);
                            }}
                            className="text-[10px] text-rose-400 hover:underline cursor-pointer"
                          >
                            Quitar
                          </button>
                        )}
                      </div>
                      <input
                        ref={avatarInputRef}
                        type="file"
                        accept="image/*"
                        className="hidden"
                        onChange={(e) =>
                          handleFileUpload(e.target.files?.[0], (url) => {
                            setAvatarUrl(url);
                            setSceneAlreadyFused(false);
                          })
                        }
                      />
                      {avatarUrl ? (
                        <div className="space-y-1.5">
                          <div className="flex items-center gap-2">
                            { }
                            <img
                              src={avatarUrl}
                              alt="Referencia"
                              className="w-14 h-14 rounded-lg object-cover border border-violet-500/40"
                            />
                            <button
                              type="button"
                              disabled={isIntegratingKontext}
                              onClick={handleIntegrateWithKontext}
                              className="flex-1 px-2.5 py-2 rounded-lg bg-violet-600/20 hover:bg-violet-600/35 border border-violet-500/40 text-[10px] font-bold text-violet-200 cursor-pointer disabled:opacity-50"
                              title="Previsualiza cómo queda tu rostro integrado dentro de la escena de la Caja 1 antes de generar el video"
                            >
                              {isIntegratingKontext
                                ? "⏳ Integrando en escena..."
                                : sceneAlreadyFused
                                ? "✅ Escena Caja 1 lista (Rehacer)"
                                : "✨ Previsualizar rostro en Caja 1"}
                            </button>
                          </div>
                          <p className="text-[10px] text-emerald-300/90 leading-snug">
                            ✨ Automático: al generar video, tu rostro se integra en la escena creativa que describas en la Caja 1.
                          </p>
                        </div>
                      ) : (
                        <button
                          type="button"
                          disabled={isUploadingAsset}
                          onClick={() => avatarInputRef.current?.click()}
                          className="w-full py-2.5 rounded-lg border border-dashed border-glass-border hover:border-violet-400 text-xs font-semibold text-muted hover:text-foreground flex items-center justify-center gap-1.5 cursor-pointer"
                        >
                          <FiUpload size={14} />
                          <span>
                            {isUploadingAsset ? "Optimizando..." : "Subir foto (JPG/PNG)"}
                          </span>
                        </button>
                      )}
                    </div>

                    {/* Optional Background Photo */}
                    <div className="p-3 rounded-xl bg-bg-page border border-glass-border space-y-2">
                      <div className="flex items-center justify-between">
                        <span className="text-[11px] font-bold text-foreground">
                          🌄 Foto de Fondo (Opcional)
                        </span>
                        {backgroundUrl && (
                          <button
                            type="button"
                            onClick={() => setBackgroundUrl("")}
                            className="text-[10px] text-rose-400 hover:underline cursor-pointer"
                          >
                            Quitar
                          </button>
                        )}
                      </div>
                      <input
                        ref={bgInputRef}
                        type="file"
                        accept="image/*"
                        className="hidden"
                        onChange={(e) =>
                          handleFileUpload(e.target.files?.[0], setBackgroundUrl)
                        }
                      />
                      {backgroundUrl ? (
                        <div className="flex items-center gap-2">
                          { }
                          <img
                            src={backgroundUrl}
                            alt="Fondo"
                            className="w-14 h-14 rounded-lg object-cover border border-emerald-500/40"
                          />
                          <span className="text-[11px] text-emerald-300 font-semibold">
                            ✅ Fondo cargado
                          </span>
                        </div>
                      ) : (
                        <button
                          type="button"
                          disabled={isUploadingAsset}
                          onClick={() => bgInputRef.current?.click()}
                          className="w-full py-2.5 rounded-lg border border-dashed border-glass-border hover:border-emerald-400 text-xs font-semibold text-muted hover:text-foreground flex items-center justify-center gap-1.5 cursor-pointer"
                        >
                          <FiUpload size={14} />
                          <span>Subir fondo opcional</span>
                        </button>
                      )}
                    </div>
                  </div>

                  {/* Voice + Speed + Aspect Ratio */}
                  <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5 pt-1">
                    <div>
                      <label className="text-[10px] font-bold uppercase text-muted block mb-1">
                        Voz UGCore HD
                      </label>
                      <select
                        value={selectedVoiceId}
                        onChange={(e) => setSelectedVoiceId(e.target.value)}
                        className="w-full px-2.5 py-2 rounded-xl bg-bg-page border border-emerald-500/40 text-xs font-semibold text-foreground outline-none"
                      >
                        {elVoices.length === 0 ? (
                          <option value="">Voz Español HD</option>
                        ) : (
                          elVoices.map((v) => (
                            <option key={v.voice_id} value={v.voice_id}>
                              {v.category === "cloned" ? "⭐ " : "🎙️ "}
                              {v.name}
                            </option>
                          ))
                        )}
                      </select>
                    </div>

                    <div>
                      <label className="text-[10px] font-bold uppercase text-muted block mb-1">
                        Velocidad de Voz
                      </label>
                      <select
                        value={voiceSpeedId}
                        onChange={(e) => setVoiceSpeedId(e.target.value)}
                        className="w-full px-2.5 py-2 rounded-xl bg-bg-page border border-glass-border text-xs font-semibold text-foreground outline-none"
                      >
                        {VOICE_SPEEDS.map((s) => (
                          <option key={s.id} value={s.id}>
                            {s.label}
                          </option>
                        ))}
                      </select>
                    </div>

                    <div>
                      <label className="text-[10px] font-bold uppercase text-muted block mb-1">
                        Formato
                      </label>
                      <select
                        value={aspectRatio}
                        onChange={(e) => setAspectRatio(e.target.value)}
                        className="w-full px-2.5 py-2 rounded-xl bg-bg-page border border-glass-border text-xs font-semibold text-foreground outline-none"
                      >
                        <option value="9:16">9:16 Vertical (Reels/TikTok)</option>
                        <option value="16:9">16:9 Horizontal (YouTube)</option>
                      </select>
                    </div>
                  </div>

                  <button
                    type="button"
                    disabled={isGeneratingVideo}
                    onClick={handleGenerateVideo}
                    className="w-full py-3.5 rounded-xl bg-gradient-to-r from-violet-600 to-indigo-600 hover:from-violet-500 hover:to-indigo-500 text-white font-extrabold text-sm shadow-lg shadow-violet-600/25 flex items-center justify-center gap-2 cursor-pointer disabled:opacity-50"
                  >
                    {isGeneratingVideo ? (
                      <>
                        <FiLoader className="animate-spin" />
                        <span>Creando escena Caja 1, voz HD y enviando a GPU...</span>
                      </>
                    ) : (
                      <>
                        <FiZap />
                        <span>
                          Generar Video con {selectedVideoModelObj.name.split("(")[0].trim()} (
                          {isAdmin ? "Admin" : `${selectedVideoModelObj.credits} CR`})
                        </span>
                      </>
                    )}
                  </button>
                </div>
              </div>

              {/* Right Column: Live Video Canvas */}
              <div className="xl:col-span-5">
                <div className="rounded-2xl border border-glass-border bg-bg-card/80 p-4 space-y-3 sticky top-6">
                  <div className="flex items-center justify-between">
                    <span className="text-xs font-extrabold uppercase tracking-wider text-muted">
                      Vista Previa del Video
                    </span>
                    {activeVideoGen?.status && (
                      <span
                        className={`text-[10px] font-bold px-2.5 py-0.5 rounded-full ${
                          activeVideoGen.status === "completed"
                            ? "bg-emerald-500/20 text-emerald-300"
                            : activeVideoGen.status === "failed"
                            ? "bg-rose-500/20 text-rose-300"
                            : "bg-amber-500/20 text-amber-300"
                        }`}
                      >
                        {activeVideoGen.status === "completed"
                          ? "✅ Completado"
                          : activeVideoGen.status === "failed"
                          ? "❌ Error"
                          : "⏳ Renderizando en GPU..."}
                      </span>
                    )}
                  </div>

                  <div className="aspect-[9/16] max-h-[560px] mx-auto w-full rounded-2xl overflow-hidden bg-black/80 border border-glass-border flex items-center justify-center">
                    {activeVideoGen?.status === "completed" && activeVideoGen?.url ? (
                      <SeamlessVideoPlayer
                        url={activeVideoGen.url}
                        urls={activeVideoGen.urls}
                        showDownloadButton={true}
                        title={`ugcore-${activeVideoGen.id}`}
                      />
                    ) : activeVideoGen?.status === "failed" ? (
                      <div className="p-6 text-center space-y-2">
                        <p className="text-sm font-bold text-rose-400">
                          No se pudo completar el video
                        </p>
                        <p className="text-xs text-muted">{activeVideoGen.error}</p>
                      </div>
                    ) : activeVideoGen ? (
                      <div className="p-6 text-center space-y-3">
                        <FiLoader className="w-10 h-10 text-violet-400 animate-spin mx-auto" />
                        <p className="text-sm font-bold text-foreground">
                          {activeVideoGen.progressHint || "Generando tu video en GPU NVIDIA..."}
                        </p>
                        <p className="text-xs text-muted">
                          Esto suele tardar entre 45 segundos y 2 minutos mientras nuestro motor de video procesa tu escena y sincroniza el audio.
                        </p>
                      </div>
                    ) : (
                      <div className="p-8 text-center space-y-2 text-muted">
                        <FiVideo className="w-10 h-10 mx-auto opacity-40" />
                        <p className="text-sm font-semibold text-foreground/80">
                          Tu video aparecerá aquí
                        </p>
                        <p className="text-xs">
                          Tip: Si subes tu foto, usa el botón <strong>&ldquo;Integrar foto en Caja 1 con IA&rdquo;</strong> para fusionarte de forma 100% realista dentro del escenario antes de animar.
                        </p>
                      </div>
                    )}
                  </div>
                </div>
              </div>
            </div>
          </div>
        )}

        {/* ============================================================
            TAB 3: ESTUDIO DE IMÁGENES IA (Flux Schnell + Flux Kontext)
           ============================================================ */}
        {activeTab === "image" && (
          <div className="space-y-6">
            <div>
              <span className="inline-flex items-center gap-1.5 text-[11px] font-extrabold uppercase tracking-widest text-violet-400">
                <FiImage /> Estudio de Imágenes IA · UGCore Vision HD & Scene Fusion
              </span>
              <h2 className="text-2xl sm:text-3xl font-black tracking-tight mt-1">
                Crea escenarios fotorrealistas o integra tu foto en cualquier lugar
              </h2>
            </div>

            <div className="rounded-2xl border border-glass-border bg-bg-card/80 p-5 space-y-4">
              <div className="flex flex-wrap gap-2">
                <button
                  type="button"
                  onClick={() => setImgMode("generate")}
                  className={`px-3.5 py-2 rounded-xl text-xs font-bold border cursor-pointer ${
                    imgMode === "generate"
                      ? "bg-violet-600 text-white border-violet-400"
                      : "bg-bg-page text-muted border-glass-border"
                  }`}
                >
                  ✨ Crear desde Texto (Vision HD · 2 CR)
                </button>
                <button
                  type="button"
                  onClick={() => setImgMode("kontext")}
                  className={`px-3.5 py-2 rounded-xl text-xs font-bold border cursor-pointer ${
                    imgMode === "kontext"
                      ? "bg-violet-600 text-white border-violet-400"
                      : "bg-bg-page text-muted border-glass-border"
                  }`}
                >
                  👤 Integrar mi Foto en un Escenario (Scene Fusion · 4 CR)
                </button>
              </div>

              {imgMode === "kontext" && (
                <div className="p-3 rounded-xl bg-bg-page border border-glass-border flex flex-wrap items-center gap-3">
                  <input
                    ref={imgRefInputRef}
                    type="file"
                    accept="image/*"
                    className="hidden"
                    onChange={(e) =>
                      handleFileUpload(e.target.files?.[0], setImgRefUrl)
                    }
                  />
                  {imgRefUrl ? (
                     
                    <img
                      src={imgRefUrl}
                      alt="Referencia"
                      className="w-16 h-16 rounded-xl object-cover border border-violet-400"
                    />
                  ) : null}
                  <button
                    type="button"
                    onClick={() => imgRefInputRef.current?.click()}
                    className="px-4 py-2 rounded-xl bg-violet-600/20 hover:bg-violet-600/35 text-violet-200 text-xs font-bold cursor-pointer inline-flex items-center gap-2"
                  >
                    <FiUpload />
                    <span>{imgRefUrl ? "Cambiar Foto de Referencia" : "Subir Foto de Persona o Producto"}</span>
                  </button>
                </div>
              )}

              <textarea
                value={imgPrompt}
                onChange={(e) => setImgPrompt(e.target.value)}
                rows={3}
                placeholder={
                  imgMode === "kontext"
                    ? "Ej: Coloca a esta misma persona en un santuario luminoso de bienestar rodeada de plantas, cuencos tibetanos sobre madera natural y luz suave de mañana, fotografía 4K realista..."
                    : "Ej: Consultorio holístico luminoso con plantas verdes, cuencos tibetanos dorados, velas suaves y luz natural entrando por cortinas blancas, fotografía editorial 4K..."
                }
                className="w-full rounded-xl bg-bg-page border border-glass-border p-3.5 text-sm text-foreground placeholder-muted outline-none focus:border-violet-500"
              />

              <div className="flex flex-wrap items-center justify-between gap-3">
                <div className="flex items-center gap-2">
                  {["9:16", "16:9", "1:1"].map((ar) => (
                    <button
                      key={ar}
                      type="button"
                      onClick={() => setImgAspect(ar)}
                      className={`px-3 py-1.5 rounded-lg text-xs font-bold border cursor-pointer ${
                        imgAspect === ar
                          ? "bg-violet-600 text-white border-violet-400"
                          : "bg-bg-page text-muted border-glass-border"
                      }`}
                    >
                      {ar}
                    </button>
                  ))}
                </div>

                <button
                  type="button"
                  disabled={isGeneratingImg}
                  onClick={handleGenerateImage}
                  className="px-5 py-2.5 rounded-xl bg-gradient-to-r from-violet-600 to-indigo-600 hover:from-violet-500 hover:to-indigo-500 text-white text-xs sm:text-sm font-extrabold inline-flex items-center gap-2 cursor-pointer disabled:opacity-50"
                >
                  {isGeneratingImg ? (
                    <>
                      <FiLoader className="animate-spin" />
                      <span>Generando imagen HD...</span>
                    </>
                  ) : (
                    <>
                      <FiImage />
                      <span>
                        Generar Imagen (
                        {imgMode === "kontext"
                          ? `${TOOL_CREDIT_COSTS.imageKontext} CR`
                          : `${TOOL_CREDIT_COSTS.image} CR`}
                        )
                      </span>
                    </>
                  )}
                </button>
              </div>
            </div>

            {generatedImages.length > 0 && (
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
                {generatedImages.map((img) => (
                  <div
                    key={img.id}
                    className="rounded-2xl overflow-hidden border border-glass-border bg-bg-card flex flex-col"
                  >
                    { }
                    <img
                      src={img.url}
                      alt={img.prompt}
                      className="w-full h-72 object-cover"
                    />
                    <div className="p-3 space-y-2">
                      <p className="text-[11px] text-muted line-clamp-2">{img.prompt}</p>
                      <div className="flex items-center gap-2">
                        <button
                          type="button"
                          onClick={() => {
                            setAvatarUrl(img.url);
                            setSceneAlreadyFused(true);
                            setVisualPrompt(img.prompt);
                            setActiveTab("video");
                            toast.success("Imagen lista en el Estudio de Video.");
                          }}
                          className="flex-1 py-1.5 px-2.5 rounded-lg bg-violet-600 hover:bg-violet-500 text-white text-[11px] font-bold cursor-pointer"
                        >
                          🎥 Animar en Video →
                        </button>
                        <a
                          href={img.url}
                          target="_blank"
                          rel="noreferrer"
                          download
                          className="p-1.5 rounded-lg bg-bg-page border border-glass-border text-foreground hover:border-violet-400"
                          title="Descargar imagen"
                        >
                          <FiDownload size={14} />
                        </a>
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        )}

        {/* ============================================================
            TAB 4: ESTUDIO DE VOZ (ElevenLabs HD)
           ============================================================ */}
        {activeTab === "voice" && (
          <div className="space-y-6">
            <div>
              <span className="inline-flex items-center gap-1.5 text-[11px] font-extrabold uppercase tracking-widest text-emerald-400">
                <FiMic /> Estudio de Voz HD · UGCore Voice Studio
              </span>
              <h2 className="text-2xl sm:text-3xl font-black tracking-tight mt-1">
                Genera locuciones realistas en español y descarga en MP3
              </h2>
            </div>

            <div className="rounded-2xl border border-glass-border bg-bg-card/80 p-5 space-y-4">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="text-[11px] font-bold uppercase text-muted block mb-1">
                    Catálogo de Voces HD ({elVoices.length} disponibles)
                  </label>
                  <select
                    value={selectedVoiceId}
                    onChange={(e) => setSelectedVoiceId(e.target.value)}
                    className="w-full px-3 py-2 rounded-xl bg-bg-page border border-emerald-500/40 text-xs font-semibold text-foreground outline-none"
                  >
                    {elVoices.map((v) => (
                      <option key={v.voice_id} value={v.voice_id}>
                        {v.category === "cloned" ? "⭐ " : "🎙️ "}
                        {v.name}
                      </option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="text-[11px] font-bold uppercase text-muted block mb-1">
                    Velocidad / Ritmo
                  </label>
                  <select
                    value={voiceSpeedId}
                    onChange={(e) => setVoiceSpeedId(e.target.value)}
                    className="w-full px-3 py-2 rounded-xl bg-bg-page border border-glass-border text-xs font-semibold text-foreground outline-none"
                  >
                    {VOICE_SPEEDS.map((s) => (
                      <option key={s.id} value={s.id}>
                        {s.label}
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              <textarea
                value={voiceStudioText}
                onChange={(e) => setVoiceStudioText(e.target.value)}
                rows={4}
                placeholder="Escribe aquí el texto exacto que quieres convertir en voz profesional..."
                className="w-full rounded-xl bg-bg-page border border-glass-border p-3.5 text-sm text-foreground placeholder-muted outline-none focus:border-emerald-500"
              />

              <div className="flex justify-end">
                <button
                  type="button"
                  disabled={isGeneratingVoice}
                  onClick={handleGenerateVoiceStudio}
                  className="px-5 py-2.5 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white text-xs sm:text-sm font-extrabold inline-flex items-center gap-2 cursor-pointer disabled:opacity-50"
                >
                  {isGeneratingVoice ? (
                    <>
                      <FiLoader className="animate-spin" />
                      <span>Sintetizando voz HD...</span>
                    </>
                  ) : (
                    <>
                      <FiMic />
                      <span>Generar Audio MP3 ({TOOL_CREDIT_COSTS.voice} CR)</span>
                    </>
                  )}
                </button>
              </div>
            </div>

            {generatedVoices.length > 0 && (
              <div className="space-y-3">
                {generatedVoices.map((item) => (
                  <div
                    key={item.id}
                    className="rounded-2xl border border-glass-border bg-bg-card p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3"
                  >
                    <div className="space-y-1 flex-1">
                      <span className="text-xs font-extrabold text-emerald-300">
                        🎙️ {item.voiceName}
                      </span>
                      <p className="text-xs text-muted line-clamp-2">{item.text}</p>
                    </div>
                    <div className="flex items-center gap-2">
                      <audio controls src={item.url} className="h-9" />
                      <a
                        href={item.url}
                        download={`ugcore-voz-${item.id}.mp3`}
                        className="p-2 rounded-xl bg-bg-page border border-glass-border hover:border-emerald-400"
                        title="Descargar MP3"
                      >
                        <FiDownload size={15} />
                      </a>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        )}

        {/* ============================================================
            TAB 5: ESTUDIO DE MÚSICA IA (MusicGen)
           ============================================================ */}
        {activeTab === "music" && (
          <div className="space-y-6">
            <div>
              <span className="inline-flex items-center gap-1.5 text-[11px] font-extrabold uppercase tracking-widest text-violet-400">
                <FiMusic /> Estudio de Música IA · Libre de Derechos
              </span>
              <h2 className="text-2xl sm:text-3xl font-black tracking-tight mt-1">
                Crea fondos musicales y sonidos relajantes o comerciales
              </h2>
            </div>

            <div className="rounded-2xl border border-glass-border bg-bg-card/80 p-5 space-y-4">
              <div className="flex flex-wrap gap-2">
                {MUSIC_PRESETS.map((p) => (
                  <button
                    key={p.label}
                    type="button"
                    onClick={() => setMusicPrompt(p.prompt)}
                    className="px-3 py-1.5 rounded-xl bg-bg-page hover:border-violet-400 border border-glass-border text-xs font-bold text-foreground cursor-pointer"
                  >
                    {p.label}
                  </button>
                ))}
              </div>

              <textarea
                value={musicPrompt}
                onChange={(e) => setMusicPrompt(e.target.value)}
                rows={2}
                placeholder="Describe el estilo de música instrumental o ambiente..."
                className="w-full rounded-xl bg-bg-page border border-glass-border p-3 text-sm text-foreground placeholder-muted outline-none focus:border-violet-500"
              />

              <div className="flex flex-wrap items-center justify-between gap-3">
                <div className="flex items-center gap-2">
                  <span className="text-xs font-bold text-muted">Duración:</span>
                  {[10, 15, 25].map((sec) => (
                    <button
                      key={sec}
                      type="button"
                      onClick={() => setMusicDuration(sec)}
                      className={`px-3 py-1 rounded-lg text-xs font-bold border cursor-pointer ${
                        musicDuration === sec
                          ? "bg-violet-600 text-white border-violet-400"
                          : "bg-bg-page text-muted border-glass-border"
                      }`}
                    >
                      {sec}s
                    </button>
                  ))}
                </div>

                <button
                  type="button"
                  disabled={isGeneratingMusic}
                  onClick={handleGenerateMusic}
                  className="px-5 py-2.5 rounded-xl bg-gradient-to-r from-violet-600 to-indigo-600 hover:from-violet-500 hover:to-indigo-500 text-white text-xs sm:text-sm font-extrabold inline-flex items-center gap-2 cursor-pointer disabled:opacity-50"
                >
                  {isGeneratingMusic ? (
                    <>
                      <FiLoader className="animate-spin" />
                      <span>Componiendo música IA...</span>
                    </>
                  ) : (
                    <>
                      <FiMusic />
                      <span>Generar Pista ({TOOL_CREDIT_COSTS.music} CR)</span>
                    </>
                  )}
                </button>
              </div>
            </div>

            {generatedTracks.length > 0 && (
              <div className="space-y-3">
                {generatedTracks.map((tr) => (
                  <div
                    key={tr.id}
                    className="rounded-2xl border border-glass-border bg-bg-card p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3"
                  >
                    <div className="space-y-1 flex-1">
                      <span className="text-xs font-extrabold text-violet-300">
                        🎵 Pista Instrumental ({tr.duration}s)
                      </span>
                      <p className="text-xs text-muted line-clamp-1">{tr.prompt}</p>
                    </div>
                    <div className="flex flex-wrap items-center gap-2">
                      <audio controls src={tr.url} className="h-9" />
                      <button
                        type="button"
                        onClick={() => {
                          setFullMusicUrl(tr.url);
                          setActiveTab("full-video");
                          toast.success("🎵 Música conectada a tu Full Video Creator.");
                        }}
                        className="px-3 py-1.5 rounded-xl bg-emerald-600/20 hover:bg-emerald-600/35 text-emerald-300 text-[11px] font-bold cursor-pointer"
                      >
                        Usar en Full Video →
                      </button>
                      <a
                        href={tr.url}
                        target="_blank"
                        rel="noreferrer"
                        download
                        className="p-2 rounded-xl bg-bg-page border border-glass-border hover:border-violet-400"
                        title="Descargar música"
                      >
                        <FiDownload size={15} />
                      </a>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        )}
      </main>
    </div>
  );
}
