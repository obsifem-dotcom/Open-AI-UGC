"use client";

import { useSession, signIn } from "next-auth/react";
import toast from "react-hot-toast";
import {
  FiArrowUp,
  FiVideo,
  FiX,
  FiSearch,
  FiChevronDown,
  FiZap,
  FiImage,
  FiPlus,
  FiLoader,
  FiTrash2,
  FiAlertCircle,
  FiFilm,
  FiList,
  FiUserCheck,
  FiShoppingBag,
  FiBriefcase,
  FiPlayCircle,
  FiCheck,
  FiTrendingUp,
  FiLink,
  FiLayers,
  FiCpu,
  FiMic,
  FiVolume2,
  FiSquare,
  FiPlay,
  FiStar,
} from "react-icons/fi";
import { useEffect, useState, useRef } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { motion, AnimatePresence } from "framer-motion";
import { FaCoins } from "react-icons/fa";
import SeamlessVideoPlayer from "@/components/SeamlessVideoPlayer";
import UGCoreStudioWorkspace from "@/components/UGCoreStudioWorkspace";
import { getPackageById } from "@/lib/plans";
import { parseJsonArray, formatCreationResponse } from "@/lib/creations";
import {
  AI_INFLUENCERS,
  INFLUENCER_LANGUAGES,
  INFLUENCER_FACE_PRESETS,
  INFLUENCER_PERSONA_STYLES,
  INFLUENCER_WARDROBE_OPTIONS,
  INFLUENCER_VIRTUAL_ENVIRONMENTS,
  INFLUENCER_COMPOSITING_MODES,
  DIGITAL_TWIN_SPEC,
  PROMO_CATEGORIES,
  buildDigitalTwinProfile,
  buildInfluencerScript,
} from "@/lib/influencers";
import {
  SOCIAL_PLATFORMS,
  EMOTION_PROFILES,
  MICRO_EXPRESSIONS,
  TIMELINE_TRANSITIONS,
  COMMERCIAL_VOICE_PROFILES,
  VOICE_SPEED_OPTIONS,
  YOUTUBE_LONGFORM_CONFIG,
  generatePredictiveHooks,
  buildCharacterConsistencyLock,
  buildYouTubeLongFormBlueprint,
} from "@/lib/ugcore-v3";
import {
  CINEMATIC_THEMES,
  CINEMATIC_CAMERA_EFFECTS,
  CINEMATIC_LIGHTING_STYLES,
  buildCinematicPrompt,
} from "@/lib/cinematic-environments";

const MODELS = [
  {
    id: "wan-s2v",
    name: "⭐ Avatar Creativo HD + Voz ElevenLabs (Wan 2.2)",
    type: "CREATIVO + VOZ HD",
    badge: "Recomendado • ~$0.02/seg",
    icon: FiZap,
    description: "Obedece tu Prompt Visual (Caja 1) con movimiento natural de cuerpo, manos, cámara y contexto vivo + tu voz real de ElevenLabs (Caja 2).",
    supportsTextToVideo: true,
    isOpenSource: false,
    maxClipDuration: 15,
    minClipDuration: 3,
    defaultDuration: 8,
    params: {
      aspect_ratio: { options: ["9:16", "16:9", "1:1"], default: "9:16" },
      duration: { min: 3, max: 15, default: 8 },
    },
  },
  {
    id: "veo-3-fast",
    name: "🎬 Cine Realista con Contexto y Audio (Google Veo 3 Fast)",
    type: "CINE + CONTEXTO VIVO",
    badge: "Hiperrealista • ~$0.15/seg",
    icon: FiFilm,
    description: "Crea videos vívidos, hiperrealistas y cinematográficos con entornos, objetos y luz real según tu Prompt Visual (Caja 1) + diálogo hablado (Caja 2) con audio nativo.",
    supportsTextToVideo: true,
    isOpenSource: false,
    maxClipDuration: 8,
    minClipDuration: 4,
    defaultDuration: 8,
    fixedClipDuration: 8,
    params: {
      aspect_ratio: { options: ["9:16", "16:9"], default: "9:16" },
      duration: { min: 4, max: 8, default: 8 },
    },
  },
  {
    id: "omni-human",
    name: "💎 Actuación Humana Ultra-Realista + ElevenLabs (Omni-Human)",
    type: "ACTUACIÓN HUMANA HD",
    badge: "Ultra-Realista • ~$0.14/seg",
    icon: FiStar,
    description: "Actuación corporal y gestos de altísimo realismo a partir de tu foto y tu voz real de ElevenLabs (Caja 2).",
    supportsTextToVideo: true,
    isOpenSource: false,
    maxClipDuration: 15,
    minClipDuration: 3,
    defaultDuration: 8,
    params: {
      aspect_ratio: { options: ["9:16", "16:9", "1:1"], default: "9:16" },
      duration: { min: 3, max: 15, default: 8 },
    },
  },
  {
    id: "sync-lipsync",
    name: "⚡ Avatar Básico Económico (SadTalker)",
    type: "PRUEBA ECONÓMICA",
    badge: "Solo rostro • ~$0.02",
    icon: FiMic,
    description: "Opción económica para pruebas rápidas: anima el rostro y los labios sobre tu foto fija + fondo con tu voz de ElevenLabs.",
    supportsTextToVideo: true,
    isOpenSource: false,
    maxClipDuration: 15,
    minClipDuration: 3,
    defaultDuration: 5,
    params: {
      aspect_ratio: { options: ["9:16", "16:9", "1:1"], default: "9:16" },
      duration: { min: 3, max: 15, default: 5 },
    },
  },
  {
    id: "ltx-video",
    name: "🎥 B-Roll de Producto / Cinemático sin Voz (LTX-Video)",
    type: "B-ROLL / SOLO VISUAL",
    badge: "Sin voz • ~$0.02",
    icon: FiVideo,
    description: "Genera tomas de producto en movimiento, B-Roll y escenas cinemáticas sin voz hablada usando tu Prompt Visual (Caja 1).",
    supportsTextToVideo: true,
    isOpenSource: true,
    maxClipDuration: 15,
    minClipDuration: 4,
    defaultDuration: 5,
    params: {
      aspect_ratio: { options: ["9:16", "16:9", "1:1"], default: "9:16" },
      duration: { min: 4, max: 15, default: 5 },
    },
  },
];

const LONG_VIDEO_PRESETS = [30, 45, 60, 90, 120, 180];

const getModelDefaults = (model) =>
  Object.fromEntries(
    Object.entries(model.params || {}).map(([key, parameter]) => [
      key,
      parameter.default,
    ])
  );

function CustomDropdown({ label, value, options, onChange, unit = "" }) {
  const [isOpen, setIsOpen] = useState(false);
  const containerRef = useRef(null);

  return (
    <div
      ref={containerRef}
      className="relative"
      onBlur={(e) => {
        if (!containerRef.current.contains(e.relatedTarget)) {
          setIsOpen(false);
        }
      }}
    >
      <button
        onClick={() => setIsOpen(!isOpen)}
        className={`flex items-center gap-1.5 px-3 py-1 rounded transition-all hover:bg-slate-100 ${isOpen ? "bg-slate-100" : ""}`}
      >
        <span className="text-xs font-medium text-slate-600 capitalize">
          {label}
        </span>
        <span className="text-xs font-medium text-slate-900">
          {value}
          {unit}
        </span>
        <FiChevronDown
          className={`text-xs text-slate-600 transition-transform ${isOpen ? "rotate-180" : ""}`}
        />
      </button>

      {isOpen && (
        <div className="absolute bottom-full left-0 mb-2 bg-white border border-slate-300 rounded shadow-[0_20px_50px_rgba(0,0,0,0.3)] z-[10000]">
          {options.map((opt) => (
            <button
              key={opt}
              onClick={() => {
                onChange(opt);
                setIsOpen(false);
              }}
              className={`w-full text-left px-4 py-2 text-xs font-bold hover:bg-slate-100 transition-colors ${opt === value ? "text-slate-900 bg-slate-50" : "text-slate-500"}`}
            >
              {opt}
              {unit}
            </button>
          ))}
        </div>
      )}
    </div>
  );
}

function RangeParameter({
  label,
  value,
  min,
  max,
  step = 1,
  presets = [],
  unit = "",
  helperText = "",
  onChange,
}) {
  const [isOpen, setIsOpen] = useState(false);
  const containerRef = useRef(null);

  return (
    <div
      ref={containerRef}
      className="relative"
      onBlur={(e) => {
        if (!containerRef.current.contains(e.relatedTarget)) {
          setIsOpen(false);
        }
      }}
    >
      <button
        onClick={() => setIsOpen(!isOpen)}
        className={`flex items-center gap-1.5 px-3 py-1 rounded transition-all hover:bg-slate-100 ${isOpen ? "bg-slate-100" : ""}`}
      >
        <span className="text-xs font-medium text-slate-600">{label}</span>
        <span className="text-xs font-medium text-slate-900">
          {value}
          {unit}
        </span>
        <FiChevronDown
          className={`text-xs text-slate-600 transition-transform ${isOpen ? "rotate-180" : ""}`}
        />
      </button>

      {isOpen && (
        <div className="absolute bottom-full right-0 mb-2 w-64 bg-white border border-slate-300 rounded shadow-[0_20px_50px_rgba(0,0,0,0.3)] p-5 z-[10000]">
          <div className="flex items-center justify-between mb-3">
            <span className="text-xs font-medium text-slate-400">{label}</span>
            <span className="text-xs font-bold text-slate-900">
              {value}
              {unit}
            </span>
          </div>
          <input
            type="range"
            min={min}
            max={max}
            step={step}
            value={value}
            onChange={(e) => onChange(parseInt(e.target.value, 10))}
            className="w-full h-1.5 bg-slate-200 rounded-full appearance-none cursor-pointer accent-slate-900"
          />
          {presets.length > 0 && (
            <div className="flex flex-wrap gap-1.5 mt-3 pt-3 border-t border-slate-100">
              {presets.map((preset) => (
                <button
                  key={preset}
                  type="button"
                  onClick={() => onChange(preset)}
                  className={`px-2 py-1 rounded text-[10px] font-bold border transition-all ${
                    value === preset
                      ? "bg-slate-900 text-white border-slate-900"
                      : "bg-slate-50 text-slate-600 border-slate-200 hover:bg-slate-100"
                  }`}
                >
                  {preset}
                  {unit}
                </button>
              ))}
            </div>
          )}
          {helperText && (
            <p className="mt-2.5 text-[10px] font-semibold text-indigo-600 leading-snug">
              {helperText}
            </p>
          )}
        </div>
      )}
    </div>
  );
}

export default function Home() {
  const { data: session, status, update: updateSession } = useSession();
  const router = useRouter();
  const [isModelsModalOpen, setIsModelsModalOpen] = useState(false);
  const [modelSearch, setModelSearch] = useState("");

  const isAdminUser = Boolean(
    status === "authenticated" &&
    (session?.user?.isAdmin ||
      session?.user?.role === "admin" ||
      (session?.user?.email &&
        (session.user.email.includes("obsifem") ||
          session.user.email.includes("admin") ||
          session.user.email.includes("mari") ||
          session.user.email.includes("bizbox"))))
  );
  const availableCredits = isAdminUser
    ? 999999
    : typeof session?.user?.credits === "number"
    ? session.user.credits
    : 300;
  const assignedCredits =
    typeof session?.user?.assignedCredits === "number"
      ? session.user.assignedCredits
      : availableCredits;

  const activeBuyerPackage = getPackageById(
    session?.user?.planId ||
      (assignedCredits >= 60000
        ? "business"
        : assignedCredits >= 20000
        ? "professional"
        : assignedCredits >= 6000
        ? "standard"
        : assignedCredits >= 2000
        ? "basic"
        : "demo")
  );
  const [showEntitlementsBanner, setShowEntitlementsBanner] = useState(false);

  const [selectedModel, setSelectedModel] = useState(MODELS[0]);
  const [modelSettings, setModelSettings] = useState(() =>
    getModelDefaults(MODELS[0])
  );

  // Video length mode: "short" vs "long"
  const [videoMode, setVideoMode] = useState("short");
  // Inside "long" mode: "auto" vs "scenes"
  const [longSubMode, setLongSubMode] = useState("auto");
  const [longTotalDuration, setLongTotalDuration] = useState(60);
  const [scenes, setScenes] = useState([
    { id: "s1", label: "Escena 1 (Hook)", prompt: "", duration: 15, transition: "zoom-in" },
    { id: "s2", label: "Escena 2 (Producto / Demo)", prompt: "", duration: 15, transition: "cut" },
    { id: "s3", label: "Escena 3 (Beneficios y CTA)", prompt: "", duration: 15, transition: "cut" },
  ]);

  // AI Influencer & Promotion Studio state (15 Influencers with Minimal Config presets)
  const [isInfluencerMode, setIsInfluencerMode] = useState(true);
  const [creationStyleMode, setCreationStyleMode] = useState("avatar"); // "avatar" | "cinematic"
  const [selectedCinematicThemeId, setSelectedCinematicThemeId] = useState(
    CINEMATIC_THEMES[0]?.id || "luxury-wellness-violet"
  );
  const [selectedCinematicCameraId, setSelectedCinematicCameraId] = useState(
    CINEMATIC_CAMERA_EFFECTS[0]?.id || "dolly-in"
  );
  const [selectedCinematicLightingId, setSelectedCinematicLightingId] = useState(
    CINEMATIC_LIGHTING_STYLES[0]?.id || "golden-hour"
  );
  const [cinematicUserIdea, setCinematicUserIdea] = useState("");
  const [isMinimalInfluencerConfig, setIsMinimalInfluencerConfig] =
    useState(true);
  const [selectedInfluencer, setSelectedInfluencer] = useState(
    AI_INFLUENCERS[0]
  );
  const [useInfluencerReferenceImage, setUseInfluencerReferenceImage] =
    useState(true);
  const [promoType, setPromoType] = useState(
    AI_INFLUENCERS[0]?.defaultPromoType || "product"
  ); // "product" | "service" | "video"
  const [promoName, setPromoName] = useState("");
  const [promoBenefit, setPromoBenefit] = useState("");
  const [promoCta, setPromoCta] = useState("");
  const [promoStyle, setPromoStyle] = useState(
    AI_INFLUENCERS[0]?.defaultStyle || "showcase"
  );
  const [influencerLanguage, setInfluencerLanguage] = useState("es-latam");
  const [influencerFacePresetId, setInfluencerFacePresetId] =
    useState("preset");
  const [customFaceUrl, setCustomFaceUrl] = useState("");
  const [isUploadingCustomFace, setIsUploadingCustomFace] = useState(false);
  const [customFaceTrait, setCustomFaceTrait] = useState("");
  const [influencerPersonaStyleId, setInfluencerPersonaStyleId] =
    useState("preset");
  const [influencerWardrobeId, setInfluencerWardrobeId] = useState("preset");
  const [customWardrobeText, setCustomWardrobeText] = useState("");
  const faceInputRef = useRef(null);

  // HeyGen-Style Virtual Environments & Chroma / Realistic Compositing state
  const [influencerVirtualEnvId, setInfluencerVirtualEnvId] = useState(
    "wellness-violet-white"
  );
  const [influencerCompositingModeId, setInfluencerCompositingModeId] =
    useState("realistic-relight");
  const [customEnvText, setCustomEnvText] = useState("");
  const [customEnvImageUrl, setCustomEnvImageUrl] = useState("");
  const [isUploadingCustomEnv, setIsUploadingCustomEnv] = useState(false);
  const [useVirtualEnvImageRef, setUseVirtualEnvImageRef] = useState(true);
  const envInputRef = useRef(null);

  // Dual Avatar Selector: (1) Stock / Studio Avatars vs (2) Digital Twin / Custom Avatar (2-5m + Consent • #8B5CF6)
  const [avatarSourceType, setAvatarSourceType] = useState("stock"); // "stock" | "digital-twin"
  const [customDigitalTwins, setCustomDigitalTwins] = useState([]);
  const [twinName, setTwinName] = useState("Mi Gemelo Digital IA");
  const [twinUcid, setTwinUcid] = useState("UCID-TWIN-01");
  const [twinVideoFileName, setTwinVideoFileName] = useState("");
  const [twinVideoDurationMinutes, setTwinVideoDurationMinutes] = useState(3.0);
  const [twinVideoPreviewUrl, setTwinVideoPreviewUrl] = useState("");
  const [twinFaceImageUrl, setTwinFaceImageUrl] = useState("");
  const [isUploadingTwinMedia, setIsUploadingTwinMedia] = useState(false);
  const [twinVoiceLanguageId, setTwinVoiceLanguageId] = useState("es-latam");
  const [twinConsentAccepted, setTwinConsentAccepted] = useState(false);
  const [twinConsentSignerName, setTwinConsentSignerName] = useState("");
  const [isProcessingTwin, setIsProcessingTwin] = useState(false);
  const twinVideoInputRef = useRef(null);
  const twinFaceInputRef = useRef(null);

  // UGCore Studio v3.0 — Active Architectural Module Tab
  // null | "intelligence" | "ecommerce" | "timeline" | "consistency"
  const [activeV3Module, setActiveV3Module] = useState(null);

  // Module 1: Pre-Production Intelligence Engine state
  const [targetPlatform, setTargetPlatform] = useState("tiktok");
  const [predictiveHooks, setPredictiveHooks] = useState(() =>
    generatePredictiveHooks({ platform: "tiktok" })
  );
  const [isLoadingHooks, setIsLoadingHooks] = useState(false);

  // Module 2: Instant E-Commerce URL-to-Video state
  const [ecommerceUrl, setEcommerceUrl] = useState("");
  const [isExtractingUrl, setIsExtractingUrl] = useState(false);
  const [extractedProduct, setExtractedProduct] = useState(null);

  // Module 3: Text-Based Hybrid Timeline & Multilayer Overlays state
  const [overlaySubtitle, setOverlaySubtitle] = useState("");
  const [overlayLowerThird, setOverlayLowerThird] = useState("");
  const [overlayCtaBadge, setOverlayCtaBadge] = useState("");

  // Module 4: Advanced Character Consistency (UCID) & Micro-Expression Engine state
  const [ucidLockEnabled, setUcidLockEnabled] = useState(true);
  const [ucidCode, setUcidCode] = useState("UCID-SOFIA-01");
  const [wardrobeLock, setWardrobeLock] = useState(true);
  const [lightingLock, setLightingLock] = useState(true);
  const [emotionId, setEmotionId] = useState("euphoric-viral");
  const [voiceProfileId, setVoiceProfileId] = useState("es-latam-commercial");
  const [voiceSpeedId, setVoiceSpeedId] = useState("relaxed");
  const [customVoiceAudioUrl, setCustomVoiceAudioUrl] = useState("");
  const [customVoiceFileName, setCustomVoiceFileName] = useState("");
  const [isUploadingCustomVoice, setIsUploadingCustomVoice] = useState(false);
  const [isPlayingVoiceSample, setIsPlayingVoiceSample] = useState(false);
  const [samplePhraseType, setSamplePhraseType] = useState("preview"); // "preview" | "commercial"
  const [isSandboxMode, setIsSandboxMode] = useState(false); // Modo Real activado por defecto
  const voiceAudioInputRef = useRef(null);
  const previewAudioRef = useRef(null);
  const [voiceEngine, setVoiceEngine] = useState("auto"); // "auto" | "elevenlabs" | "kokoro"
  const [elevenLabsVoices, setElevenLabsVoices] = useState([]);
  const [elevenLabsConfigured, setElevenLabsConfigured] = useState(false);
  const [elevenLabsSubscription, setElevenLabsSubscription] = useState(null);
  const [selectedElevenLabsVoiceId, setSelectedElevenLabsVoiceId] = useState("");
  const [userElevenLabsKey, setUserElevenLabsKey] = useState("");
  const [showElevenLabsConfig, setShowElevenLabsConfig] = useState(false);
  const [isLoadingElevenLabs, setIsLoadingElevenLabs] = useState(false);
  const [elevenLabsError, setElevenLabsError] = useState("");
  const [microExpressionIds, setMicroExpressionIds] = useState([
    "eye-contact-lock",
    "natural-breathing",
    "hand-gestures",
  ]);

  // Module 5: Universal YouTube Long-Form Pipeline (4 Chapters × 5 Min • B-Roll every 25s • #8B5CF6 & #FFFFFF)
  const [ytTopic, setYtTopic] = useState(
    "Estrategias de Automatización e Inteligencia Artificial para Escalar Negocios Digitales"
  );
  const [ytBlueprint, setYtBlueprint] = useState(() =>
    buildYouTubeLongFormBlueprint({
      topic:
        "Estrategias de Automatización e Inteligencia Artificial para Escalar Negocios Digitales",
      influencerName: AI_INFLUENCERS[0]?.name || "Presentador IA",
      bRollIntervalSeconds: 25,
      primaryHex: "#8B5CF6",
      secondaryHex: "#FFFFFF",
    })
  );
  const [selectedYtChapter, setSelectedYtChapter] = useState(1);
  const [copiedYtMeta, setCopiedYtMeta] = useState(false);

  const [useClassicStudio, setUseClassicStudio] = useState(false);
  const [isGenerating, setIsGenerating] = useState(false);
  const [uploadedImages, setUploadedImages] = useState([]);
  const [visualPrompt, setVisualPrompt] = useState("");
  const [prompt, setPrompt] = useState("");
  const [lastGeneration, setLastGeneration] = useState(null);
  const fileInputRef = useRef(null);

  const currentPromoCategory =
    PROMO_CATEGORIES.find((c) => c.id === promoType) || PROMO_CATEGORIES[0];

  const syncCreationToLocalArchive = (creationObj) => {
    if (!creationObj || !creationObj.id || typeof window === "undefined") return;
    try {
      const userEmail = session?.user?.email || null;
      const cleanEmail = userEmail
        ? userEmail.toLowerCase().trim().replace(/[^a-z0-9]/g, "_")
        : "guest";
      const key = `ugcore_creations_${cleanEmail}_v1`;
      const enrichedObj = {
        userId: session?.user?.id || null,
        userEmail: session?.user?.email || null,
        ...creationObj,
      };

      const raw = window.localStorage.getItem(key);
      const list = raw ? JSON.parse(raw) : [];
      const arr = Array.isArray(list) ? list : [];
      const existingIdx = arr.findIndex((c) => c.id === creationObj.id);
      const mergedItem =
        existingIdx >= 0
          ? { ...arr[existingIdx], ...enrichedObj }
          : {
              createdAt: new Date().toISOString(),
              ...enrichedObj,
            };
      const nextList =
        existingIdx >= 0
          ? arr.map((c, idx) => (idx === existingIdx ? mergedItem : c))
          : [mergedItem, ...arr].slice(0, 60);
      window.localStorage.setItem(key, JSON.stringify(nextList));
    } catch {
      // ignore storage errors
    }
  };

  // Load reused prompt from Gallery if present
  useEffect(() => {
    if (typeof window === "undefined") return;
    const savedPrompt = window.sessionStorage.getItem("ugcore_reuse_prompt");
    if (savedPrompt) {
      window.sessionStorage.removeItem("ugcore_reuse_prompt");
      setTimeout(() => setPrompt(savedPrompt), 0);
    }
  }, []);

  // Polling for last generation status
  useEffect(() => {
    let interval;
    const activeStatuses = ["processing", "pending", "starting", "queued"];
    if (lastGeneration && activeStatuses.includes(lastGeneration.status)) {
      interval = setInterval(async () => {
        try {
          const res = await fetch(`/api/creations/${encodeURIComponent(lastGeneration.id)}`);
          if (res.ok) {
            const data = await res.json();
            setLastGeneration(data);
            syncCreationToLocalArchive(data);
            if (!activeStatuses.includes(data.status)) {
              clearInterval(interval);
            }
          } else if (res.status === 401 || res.status === 403 || res.status === 404) {
            const errData = await res.json().catch(() => ({}));
            setLastGeneration((prev) =>
              prev
                ? {
                    ...prev,
                    status: "failed",
                    error:
                      errData.error ||
                      `No se pudo consultar el estado del video (HTTP ${res.status}). Revisa tu panel en replicate.com/predictions.`,
                  }
                : prev
            );
            clearInterval(interval);
          }
        } catch (error) {
          console.error("Polling error:", error);
        }
      }, 3000);
    }
    return () => clearInterval(interval);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [lastGeneration]);

  const toggleV3Module = (modName) => {
    setActiveV3Module((prev) => (prev === modName ? null : modName));
  };

  // Module 5 handler: Universal YouTube Long-Form Blueprint (4 Chapters × 5 Min • B-Roll every 25s • #8B5CF6 & #FFFFFF)
  const handleGenerateYouTubeBlueprint = (customTopic = ytTopic) => {
    const bp = buildYouTubeLongFormBlueprint({
      topic: customTopic,
      influencerName: selectedInfluencer?.name || "Presentador IA",
      bRollIntervalSeconds: 25,
      primaryHex: "#8B5CF6",
      secondaryHex: "#FFFFFF",
    });
    setYtBlueprint(bp);
    return bp;
  };

  const handleApplyYouTubeToTimeline = () => {
    const bp = handleGenerateYouTubeBlueprint(ytTopic);
    setVideoMode("long");
    setLongSubMode("scenes");
    if (selectedModel?.params?.aspect_ratio?.options?.includes("16:9")) {
      setModelSettings((prev) => ({ ...prev, aspect_ratio: "16:9" }));
    }
    const defaultDur =
      selectedModel.fixedClipDuration ||
      Math.min(30, selectedModel.maxClipDuration || 15);
    setScenes(
      bp.chapters.map((ch, idx) => ({
        id: `yt-ch-${ch.chapterNumber}`,
        label: `Cap. ${ch.chapterNumber} (${ch.startTimestamp}-${ch.endTimestamp} • 5m • ${ch.bRollCount} B-Rolls)`,
        prompt: ch.scenePrompt,
        duration: defaultDur,
        transition: idx === 0 ? "zoom-in" : "whip-pan",
      }))
    );
    setOverlayCtaBadge("IDENTIDAD #8B5CF6 & #FFFFFF • B-ROLL 25S");
    setOverlayLowerThird(bp.seoMetadata.title.slice(0, 68));
    setOverlaySubtitle(`00:00 Cap.1 | 05:00 Cap.2 | 10:00 Cap.3 | 15:00 Cap.4`);
  };

  const handleCopyYouTubeMetadata = async () => {
    const bp = ytBlueprint || handleGenerateYouTubeBlueprint(ytTopic);
    const exportPayload = [
      `=== METADATOS YOUTUBE FORMATO LARGO (UGCORE STUDIO) ===`,
      `TÍTULO SEO: ${bp.seoMetadata.title}`,
      `IDENTIDAD VISUAL: #8B5CF6 (Violeta) & #FFFFFF (Blanco) | B-Roll cada 25s (48 inserciones)`,
      ``,
      `DESCRIPCIÓN + MARCAS DE TIEMPO AUTOMÁTICAS:`,
      bp.seoMetadata.description,
      ``,
      `TAGS: ${bp.seoMetadata.tags.join(", ")}`,
      `PROMPT MINIATURA (16:9): ${bp.seoMetadata.thumbnailPrompt}`,
      ``,
      `=== MATRIZ DE INSERCIÓN DE B-ROLL (CADA 25 SEGUNDOS) ===`,
      bp.seoMetadata.bRollScheduleText,
    ].join("\n");

    try {
      await navigator.clipboard.writeText(exportPayload);
      setCopiedYtMeta(true);
      setTimeout(() => setCopiedYtMeta(false), 2500);
    } catch (e) {
      console.error("Clipboard error:", e);
    }
  };

  const handleDownloadYouTubeMetadata = () => {
    const bp = ytBlueprint || handleGenerateYouTubeBlueprint(ytTopic);
    const jsonString = JSON.stringify(bp, null, 2);
    const blob = new Blob([jsonString], { type: "application/json" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `ugcore-youtube-longform-${Date.now()}.json`;
    a.click();
    URL.revokeObjectURL(url);
  };

  // Module 1 handler: analyze trends & predictive hooks
  const handleAnalyzeHooks = async (plat = targetPlatform) => {
    setTargetPlatform(plat);
    setIsLoadingHooks(true);
    try {
      const res = await fetch("/api/intelligence/hooks", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          topic: promoName || prompt.slice(0, 60),
          benefit: promoBenefit,
          platform: plat,
          promoType,
        }),
      });
      const data = await res.json();
      if (data.hooks) {
        setPredictiveHooks(data.hooks);
      }
    } catch (err) {
      console.error("Failed to fetch predictive hooks:", err);
    } finally {
      setIsLoadingHooks(false);
    }
  };

  const applyViralHook = (hookItem, asMultiScene = false) => {
    if (asMultiScene && Array.isArray(hookItem.scenes)) {
      setVideoMode("long");
      setLongSubMode("scenes");
      const defaultDur =
        selectedModel.fixedClipDuration ||
        Math.min(15, selectedModel.maxClipDuration || 15);
      setScenes(
        hookItem.scenes.map((sc, idx) => ({
          id: `viral-sc-${idx + 1}`,
          label: sc.label || `Escena ${idx + 1}`,
          prompt: sc.prompt,
          duration: defaultDur,
          transition: sc.transition || "cut",
        }))
      );
    } else {
      setPrompt(hookItem.hookText);
    }
    setOverlaySubtitle(hookItem.hookText.slice(0, 50));
  };

  // Module 2 handler: Instant E-Commerce URL-to-Video extraction
  const handleExtractEcommerceUrl = async (e) => {
    if (e) e.preventDefault();
    if (!ecommerceUrl.trim()) return;
    setIsExtractingUrl(true);
    try {
      const res = await fetch("/api/ecommerce/extract", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ url: ecommerceUrl.trim() }),
      });
      const data = await res.json();
      if (data.error) throw new Error(data.error);

      const prod = data.product;
      setExtractedProduct(prod);
      setIsInfluencerMode(true);
      setPromoType("product");
      setPromoName(prod.title || "");
      setPromoBenefit(prod.benefit || "");
      setPromoCta(prod.cta || "");

      if (prod.price) {
        setOverlayCtaBadge(`OFERTA ${prod.price}`);
      } else {
        setOverlayCtaBadge("ENVÍO HOY • LINK EN BIO");
      }
      setOverlayLowerThird(prod.title || "");

      // Import extracted product images into uploadedImages
      if (Array.isArray(prod.images) && prod.images.length > 0) {
        const importedImgs = prod.images.map((imgUrl, idx) => ({
          id: `ecom-${Date.now()}-${idx}`,
          preview: imgUrl,
          url: imgUrl,
          status: "ready",
        }));
        setUploadedImages((prev) => [...prev, ...importedImgs].slice(0, 7));
      }

      if (data.hooks && data.hooks.length > 0) {
        setPredictiveHooks(data.hooks);
      }

      const activeVoiceObj =
        COMMERCIAL_VOICE_PROFILES.find((v) => v.id === voiceProfileId) ||
        COMMERCIAL_VOICE_PROFILES[0];

      // Build complete script automatically
      const { singleScript, multiScenes } = buildInfluencerScript({
        influencer: selectedInfluencer,
        promoType: "product",
        name: prod.title,
        benefit: prod.benefit,
        cta: prod.cta,
        style: "showcase",
        language: influencerLanguage,
        facePresetId: influencerFacePresetId,
        customFaceTrait,
        personaStyleId: influencerPersonaStyleId,
        wardrobeId: influencerWardrobeId,
        customWardrobeText,
        voiceDirective: activeVoiceObj.directive,
        useInfluencerAvatar:
          useInfluencerReferenceImage &&
          Boolean(getEffectiveInfluencerAvatar()),
        hasUploadedAsset: (prod.images?.length || 0) > 0,
      });

      if (videoMode === "long" && longSubMode === "scenes") {
        const defaultDur =
          selectedModel.fixedClipDuration ||
          Math.min(15, selectedModel.maxClipDuration || 15);
        setScenes(
          multiScenes.map((ms, idx) => ({
            id: `ecom-sc-${idx + 1}`,
            label: ms.label,
            prompt: ms.prompt,
            duration: defaultDur,
            transition: idx === 0 ? "zoom-in" : "cut",
          }))
        );
      } else {
        setPrompt(singleScript);
      }
    } catch (err) {
      alert(err.message || "No se pudo extraer la URL");
    } finally {
      setIsExtractingUrl(false);
    }
  };

  // Module 4 helper: toggle micro-expression
  const toggleMicroExpression = (id) => {
    setMicroExpressionIds((prev) =>
      prev.includes(id) ? prev.filter((item) => item !== id) : [...prev, id]
    );
  };

  const getEffectiveInfluencerAvatar = (inf = selectedInfluencer) => {
    if (influencerFacePresetId === "custom-upload" && customFaceUrl) {
      return customFaceUrl;
    }
    const facePreset = INFLUENCER_FACE_PRESETS.find(
      (f) => f.id === influencerFacePresetId
    );
    if (facePreset?.avatar) {
      return facePreset.avatar;
    }
    return inf?.avatar || null;
  };

  const getEffectiveVirtualEnvUrl = () => {
    if (influencerCompositingModeId === "pure-chroma-green") return null;
    if (
      influencerVirtualEnvId === "custom-environment" &&
      customEnvImageUrl
    ) {
      return customEnvImageUrl;
    }
    const envObj = INFLUENCER_VIRTUAL_ENVIRONMENTS.find(
      (env) => env.id === influencerVirtualEnvId
    );
    return envObj?.previewUrl || null;
  };

  // Comprime imágenes pesadas en el navegador (<300KB, max 1280px) para evitar el límite 4.5MB de Vercel (413 Request Entity Too Large)
  const optimizeImageFileForUpload = async (file, maxDim = 1280, quality = 0.84) => {
    if (!file || !file.type?.startsWith("image/")) {
      return { file, dataUrl: null };
    }
    try {
      const bitmapUrl = URL.createObjectURL(file);
      const imgEl = await new Promise((resolve, reject) => {
        const image = new Image();
        image.onload = () => resolve(image);
        image.onerror = reject;
        image.src = bitmapUrl;
      });
      URL.revokeObjectURL(bitmapUrl);

      let { width, height } = imgEl;
      if (width > maxDim || height > maxDim) {
        const scale = Math.min(maxDim / width, maxDim / height);
        width = Math.max(1, Math.round(width * scale));
        height = Math.max(1, Math.round(height * scale));
      }

      const canvas = document.createElement("canvas");
      canvas.width = width;
      canvas.height = height;
      const ctx = canvas.getContext("2d");
      ctx.drawImage(imgEl, 0, 0, width, height);

      const isPng = file.type === "image/png";
      const outMime = isPng && file.size < 450000 ? "image/png" : "image/jpeg";
      const blob = await new Promise((resolve) =>
        canvas.toBlob(resolve, outMime, outMime === "image/jpeg" ? quality : undefined)
      );
      if (!blob) return { file, dataUrl: null };

      const ext = outMime === "image/png" ? "png" : "jpg";
      const baseName = (file.name || "image").replace(/\.[^.]+$/, "");
      const optimizedFile = new File([blob], `${baseName}.${ext}`, { type: outMime });
      const dataUrl = canvas.toDataURL(outMime, outMime === "image/jpeg" ? quality : undefined);
      return { file: optimizedFile, dataUrl };
    } catch {
      return { file, dataUrl: null };
    }
  };

  const handleCustomEnvUpload = async (e) => {
    const rawFile = e.target.files?.[0];
    if (!rawFile) return;
    setIsUploadingCustomEnv(true);
    try {
      const { file, dataUrl } = await optimizeImageFileForUpload(rawFile, 1080, 0.8);
      if (file.size > 4_000_000) {
        toast.error("La imagen supera 4 MB o está en formato no compatible (ej. HEIC). Conviértela a JPG/PNG e intenta de nuevo.");
        return;
      }
      const formData = new FormData();
      formData.append("file", file);
      const response = await fetch("/api/upload", {
        method: "POST",
        body: formData,
      });
      let finalUrl = dataUrl;
      if (response.ok) {
        const text = await response.text();
        try {
          const data = JSON.parse(text);
          finalUrl = data.url || dataUrl;
        } catch {}
      }
      if (!finalUrl) throw new Error("No se pudo procesar el fondo virtual");
      setCustomEnvImageUrl(finalUrl);
      setInfluencerVirtualEnvId("custom-environment");
      setUseVirtualEnvImageRef(true);
      toast.success("Foto de fondo cargada y optimizada.");
    } catch (error) {
      console.error("Custom environment upload error:", error);
      toast.error("Error al subir la imagen de fondo.");
    } finally {
      setIsUploadingCustomEnv(false);
      if (envInputRef.current) envInputRef.current.value = "";
    }
  };

  const handleCustomFaceUpload = async (e) => {
    const rawFile = e.target.files?.[0];
    if (!rawFile) return;
    setIsUploadingCustomFace(true);
    try {
      const { file, dataUrl } = await optimizeImageFileForUpload(rawFile, 1080, 0.8);
      if (file.size > 4_000_000) {
        toast.error("La foto de rostro supera 4 MB o está en formato no compatible (ej. HEIC). Usa JPG o PNG.");
        return;
      }
      const formData = new FormData();
      formData.append("file", file);
      const response = await fetch("/api/upload", {
        method: "POST",
        body: formData,
      });
      let finalUrl = dataUrl;
      if (response.ok) {
        const text = await response.text();
        try {
          const data = JSON.parse(text);
          finalUrl = data.url || dataUrl;
        } catch {}
      }
      if (!finalUrl) throw new Error("No se pudo procesar la foto de rostro");
      setCustomFaceUrl(finalUrl);
      setInfluencerFacePresetId("custom-upload");
      setUseInfluencerReferenceImage(true);
      toast.success("Foto del creador cargada y optimizada.");
    } catch (error) {
      console.error("Custom face upload error:", error);
      toast.error("Error al subir la foto de rostro.");
    } finally {
      setIsUploadingCustomFace(false);
      if (faceInputRef.current) faceInputRef.current.value = "";
    }
  };

  const handleCustomVoiceUpload = async (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    if (file.size > 4_000_000) {
      toast.error("El audio supera 4 MB. Usa un clip MP3 corto (menos de 4 MB) o usa la voz de ElevenLabs.");
      if (voiceAudioInputRef.current) voiceAudioInputRef.current.value = "";
      return;
    }
    setIsUploadingCustomVoice(true);
    try {
      setCustomVoiceFileName(file.name);
      const formData = new FormData();
      formData.append("file", file);
      const response = await fetch("/api/upload", {
        method: "POST",
        body: formData,
      });
      const text = await response.text();
      if (!response.ok) {
        throw new Error(
          response.status === 413
            ? "El archivo de audio es demasiado pesado (máx. 4 MB)."
            : "No se pudo subir la muestra de voz"
        );
      }
      const data = JSON.parse(text);
      setCustomVoiceAudioUrl(data.url);
      setVoiceProfileId("custom-voice");
      toast.success("Audio propio cargado correctamente.");
    } catch (error) {
      console.error("Custom voice upload error:", error);
      toast.error(error?.message || "Error al subir el archivo de audio de tu propia voz.");
    } finally {
      setIsUploadingCustomVoice(false);
      if (voiceAudioInputRef.current) voiceAudioInputRef.current.value = "";
    }
  };

  const fetchElevenLabsStatus = async (overrideKey = null) => {
    setIsLoadingElevenLabs(true);
    setElevenLabsError("");
    try {
      const keyToUse =
        overrideKey !== null ? overrideKey.trim() : userElevenLabsKey.trim();
      const headers = {};
      if (keyToUse) {
        headers["x-elevenlabs-api-key"] = keyToUse;
      }
      const res = await fetch("/api/elevenlabs/voices", { headers });
      const data = await res.json();
      if (res.ok && data.configured) {
        if (data.clearLocalKey && typeof window !== "undefined") {
          window.localStorage.removeItem("ugcore_elevenlabs_key");
          setUserElevenLabsKey("");
        }
        setElevenLabsConfigured(true);
        setElevenLabsVoices(Array.isArray(data.voices) ? data.voices : []);
        setElevenLabsSubscription(data.subscription || null);
        setVoiceEngine((prev) => (prev === "kokoro" ? prev : "elevenlabs"));
        if (!selectedElevenLabsVoiceId) {
          const clonedVoice = (data.voices || []).find(
            (v) => v.category === "cloned"
          );
          if (data.defaultVoiceId) {
            setSelectedElevenLabsVoiceId(data.defaultVoiceId);
          } else if (clonedVoice?.voice_id) {
            setSelectedElevenLabsVoiceId(clonedVoice.voice_id);
          }
        }
        return true;
      } else {
        setElevenLabsConfigured(false);
        setElevenLabsVoices([]);
        setElevenLabsSubscription(null);
        if (data.error) {
          setElevenLabsError(data.error);
        }
        return false;
      }
    } catch (err) {
      setElevenLabsConfigured(false);
      setElevenLabsError(err?.message || "No se pudo verificar ElevenLabs.");
      return false;
    } finally {
      setIsLoadingElevenLabs(false);
    }
  };

  useEffect(() => {
    if (typeof window === "undefined") return;
    let active = true;
    const savedKey = window.localStorage.getItem("ugcore_elevenlabs_key") || "";
    (async () => {
      const headers = savedKey ? { "x-elevenlabs-api-key": savedKey } : {};
      try {
        const res = await fetch("/api/elevenlabs/voices", { headers });
        const data = await res.json();
        if (!active) return;
        if (data.clearLocalKey) {
          window.localStorage.removeItem("ugcore_elevenlabs_key");
          setUserElevenLabsKey("");
        } else if (savedKey) {
          setUserElevenLabsKey(savedKey);
        }
        if (res.ok && data.configured) {
          setElevenLabsConfigured(true);
          setElevenLabsVoices(Array.isArray(data.voices) ? data.voices : []);
          setElevenLabsSubscription(data.subscription || null);
          setVoiceEngine((prev) => (prev === "kokoro" ? prev : "elevenlabs"));
          const clonedVoice = (data.voices || []).find(
            (v) => v.category === "cloned"
          );
          if (data.defaultVoiceId) {
            setSelectedElevenLabsVoiceId(data.defaultVoiceId);
          } else if (clonedVoice?.voice_id) {
            setSelectedElevenLabsVoiceId(clonedVoice.voice_id);
          }
        }
      } catch (_) {}
    })();
    return () => {
      active = false;
    };
  }, []);

  const handlePlayVoicePreview = async (customPhraseType = samplePhraseType) => {
    if (typeof window === "undefined") return;

    if (isPlayingVoiceSample) {
      if (previewAudioRef.current) {
        previewAudioRef.current.pause();
        previewAudioRef.current = null;
      }
      if ("speechSynthesis" in window) {
        window.speechSynthesis.cancel();
      }
      setIsPlayingVoiceSample(false);
      return;
    }

    // Si el usuario subió audio propio, reproducir su archivo directamente
    if (voiceProfileId === "custom-voice" && customVoiceAudioUrl) {
      try {
        const audio = new Audio(customVoiceAudioUrl);
        previewAudioRef.current = audio;
        setIsPlayingVoiceSample(true);
        audio.onended = () => setIsPlayingVoiceSample(false);
        audio.onerror = () => {
          setIsPlayingVoiceSample(false);
          toast.error("No se pudo reproducir el archivo de audio subido.");
        };
        audio.play().catch(() => setIsPlayingVoiceSample(false));
        return;
      } catch (err) {
        console.error("Audio playback error:", err);
      }
    }

    const selectedProfile =
      COMMERCIAL_VOICE_PROFILES.find((v) => v.id === voiceProfileId) ||
      COMMERCIAL_VOICE_PROFILES[0];

    // Si ElevenLabs está conectado y activo, reproducir la voz real de ElevenLabs HD
    if (elevenLabsConfigured && voiceEngine !== "kokoro") {
      try {
        setIsPlayingVoiceSample(true);
        const sampleText =
          prompt.trim().length > 8
            ? prompt.trim().slice(0, 220)
            : customPhraseType === "commercial"
            ? "¡Hola! Te presento nuestro producto estrella. Brinda resultados reales desde el primer día. Toca el enlace para pedir el tuyo hoy."
            : "Hola, esta es tu voz en español con ElevenLabs lista para tu video UGC en UGCore Studio.";

        const ttsRes = await fetch("/api/elevenlabs/tts", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            text: sampleText,
            voiceId: selectedElevenLabsVoiceId || undefined,
            voiceProfileId,
            voiceSpeedId,
            gender: selectedProfile.gender,
            elevenLabsApiKey: userElevenLabsKey || undefined,
          }),
        });
        const ttsData = await ttsRes.json();
        if (!ttsRes.ok || !ttsData.audioUrl) {
          throw new Error(ttsData.error || "No se pudo generar la vista previa con ElevenLabs.");
        }
        const audio = new Audio(ttsData.audioUrl);
        previewAudioRef.current = audio;
        audio.onended = () => setIsPlayingVoiceSample(false);
        audio.onerror = () => {
          setIsPlayingVoiceSample(false);
          toast.error("No se pudo reproducir el audio de ElevenLabs.");
        };
        await audio.play();
        return;
      } catch (elErr) {
        setIsPlayingVoiceSample(false);
        toast.error(elErr?.message || "Error reproduciendo muestra de ElevenLabs.");
        return;
      }
    }

    if (!("speechSynthesis" in window)) {
      toast.error("Tu navegador no soporta vista previa de voz por síntesis Web Speech.");
      return;
    }

    window.speechSynthesis.cancel();

    let rate = 0.74; // 0.8x relaxed default
    if (voiceSpeedId === "ultra-slow") rate = 0.65;
    else if (voiceSpeedId === "calm") rate = 0.80;
    else if (voiceSpeedId === "natural") rate = 0.88;

    let textToSpeak = "";
    if (customPhraseType === "commercial") {
      textToSpeak =
        "¡Hola! Te presento nuestro producto estrella... Brinda resultados visibles desde el primer día... Toca el enlace para ordenar el tuyo hoy.";
    } else {
      textToSpeak =
        voiceSpeedId === "ultra-slow"
          ? "Hola... Este es el ritmo extra pausado a cero coma siete... Con pausas amplias entre oraciones y dicción muy reposada para máxima claridad."
          : voiceSpeedId === "relaxed"
          ? "Hola... Este es tu ritmo pausado y sereno a cero coma ocho... Cada frase cuenta con pausas deliberadas y dicción lenta para generar confianza."
          : voiceSpeedId === "calm"
          ? "Hola... Este es el ritmo moderado a cero coma ochenta y cinco... Suave, sin prisas y con cadencia controlada."
          : "Hola... Este es el ritmo conversacional equilibrado, natural y fluido sin aceleraciones.";
    }

    const utterance = new SpeechSynthesisUtterance(textToSpeak);
    utterance.rate = rate;

    if (selectedProfile.gender === "female") {
      utterance.pitch = 1.08;
    } else if (selectedProfile.gender === "male") {
      utterance.pitch = 0.88;
    } else {
      utterance.pitch = 1.0;
    }

    const isEnglish = voiceProfileId.startsWith("en-us");
    const isCastilian = voiceProfileId.startsWith("es-es");

    const voices = window.speechSynthesis.getVoices();
    let preferredVoice = null;

    if (isEnglish) {
      preferredVoice =
        voices.find(
          (v) =>
            v.lang.startsWith("en") &&
            (selectedProfile.gender === "female"
              ? /female|samantha|zira|karen|victoria/i.test(v.name)
              : /male|david|alex|daniel|george/i.test(v.name))
        ) || voices.find((v) => v.lang.startsWith("en"));
      utterance.lang = "en-US";
    } else if (isCastilian) {
      preferredVoice =
        voices.find(
          (v) =>
            v.lang.toLowerCase() === "es-es" ||
            (v.lang.startsWith("es") && /spain|castilian|monica|jorge/i.test(v.name))
        ) || voices.find((v) => v.lang.startsWith("es"));
      utterance.lang = "es-ES";
    } else {
      preferredVoice =
        voices.find(
          (v) =>
            (v.lang.toLowerCase() === "es-mx" ||
              v.lang.toLowerCase() === "es-us" ||
              v.lang.toLowerCase() === "es-419" ||
              /paulina|sabina|diego|miguel|carlos/i.test(v.name)) &&
            (selectedProfile.gender === "female"
              ? !/male|diego|miguel|carlos|jorge/i.test(v.name)
              : true)
        ) || voices.find((v) => v.lang.startsWith("es"));
      utterance.lang = "es-MX";
    }

    if (preferredVoice) {
      utterance.voice = preferredVoice;
    }

    utterance.onend = () => setIsPlayingVoiceSample(false);
    utterance.onerror = () => setIsPlayingVoiceSample(false);

    setIsPlayingVoiceSample(true);
    window.speechSynthesis.speak(utterance);
  };

  const handleGenerateYouTubeChapter = (chapterNumber = selectedYtChapter) => {
    const bp = ytBlueprint || handleGenerateYouTubeBlueprint(ytTopic);
    const ch =
      bp.chapters.find((c) => c.chapterNumber === chapterNumber) ||
      bp.chapters[0];
    setVideoMode("short");
    if (selectedModel?.params?.aspect_ratio?.options?.includes("16:9")) {
      setModelSettings((prev) => ({ ...prev, aspect_ratio: "16:9" }));
    }
    setPrompt(ch.scenePrompt);
    setOverlayCtaBadge(`YOUTUBE CAP.${ch.chapterNumber} • 16:9`);
    setOverlayLowerThird(ch.title.slice(0, 68));
    setOverlaySubtitle(`${ch.startTimestamp} - ${ch.endTimestamp}`);
    setActiveV3Module(null);
    toast.success("📺 Capítulo de YouTube cargado. Presiona 'Generar Video' abajo.");
  };

  const handleApplyYouTubeFullAndClose = () => {
    handleApplyYouTubeToTimeline();
    setActiveV3Module(null);
    toast.success("🎬 Estructura de YouTube cargada en Timeline. Presiona 'Generar Video' abajo.");
  };

  const handleGenerateTikTokHook = (hookItem) => {
    setVideoMode("short");
    if (selectedModel?.params?.aspect_ratio?.options?.includes("9:16")) {
      setModelSettings((prev) => ({ ...prev, aspect_ratio: "9:16" }));
    }
    setPrompt(hookItem.hookText);
    setOverlaySubtitle(hookItem.hookText.slice(0, 50));
    setOverlayCtaBadge("TIKTOK VIRAL • 9:16");
    setActiveV3Module(null);
    toast.success("🎯 Hook viral cargado. Presiona 'Generar Video' abajo.");
  };

  // Digital Twin / Custom Avatar (2 to 5 min training video + Biometric Consent • #8B5CF6) handlers
  const handleTwinVideoUpload = async (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setIsUploadingTwinMedia(true);
    try {
      setTwinVideoFileName(file.name);
      const localUrl = URL.createObjectURL(file);
      setTwinVideoPreviewUrl(localUrl);

      // Inspect video duration & extract a reference keyframe for @image1 face lock
      const videoEl = document.createElement("video");
      videoEl.preload = "metadata";
      videoEl.muted = true;
      videoEl.playsInline = true;
      videoEl.src = localUrl;

      await new Promise((resolve) => {
        const timeout = setTimeout(resolve, 1800);
        videoEl.onloadedmetadata = () => {
          clearTimeout(timeout);
          if (videoEl.duration && Number.isFinite(videoEl.duration)) {
            const mins = Number((videoEl.duration / 60).toFixed(1));
            // Keep within 2.0 - 5.0 min spec or default to 3.0 min calibration
            setTwinVideoDurationMinutes(
              Math.min(5.0, Math.max(2.0, mins >= 0.1 ? mins : 3.0))
            );
          }
          resolve();
        };
        videoEl.onerror = () => {
          clearTimeout(timeout);
          resolve();
        };
      });
    } catch (err) {
      console.error("Error reading training video:", err);
    } finally {
      setIsUploadingTwinMedia(false);
      if (twinVideoInputRef.current) twinVideoInputRef.current.value = "";
    }
  };

  const handleTwinFaceUpload = async (e) => {
    const rawFile = e.target.files?.[0];
    if (!rawFile) return;
    setIsUploadingTwinMedia(true);
    try {
      const { file, dataUrl } = await optimizeImageFileForUpload(rawFile);
      const formData = new FormData();
      formData.append("file", file);
      const response = await fetch("/api/upload", {
        method: "POST",
        body: formData,
      });
      let finalUrl = dataUrl;
      if (response.ok) {
        const data = await response.json();
        finalUrl = data.url || dataUrl;
      }
      if (!finalUrl) throw new Error("No se pudo subir el fotograma facial");
      setTwinFaceImageUrl(finalUrl);
      setCustomFaceUrl(finalUrl);
    } catch (err) {
      console.error("Twin face upload error:", err);
      toast.error("Error al subir el fotograma facial del Gemelo Digital.");
    } finally {
      setIsUploadingTwinMedia(false);
      if (twinFaceInputRef.current) twinFaceInputRef.current.value = "";
    }
  };

  const handleCloneAndActivateDigitalTwin = () => {
    setIsProcessingTwin(true);
    setTimeout(() => {
      const langObj =
        INFLUENCER_LANGUAGES.find((l) => l.id === twinVoiceLanguageId) ||
        INFLUENCER_LANGUAGES[0];

      const newTwin = buildDigitalTwinProfile({
        twinName: twinName.trim() || "Mi Gemelo Digital IA",
        ucid:
          twinUcid.trim() ||
          `UCID-TWIN-${String(customDigitalTwins.length + 1).padStart(2, "0")}`,
        avatarFrameUrl:
          twinFaceImageUrl ||
          customFaceUrl ||
          selectedInfluencer?.avatar ||
          AI_INFLUENCERS[0].avatar,
        trainingVideoName:
          twinVideoFileName ||
          `entrenamiento_gemelo_${twinVideoDurationMinutes}min.mp4`,
        durationMinutes: twinVideoDurationMinutes,
        consentVerified: true,
        voiceTimbre: `Voz Clonada Neural (${langObj.label})`,
        visualNotes:
          customFaceTrait.trim() ||
          `Clonación facial y vocal de alta fidelidad (${twinVideoDurationMinutes} min) con identidad visual #8B5CF6 y blanco #FFFFFF`,
      });

      setCustomDigitalTwins((prev) => [
        newTwin,
        ...prev.filter((t) => t.id !== newTwin.id),
      ]);
      setSelectedInfluencer(newTwin);
      setUcidCode(newTwin.ucid);
      setInfluencerLanguage(twinVoiceLanguageId);
      if (langObj?.voiceProfileId) {
        setVoiceProfileId(langObj.voiceProfileId);
      }
      if (twinFaceImageUrl) {
        setCustomFaceUrl(twinFaceImageUrl);
        setInfluencerFacePresetId("custom-upload");
      } else {
        setInfluencerFacePresetId("preset");
      }
      setUseInfluencerReferenceImage(true);
      setInfluencerVirtualEnvId("wellness-violet-white");
      setIsProcessingTwin(false);
      applyInfluencerPromoToScript(newTwin);
    }, 350);
  };

  const handlePromoTypeChange = (newType) => {
    setPromoType(newType);
    const cat = PROMO_CATEGORIES.find((c) => c.id === newType);
    if (cat && cat.styles.length > 0) {
      setPromoStyle(cat.styles[0].id);
    }
  };

  const handleInfluencerLanguageChange = (newLangId) => {
    setInfluencerLanguage(newLangId);
    const langObj = INFLUENCER_LANGUAGES.find((l) => l.id === newLangId);
    if (langObj?.voiceProfileId) {
      setVoiceProfileId(langObj.voiceProfileId);
    }
  };

  const handleSelectInfluencer = (inf) => {
    setSelectedInfluencer(inf);
    setUcidCode(
      inf.ucid || `UCID-${inf.id.split("-")[0].toUpperCase()}-01`
    );
    if (inf.defaultPromoType) {
      setPromoType(inf.defaultPromoType);
    }
    if (inf.defaultStyle) {
      setPromoStyle(inf.defaultStyle);
    }
  };

  const applyInfluencerPromoToScript = (overrideInfluencer = null) => {
    const activeInf = overrideInfluencer || selectedInfluencer;
    const readyUploads = uploadedImages.filter((img) => img.status === "ready");
    const activeVoiceObj =
      COMMERCIAL_VOICE_PROFILES.find((v) => v.id === voiceProfileId) ||
      COMMERCIAL_VOICE_PROFILES[0];
    const speedObj =
      VOICE_SPEED_OPTIONS.find((s) => s.id === voiceSpeedId) ||
      VOICE_SPEED_OPTIONS[0];
    const voiceDirectiveText =
      voiceProfileId === "custom-voice" && customVoiceAudioUrl
        ? `Voice Cloning: custom speaker voice reference from ${customVoiceAudioUrl}, speaking in natural lip-sync with ${speedObj.directive}`
        : `${activeVoiceObj.directive}. Pacing: ${speedObj.directive}`;

    const effectiveAvatar = getEffectiveInfluencerAvatar(activeInf);
    const effectiveEnvUrl = getEffectiveVirtualEnvUrl();
    const hasAvatarRef =
      useInfluencerReferenceImage && Boolean(effectiveAvatar);
    const envImageTag =
      useVirtualEnvImageRef && effectiveEnvUrl
        ? `@image${
            (hasAvatarRef ? 1 : 0) + (readyUploads.length > 0 ? 1 : 0) + 1
          }`
        : "";

    const { singleScript, multiScenes } = buildInfluencerScript({
      influencer: activeInf,
      promoType: overrideInfluencer
        ? activeInf?.defaultPromoType || promoType
        : promoType,
      name: promoName,
      benefit: promoBenefit,
      cta: promoCta,
      style: overrideInfluencer
        ? activeInf?.defaultStyle || promoStyle
        : promoStyle,
      language: influencerLanguage,
      facePresetId: influencerFacePresetId,
      customFaceTrait,
      personaStyleId: influencerPersonaStyleId,
      wardrobeId: influencerWardrobeId,
      customWardrobeText,
      virtualEnvironmentId: influencerVirtualEnvId,
      compositingModeId: influencerCompositingModeId,
      customEnvironmentText: customEnvText,
      customEnvironmentImageTag: envImageTag,
      voiceDirective: voiceDirectiveText,
      voiceSpeedDirective: speedObj.directive,
      customVoiceAudioUrl:
        voiceProfileId === "custom-voice" ? customVoiceAudioUrl : null,
      useInfluencerAvatar: hasAvatarRef,
      hasUploadedAsset: readyUploads.length > 0,
    });

    if (videoMode === "long" && longSubMode === "scenes") {
      const defaultDur =
        selectedModel.fixedClipDuration ||
        Math.min(15, selectedModel.maxClipDuration || 15);
      setScenes(
        multiScenes.map((ms, idx) => ({
          id: `inf-scene-${idx + 1}`,
          label: ms.label,
          prompt: ms.prompt,
          duration: defaultDur,
          transition: idx === 0 ? "zoom-in" : "cut",
        }))
      );
    } else {
      setPrompt(singleScript);
    }
  };

  const getEffectiveTotalDuration = () => {
    if (videoMode === "short") {
      return typeof modelSettings.duration === "number"
        ? modelSettings.duration
        : selectedModel.minClipDuration || 6;
    }
    if (longSubMode === "scenes") {
      return scenes.reduce((sum, s) => sum + (Number(s.duration) || 0), 0);
    }
    return longTotalDuration;
  };

  const getEstimatedSceneCount = () => {
    const maxClip = selectedModel.maxClipDuration || 15;
    if (videoMode === "short") return 1;
    if (longSubMode === "scenes") {
      return scenes.reduce(
        (sum, s) =>
          sum + Math.max(1, Math.ceil((Number(s.duration) || maxClip) / maxClip)),
        0
      );
    }
    return Math.max(2, Math.ceil(longTotalDuration / maxClip));
  };

  const getRequiredCredits = () => {
    const duration = getEffectiveTotalDuration();
    const resolution = modelSettings.resolution || "";

    if (selectedModel.id === "grok-video") {
      const rate = resolution === "720p" ? 10 : 5;
      return duration * rate;
    }

    if (selectedModel.id === "veo-3-1") {
      let rate = 500;
      if (resolution === "1080p") rate = 650;
      else if (resolution === "4k") rate = 740;
      return duration * rate;
    }

    if (selectedModel.id === "happy-horse") {
      return duration * 36;
    }

    if (selectedModel.id === "seedance-2") {
      return duration * 50;
    }

    return 10;
  };

  const handleImageUpload = async (e) => {
    const files = Array.from(e.target.files);
    if (uploadedImages.length + files.length > 7) {
      alert("Máximo 7 imágenes de referencia permitidas.");
      return;
    }

    const newImages = files.map((file) => ({
      id: Math.random().toString(36).substr(2, 9),
      file,
      preview: URL.createObjectURL(file),
      status: "uploading",
    }));

    setUploadedImages((prev) => [...prev, newImages].flat());

    for (const img of newImages) {
      const { file: optimizedFile, dataUrl: compressedDataUrl } =
        await optimizeImageFileForUpload(img.file);
      try {
        const formData = new FormData();
        formData.append("file", optimizedFile);

        const response = await fetch("/api/upload", {
          method: "POST",
          body: formData,
        });

        if (!response.ok) throw new Error("Upload failed");

        const data = await response.json();

        setUploadedImages((prev) =>
          prev.map((p) =>
            p.id === img.id
              ? { ...p, status: "ready", url: data.url || compressedDataUrl || img.preview }
              : p
          )
        );
      } catch (error) {
        console.warn("Upload fallback activated:", error);
        const fallbackUrl =
          compressedDataUrl ||
          (await new Promise((resolve) => {
            const reader = new FileReader();
            reader.onloadend = () => resolve(reader.result || img.preview);
            reader.onerror = () => resolve(img.preview);
            reader.readAsDataURL(optimizedFile);
          }));
        setUploadedImages((prev) =>
          prev.map((p) =>
            p.id === img.id ? { ...p, status: "ready", url: fallbackUrl } : p
          )
        );
      }
    }
  };

  const removeImage = (id) => {
    setUploadedImages((prev) => prev.filter((img) => img.id !== id));
  };

  const addScene = () => {
    const nextNum = scenes.length + 1;
    const defaultDur =
      selectedModel.fixedClipDuration ||
      Math.min(15, selectedModel.maxClipDuration || 15);
    setScenes((prev) => [
      ...prev,
      {
        id: `s-${Date.now()}-${nextNum}`,
        label: `Escena ${nextNum}`,
        prompt: "",
        duration: defaultDur,
        transition: "cut",
      },
    ]);
  };

  const updateScene = (id, field, value) => {
    setScenes((prev) =>
      prev.map((s) => (s.id === id ? { ...s, [field]: value } : s))
    );
  };

  const removeScene = (id) => {
    if (scenes.length <= 2) return;
    setScenes((prev) => prev.filter((s) => s.id !== id));
  };

  const hasEffectiveInput = () => {
    if (creationStyleMode === "cinematic") return true;
    if (prompt && prompt.trim().length > 0) return true;
    if (Array.isArray(scenes) && scenes.some((s) => s?.prompt?.trim().length > 0)) return true;
    if (isInfluencerMode && selectedInfluencer) return true;
    if (ecommerceUrl && ecommerceUrl.trim().length > 0) return true;
    return false;
  };

  const hasEffectiveReferenceImage = () => {
    if (creationStyleMode === "cinematic") return true;
    const readyUploads = uploadedImages.filter(
      (img) => img.status === "ready" || Boolean(img.url || img.preview)
    );
    if (readyUploads.length > 0) return true;
    if (
      creationStyleMode === "avatar" &&
      isInfluencerMode &&
      useInfluencerReferenceImage &&
      getEffectiveInfluencerAvatar()
    ) {
      return true;
    }
    return false;
  };

  const handleGenerate = async () => {
    if (isGenerating) return;

    if (status !== "authenticated" && !isAdminUser && !isSandboxMode) {
      toast.error("Para generar en Modo Real (Replicate) inicia sesión o activa tu cuenta.");
      if (typeof window !== "undefined") {
        window.dispatchEvent(new CustomEvent("ugcore:open-demo-modal"));
      }
      return;
    }

    if (!hasEffectiveInput()) {
      toast.error("✍️ Escribe tu guion, prompt o instrucciones antes de generar.");
      return;
    }

    if (uploadedImages.some((img) => img.status === "uploading")) {
      toast.error("Espera un segundo a que terminen de cargarse las imágenes.");
      return;
    }

    if (!hasEffectiveReferenceImage() && !selectedModel.supportsTextToVideo) {
      toast.error(
        `${selectedModel.name} requiere una imagen de referencia. Sube una foto o cambia a Grok Video o Veo 3.1.`
      );
      return;
    }

    setIsGenerating(true);

    try {
      const effectiveDuration = getEffectiveTotalDuration();
      const requestSettings = {
        ...modelSettings,
        duration: effectiveDuration,
      };

      const readyUserUrls = uploadedImages
        .filter((img) => img.status === "ready" || Boolean(img.url || img.preview))
        .map((img) => img.url || img.preview)
        .filter(Boolean);

      const effectiveAvatar = getEffectiveInfluencerAvatar();
      const effectiveEnvUrl = getEffectiveVirtualEnvUrl();
      const spiritualFallbackAvatar = "https://images.unsplash.com/photo-1544005313-94ddf0286df2?auto=format&fit=crop&w=600&q=80";
      const resolvedAvatar = effectiveAvatar || selectedInfluencer?.avatar || spiritualFallbackAvatar;

      const hasAvatarRef =
        (isInfluencerMode && useInfluencerReferenceImage && Boolean(effectiveAvatar)) ||
        selectedModel.id === "sync-lipsync" ||
        (isInfluencerMode && Boolean(resolvedAvatar));
      const hasEnvRef =
        isInfluencerMode &&
        useVirtualEnvImageRef &&
        Boolean(effectiveEnvUrl);

      const combinedImageUrls = (creationStyleMode === "cinematic")
        ? readyUserUrls.slice(0, 7)
        : [
            ...(hasAvatarRef ? [resolvedAvatar] : []),
            ...readyUserUrls,
            ...(hasEnvRef ? [effectiveEnvUrl] : []),
          ].slice(0, 7);

      const envImageTag = hasEnvRef
        ? `@image${
            (hasAvatarRef ? 1 : 0) + readyUserUrls.length + 1
          }`
        : "";

      // Module 4 + v3.5 Commercial Audio Synthesizer directive
      const voiceObj =
        COMMERCIAL_VOICE_PROFILES.find((v) => v.id === voiceProfileId) ||
        COMMERCIAL_VOICE_PROFILES[0];
      const speedObj =
        VOICE_SPEED_OPTIONS.find((s) => s.id === voiceSpeedId) ||
        VOICE_SPEED_OPTIONS[0];
      const voiceDirectiveText =
        voiceProfileId === "custom-voice" && customVoiceAudioUrl
          ? `Voice Cloning: custom speaker voice reference from ${customVoiceAudioUrl}, speaking in natural lip-sync with ${speedObj.directive}`
          : `${voiceObj.directive}. Pacing: ${speedObj.directive}`;

      const autoBuilt = isInfluencerMode
        ? buildInfluencerScript({
            influencer: selectedInfluencer,
            promoType,
            name: promoName,
            benefit: promoBenefit,
            cta: promoCta,
            style: promoStyle,
            language: influencerLanguage,
            facePresetId: influencerFacePresetId,
            customFaceTrait,
            personaStyleId: influencerPersonaStyleId,
            wardrobeId: influencerWardrobeId,
            customWardrobeText,
            virtualEnvironmentId: influencerVirtualEnvId,
            compositingModeId: influencerCompositingModeId,
            customEnvironmentText: customEnvText,
            customEnvironmentImageTag: envImageTag,
            voiceDirective: voiceDirectiveText,
            voiceSpeedDirective: speedObj.directive,
            customVoiceAudioUrl:
              voiceProfileId === "custom-voice" ? customVoiceAudioUrl : null,
            useInfluencerAvatar: hasAvatarRef,
            hasUploadedAsset: readyUserUrls.length > 0,
          })
        : null;

      const selectedEnvObj = INFLUENCER_VIRTUAL_ENVIRONMENTS.find(
        (env) => env.id === influencerVirtualEnvId
      );
      const selectedCompObj =
        INFLUENCER_COMPOSITING_MODES.find(
          (cm) => cm.id === influencerCompositingModeId
        ) || INFLUENCER_COMPOSITING_MODES[0];
      const virtualStudioDirective = isInfluencerMode
        ? influencerCompositingModeId === "pure-chroma-green"
          ? ` Virtual Studio: ${selectedCompObj.directive}.`
          : selectedEnvObj && selectedEnvObj.id !== "preset"
          ? ` Virtual Studio (${selectedEnvObj.name}): ${
              influencerVirtualEnvId === "custom-environment" &&
              customEnvText.trim()
                ? customEnvText.trim()
                : selectedEnvObj.environmentPrompt
            }. Compositing: ${selectedCompObj.directive}.`
          : ""
        : "";

      const consistencyDirective = ucidLockEnabled
        ? `${buildCharacterConsistencyLock({
            ucid: ucidCode,
            influencer: isInfluencerMode ? selectedInfluencer : null,
            wardrobeLock,
            lightingLock,
            emotionId,
            microExpressionIds,
            voiceSpeedId,
            customVoiceAudioUrl:
              voiceProfileId === "custom-voice" ? customVoiceAudioUrl : null,
          })} Audio Synthesizer: ${voiceDirectiveText}.${virtualStudioDirective}`
        : `Audio Synthesizer: ${voiceDirectiveText}.${virtualStudioDirective}`;

      let activeScenes = [];
      let finalPrompt = prompt.trim();

      if (creationStyleMode === "cinematic") {
        finalPrompt = buildCinematicPrompt({
          themeId: selectedCinematicThemeId,
          cameraEffectId: selectedCinematicCameraId,
          lightingStyleId: selectedCinematicLightingId,
          userIdea: cinematicUserIdea.trim() || prompt.trim(),
          aspectRatio: requestSettings.aspect_ratio || "9:16",
          resolution: requestSettings.resolution || "720p",
        });
      } else if (videoMode === "long" && longSubMode === "scenes") {
        const userScenes = scenes.filter((s) => s.prompt.trim().length > 0);
        if (userScenes.length > 0) {
          activeScenes = userScenes.map((s) => ({
            prompt: s.prompt.trim(),
            duration:
              Number(s.duration) || selectedModel.minClipDuration || 8,
            transition: s.transition || "cut",
          }));
        } else if (autoBuilt) {
          const defaultDur =
            selectedModel.fixedClipDuration ||
            Math.min(15, selectedModel.maxClipDuration || 15);
          activeScenes = autoBuilt.multiScenes.map((ms, idx) => ({
            prompt: ms.prompt,
            duration: defaultDur,
            transition: idx === 0 ? "zoom-in" : "cut",
          }));
        } else if (finalPrompt) {
          activeScenes = [
            {
              prompt: finalPrompt,
              duration: selectedModel.defaultDuration || 8,
              transition: "zoom-in",
            },
          ];
        }
        if (activeScenes.length > 0) {
          finalPrompt = activeScenes
            .map((s, i) => `[Escena ${i + 1}] ${s.prompt}`)
            .join("\n");
        }
      } else {
        if (!finalPrompt && autoBuilt) {
          finalPrompt = autoBuilt.singleScript;
        }
        if (!finalPrompt && scenes.some((s) => s.prompt.trim())) {
          finalPrompt = scenes
            .filter((s) => s.prompt.trim())
            .map((s, i) => `[Escena ${i + 1}] ${s.prompt.trim()}`)
            .join("\n");
        }
      }

      if (!finalPrompt && !visualPrompt.trim()) {
        toast.error(
          "Escribe el Prompt Visual (Caja 1) y/o el Guion Hablado (Caja 2) antes de generar."
        );
        setIsGenerating(false);
        return;
      }

      const response = await fetch("/api/generate", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          modelId: selectedModel.id,
          prompt: finalPrompt || visualPrompt.trim(),
          visualPrompt: visualPrompt.trim(),
          spokenScript: prompt.trim(),
          userScript: prompt.trim(),
          settings: requestSettings,
          scenes: activeScenes,
          videoMode,
          consistencyDirective,
          images: combinedImageUrls.filter(
            (u) => typeof u === "string" && (!u.startsWith("data:") || u.length < 250000)
          ),
          avatarUrl: resolvedAvatar,
          backgroundUrl: useVirtualEnvImageRef
            ? customEnvImageUrl || (hasEnvRef ? effectiveEnvUrl : null)
            : null,
          productUrls: readyUserUrls,
          voiceEngine:
            elevenLabsConfigured && voiceEngine !== "kokoro"
              ? "elevenlabs"
              : voiceEngine,
          voiceProfileId,
          voiceSpeedId,
          elevenLabsVoiceId: selectedElevenLabsVoiceId || null,
          elevenLabsApiKey: userElevenLabsKey.trim() || null,
          customVoiceAudioUrl:
            voiceProfileId === "custom-voice" ? customVoiceAudioUrl : null,
          creationStyleMode,
          sandbox: Boolean(isSandboxMode),
          isAdmin: isAdminUser,
          userEmail: session?.user?.email || null,
        }),
      });

      const rawText = await response.text();
      let data = {};
      try {
        data = rawText ? JSON.parse(rawText) : {};
      } catch {
        if (response.status === 413 || /request entity too large/i.test(rawText)) {
          throw new Error(
            "Las imágenes o el audio son demasiado pesados para enviarse juntos. Vuelve a subir la foto (ahora se comprime automáticamente) e inténtalo de nuevo."
          );
        }
        throw new Error(
          `Respuesta inesperada del servidor (${response.status}): ${rawText.slice(0, 120)}`
        );
      }
      if (!response.ok || data.error) {
        throw new Error(data.error || "Error al iniciar la generación");
      }

      if (data.sandbox) {
        toast.success(
          "🎬 Video de demostración generado con éxito (Modo Demo)"
        );
      } else {
        toast.success("🚀 Generando video real con Replicate (NVIDIA)... Míralo en tiempo real en el reproductor.");
      }

      if (
        typeof data.remainingCredits === "number" &&
        status === "authenticated"
      ) {
        updateSession({ credits: data.remainingCredits }).catch(() => {});
      }

      const initialGenRecord = formatCreationResponse({
        id: data.creationId || data.id,
        status: data.status || "processing",
        url: data.url || null,
        urls: data.urls || null,
        title: (finalPrompt || "Video UGCore Studio").slice(0, 60),
        prompt: finalPrompt,
        modelId: selectedModel.id,
        aspectRatio: requestSettings.aspect_ratio || "9:16",
        resolution: requestSettings.resolution || "720p",
        segmentsTotal: data.segmentsTotal || (activeScenes.length > 0 ? activeScenes.length : 1),
        segmentsCompleted:
          data.status === "completed"
            ? data.segmentsTotal || (activeScenes.length > 0 ? activeScenes.length : 1)
            : 0,
        duration: data.totalDuration || effectiveDuration,
        inputImages: combinedImageUrls,
        environmentName: isInfluencerMode ? selectedEnvObj?.shortLabel : null,
        influencerName: isInfluencerMode
          ? `${selectedInfluencer?.name} (${selectedInfluencer?.ucid})`
          : null,
        createdAt: new Date().toISOString(),
      });
      setLastGeneration(initialGenRecord);
      syncCreationToLocalArchive(initialGenRecord);

      // Auto-scroll directly to the player canvas so mobile & PC users see the result immediately
      if (typeof window !== "undefined") {
        setTimeout(() => {
          const canvasEl = document.getElementById("ugcore-canvas-area");
          if (canvasEl) {
            canvasEl.scrollIntoView({ behavior: "smooth", block: "start" });
          } else {
            window.scrollTo({ top: 0, behavior: "smooth" });
          }
        }, 80);
      }

      if (videoMode === "long" && longSubMode === "scenes") {
        setScenes((prev) => prev.map((s) => ({ ...s, prompt: "" })));
      } else {
        setPrompt("");
      }
    } catch (error) {
      console.error("Generation failed:", error);
      toast.error(error.message || "Error al generar video.");
    } finally {
      setIsGenerating(false);
    }
  };

  if (status === "loading") {
    return (
      <div className="h-full w-full flex items-center justify-center bg-solid-bg">
        <FiLoader className="w-6 h-6 animate-spin text-muted" />
      </div>
    );
  }

  const handleModelSelect = (model) => {
    setSelectedModel(model);
    setModelSettings(getModelDefaults(model));
    if (model.fixedClipDuration) {
      setLongTotalDuration(48);
      setScenes((prev) =>
        prev.map((s) => ({ ...s, duration: model.fixedClipDuration }))
      );
    }
    setIsModelsModalOpen(false);
  };

  const updateSetting = (key, value) => {
    setModelSettings((prev) => ({ ...prev, [key]: value }));
  };

  const activeOverlays = {
    subtitle: overlaySubtitle.trim() || null,
    lowerThird: overlayLowerThird.trim() || null,
    ctaBadge: overlayCtaBadge.trim() || null,
  };

  if (!useClassicStudio) {
    return (
      <div className="h-full w-full overflow-y-auto">
        <UGCoreStudioWorkspace onSwitchToClassic={() => setUseClassicStudio(true)} />
      </div>
    );
  }

  return (
    <div className="h-full flex flex-row relative overflow-hidden">
      <button
        type="button"
        onClick={() => setUseClassicStudio(false)}
        className="fixed bottom-4 right-4 z-[999] px-3.5 py-2 rounded-full bg-violet-600 hover:bg-violet-500 text-white text-xs font-extrabold shadow-xl cursor-pointer"
      >
        ✨ Volver al Nuevo Estudio
      </button>
      {/* Left Agents Sidebar: full-height scrollable list of AI influencers (desktop) */}
      {isInfluencerMode && (
        <aside className="hidden lg:flex w-72 xl:w-80 flex-shrink-0 flex-col border-r border-glass-border bg-bg-card/60 min-h-0">
          <div className="px-3 py-3 border-b border-glass-border space-y-1">
            <div className="flex items-center justify-between">
              <span className="text-[11px] font-black uppercase tracking-wider text-foreground">
                🧑‍🎤 Agentes IA ({AI_INFLUENCERS.length + customDigitalTwins.length})
              </span>
              <button
                type="button"
                onClick={() => setIsInfluencerMode(false)}
                className="p-1 rounded hover:bg-glass-hover text-muted hover:text-foreground cursor-pointer"
                title="Cerrar barra de agentes"
              >
                <FiX size={14} />
              </button>
            </div>
            <p className="text-[10px] text-muted">
              Elige un agente, dale las órdenes y genera el anuncio.
            </p>
          </div>

          <div className="flex-1 min-h-0 overflow-y-auto custom-scrollbar p-2 space-y-1.5">
            {[...customDigitalTwins, ...AI_INFLUENCERS].map((inf) => {
              const isSelected = selectedInfluencer?.id === inf.id;
              return (
                <button
                  key={inf.id}
                  type="button"
                  onClick={() => handleSelectInfluencer(inf)}
                  className={`w-full flex items-center gap-2.5 p-2 rounded-lg border text-left transition-all cursor-pointer ${
                    isSelected
                      ? "border-emerald-500 bg-emerald-500/10 ring-1 ring-emerald-500"
                      : "border-glass-border bg-bg-card hover:border-primary/40"
                  }`}
                >
                  <div className="relative flex-shrink-0">
                    <img
                      src={inf.avatar}
                      alt={inf.name}
                      className="w-10 h-10 rounded-full object-cover border border-white/20"
                    />
                    <span className="absolute -top-1 -left-1 px-1 rounded-full bg-black/80 text-white text-[8px] font-black">
                      #{inf.number || "TW"}
                    </span>
                  </div>
                  <div className="min-w-0 flex-1">
                    <span className="block text-xs font-bold text-foreground truncate">
                      {inf.name}
                    </span>
                    <span className="block text-[10px] text-emerald-500 font-bold truncate">
                      {inf.badge}
                    </span>
                    <span className="block text-[10px] text-muted truncate">
                      {inf.niche}
                    </span>
                  </div>
                </button>
              );
            })}
          </div>

          <div className="p-3 border-t border-glass-border space-y-2 bg-bg-card">
            <div className="text-[10px] font-bold text-muted truncate">
              Agente activo:{" "}
              <span className="text-emerald-500">
                {selectedInfluencer?.name || "—"}
              </span>
            </div>
            <button
              type="button"
              onClick={() => applyInfluencerPromoToScript()}
              className="w-full py-2 rounded-lg bg-emerald-500/15 hover:bg-emerald-500/25 border border-emerald-500/40 text-emerald-500 text-[11px] font-black cursor-pointer"
            >
              ⚡ Armar Guion 1-Click
            </button>
            <button
              type="button"
              onClick={handleGenerate}
              disabled={isGenerating}
              className="w-full py-2.5 rounded-lg bg-primary hover:bg-primary-hover text-white text-xs font-black flex items-center justify-center gap-2 disabled:opacity-50 disabled:cursor-not-allowed cursor-pointer active:scale-98 transition-all"
            >
              {isGenerating ? (
                <FiLoader className="animate-spin" size={13} />
              ) : (
                <FiArrowUp size={13} />
              )}
              <span>{isGenerating ? "Generando..." : "Generar Anuncio"}</span>
            </button>
          </div>
        </aside>
      )}

      <main className="flex-1 min-w-0 flex flex-col relative min-h-0 overflow-y-auto custom-scrollbar">
        {/* Content Canvas */}
        <div id="ugcore-canvas-area" className="flex-1 flex-shrink-0 min-h-[260px] p-4 md:p-6 relative flex flex-col items-center justify-center overflow-hidden">
          <AnimatePresence mode="wait">
            {!lastGeneration ? (
              <motion.div
                key="empty"
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                exit={{ opacity: 0 }}
                className="flex flex-col items-center justify-center text-center space-y-2.5 pointer-events-none"
              >
                <div className="inline-flex flex-wrap items-center justify-center gap-1.5 px-3 py-1.5 rounded-full bg-glass-bg border border-glass-border text-[11px] font-bold text-foreground max-w-full">
                  <FiFilm className="text-primary flex-shrink-0" />
                  <span className="text-center">
                    {videoMode === "long"
                      ? `UGCore v3.0 • Video Largo (${getEffectiveTotalDuration()}s • ${getEstimatedSceneCount()} escenas)`
                      : "UGCore v3.0 • Video Corto"}
                  </span>
                  {isInfluencerMode && selectedInfluencer && (
                    <span className="px-2 py-0.5 rounded-full bg-emerald-500/15 text-emerald-500 text-[10px]">
                      • Influencer: {selectedInfluencer.name}
                    </span>
                  )}
                  {ucidLockEnabled && (
                    <span className="px-2 py-0.5 rounded-full bg-indigo-500/15 text-indigo-400 text-[10px]">
                      • Lock: {ucidCode}
                    </span>
                  )}
                </div>
                <p className="text-muted text-xs font-bold max-w-sm px-4 leading-relaxed text-center">
                  Crea videos UGC y reels con actores IA, avatares, gemelos digitales y HeyGen studio en tu celular.
                </p>
              </motion.div>
            ) : (
              <motion.div
                key={lastGeneration.id}
                initial={{ opacity: 0, scale: 0.9, y: 20 }}
                animate={{ opacity: 1, scale: 1, y: 0 }}
                className="relative w-full max-w-lg aspect-[9/16] max-h-[50vh] bg-glass-bg rounded border border-glass-border shadow-2xl overflow-hidden flex flex-col items-center justify-center"
              >
                {["processing", "pending", "starting", "queued"].includes(
                  lastGeneration.status
                ) ? (
                  <div className="flex flex-col items-center gap-4 px-6 text-center">
                    <div className="w-12 h-12 border-4 border-primary border-t-transparent rounded-full animate-spin" />
                    <span className="text-[10px] font-black text-muted uppercase tracking-[0.25em] animate-pulse">
                      {lastGeneration.segmentsTotal > 1
                        ? `Generando Video Largo (${lastGeneration.segmentsCompleted || 0}/${lastGeneration.segmentsTotal} escenas listas)...`
                        : `Generando (${lastGeneration.status})...`}
                    </span>
                    {lastGeneration.urls?.length > 0 && (
                      <p className="text-[11px] font-bold text-primary">
                        ¡{lastGeneration.urls.length} escena(s) completada(s)!
                        Esperando el resto para unir...
                      </p>
                    )}
                  </div>
                ) : lastGeneration.status === "failed" ? (
                  <div className="flex flex-col items-center gap-4 p-8 text-center">
                    <FiAlertCircle className="text-rose-500 text-4xl" />
                    <div className="space-y-1">
                      <h3 className="text-sm font-bold text-foreground uppercase tracking-widest">
                        Failed
                      </h3>
                      <p className="text-[10px] text-muted">
                        {lastGeneration.error || "An unknown error occurred."}
                      </p>
                    </div>
                  </div>
                ) : (
                  <SeamlessVideoPlayer
                    url={lastGeneration.url}
                    urls={lastGeneration.urls}
                    showSceneBar={true}
                    showDownloadButton={true}
                    overlays={activeOverlays}
                    title={`ugcore-${lastGeneration.id}`}
                  />
                )}

                <div className="absolute top-4 right-4 z-30">
                  <button
                    onClick={() => setLastGeneration(null)}
                    className="w-8 h-8 rounded-full bg-black/30 hover:bg-black/50 backdrop-blur-md text-white flex items-center justify-center transition-colors"
                  >
                    <FiX />
                  </button>
                </div>

                <div className="absolute bottom-0 left-0 right-0 p-4 bg-gradient-to-t from-black/70 to-transparent text-white pointer-events-none">
                  <p className="text-[10px] font-medium leading-relaxed truncate opacity-80 uppercase tracking-widest">
                    {lastGeneration.segmentsTotal > 1
                      ? `Video Largo (${lastGeneration.duration || ""}s • ${lastGeneration.segmentsTotal} escenas)`
                      : "Resultado"}
                  </p>
                  <p className="text-xs font-bold truncate">
                    {lastGeneration.prompt}
                  </p>
                </div>
              </motion.div>
            )}
          </AnimatePresence>
        </div>

        {/* Interaction Bar */}
        <div className="p-3 md:p-4 flex-shrink-0 flex flex-col items-center justify-center">
          <div className="w-full max-w-4xl bg-glass-bg rounded border border-glass-border shadow-2xl relative backdrop-blur-3xl">
            {/* Row 1: Primary Mode Bar (Short Video | Long Video | AI Influencer) */}
            <div className="flex flex-wrap items-center justify-between gap-2 px-4 py-2 border-b border-glass-border bg-glass-bg/60">
              <div className="flex items-center flex-wrap gap-1.5">
                <button
                  type="button"
                  onClick={() => setVideoMode("short")}
                  className={`flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-bold transition-all cursor-pointer ${
                    videoMode === "short"
                      ? "bg-primary text-white shadow-sm"
                      : "text-muted hover:text-foreground hover:bg-glass-hover"
                  }`}
                >
                  <FiVideo className="text-xs" />
                  <span>Video Corto</span>
                </button>
                <button
                  type="button"
                  onClick={() => setVideoMode("long")}
                  className={`flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-bold transition-all cursor-pointer ${
                    videoMode === "long"
                      ? "bg-primary text-white shadow-sm"
                      : "text-muted hover:text-foreground hover:bg-glass-hover"
                  }`}
                >
                  <FiFilm className="text-xs" />
                  <span className="hidden sm:inline">Video Largo (Multi-Escena)</span>
                  <span className="sm:hidden">Video Largo</span>
                </button>

                <div className="w-px h-4 bg-glass-border mx-1" />

                <button
                  type="button"
                  onClick={() => setIsInfluencerMode(!isInfluencerMode)}
                  className={`flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-bold border transition-all cursor-pointer shadow-sm ${
                    isInfluencerMode
                      ? "bg-gradient-to-r from-emerald-600 via-teal-600 to-[#8B5CF6] text-white border-emerald-400 ring-2 ring-emerald-400/20"
                      : "bg-emerald-500/10 text-emerald-400 border-emerald-500/40 hover:bg-emerald-500/20"
                  }`}
                  title="Abrir o cerrar estudio de Avatares, Gemelo Digital y Vestuario"
                >
                  <FiUserCheck className="text-xs flex-shrink-0" />
                  <span>
                    {isInfluencerMode ? (
                      <>
                        <span className="hidden sm:inline">
                          🧑‍🎤 Estudio HeyGen:{" "}
                          {avatarSourceType === "digital-twin"
                            ? "🧬 Gemelo Digital"
                            : selectedInfluencer?.name || "Avatar Activo"}{" "}
                          (Vestuario & Sets 3D)
                        </span>
                        <span className="sm:hidden">
                          🧑‍🎤{" "}
                          {avatarSourceType === "digital-twin"
                            ? "Gemelo"
                            : selectedInfluencer?.name || "Avatar"}
                        </span>
                      </>
                    ) : (
                      <>
                        <span className="hidden sm:inline">
                          🧑‍🎤 Avatares IA, Gemelo Digital & Vestuario (HeyGen Studio)
                        </span>
                        <span className="sm:hidden">
                          🧑‍🎤 Avatares & Gemelo
                        </span>
                      </>
                    )}
                  </span>
                  <span className="text-[10px] ml-1 bg-black/30 px-1.5 py-0.2 rounded font-mono flex-shrink-0">
                    {isInfluencerMode ? "▲" : "▼"}
                  </span>
                </button>
              </div>

              {videoMode === "long" && (
                <div className="flex items-center gap-1.5">
                  <button
                    type="button"
                    onClick={() => setLongSubMode("auto")}
                    className={`px-2.5 py-1 rounded text-[11px] font-bold transition-all cursor-pointer ${
                      longSubMode === "auto"
                        ? "bg-amber-500/15 text-amber-500 border border-amber-500/30"
                        : "text-muted hover:text-foreground"
                    }`}
                  >
                    Guion Único Automático
                  </button>
                  <button
                    type="button"
                    onClick={() => setLongSubMode("scenes")}
                    className={`flex items-center gap-1 px-2.5 py-1 rounded text-[11px] font-bold transition-all cursor-pointer ${
                      longSubMode === "scenes"
                        ? "bg-amber-500/15 text-amber-500 border border-amber-500/30"
                        : "text-muted hover:text-foreground"
                    }`}
                  >
                    <FiList className="text-xs" />
                    <span>Armar por Escenas ({scenes.length})</span>
                  </button>
                </div>
              )}
            </div>

            {/* Row 2: UGCore v3.5 Commercial Pipeline & Architecture Modules Bar */}
            <div className="flex flex-wrap items-center justify-between gap-1.5 px-3 sm:px-4 py-2 border-b border-glass-border bg-bg-card/30">
              <div className="flex flex-wrap items-center gap-1.5">
                <span className="hidden sm:inline text-[10px] font-black uppercase tracking-wider text-emerald-500 mr-1">
                  v3.5 Pipeline:
                </span>
                <button
                  type="button"
                  onClick={() => toggleV3Module("intelligence")}
                  className={`flex items-center gap-1 px-2.5 py-1 rounded-lg text-[11px] font-bold border transition-all cursor-pointer ${
                    activeV3Module === "intelligence"
                      ? "bg-indigo-600 text-white border-indigo-600"
                      : "bg-glass-bg text-secondary-text border-glass-border hover:text-foreground"
                  }`}
                >
                  <FiTrendingUp size={12} className="text-[#8B5CF6]" />
                  <span className="hidden sm:inline">1. Hooks Virales</span>
                  <span className="sm:hidden">1. Hooks</span>
                </button>

                <button
                  type="button"
                  onClick={() => toggleV3Module("ecommerce")}
                  className={`flex items-center gap-1 px-2.5 py-1 rounded-lg text-[11px] font-bold border transition-all cursor-pointer ${
                    activeV3Module === "ecommerce"
                      ? "bg-indigo-600 text-white border-indigo-600"
                      : "bg-glass-bg text-secondary-text border-glass-border hover:text-foreground"
                  }`}
                >
                  <FiLink size={12} className="text-[#8B5CF6]" />
                  <span className="hidden sm:inline">2. URL E-Commerce</span>
                  <span className="sm:hidden">2. URL E-com</span>
                </button>

                <button
                  type="button"
                  onClick={() => toggleV3Module("timeline")}
                  className={`flex items-center gap-1 px-2.5 py-1 rounded-lg text-[11px] font-bold border transition-all cursor-pointer ${
                    activeV3Module === "timeline"
                      ? "bg-indigo-600 text-white border-indigo-600"
                      : "bg-glass-bg text-secondary-text border-glass-border hover:text-foreground"
                  }`}
                >
                  <FiLayers size={12} className="text-[#8B5CF6]" />
                  <span className="hidden sm:inline">3. Text-To-Timeline</span>
                  <span className="sm:hidden">3. Timeline</span>
                </button>

                <button
                  type="button"
                  onClick={() => toggleV3Module("consistency")}
                  className={`flex items-center gap-1 px-2.5 py-1 rounded-lg text-[11px] font-bold border transition-all cursor-pointer ${
                    activeV3Module === "consistency"
                      ? "bg-indigo-600 text-white border-indigo-600"
                      : "bg-glass-bg text-secondary-text border-glass-border hover:text-foreground"
                  }`}
                >
                  <FiCpu size={12} className="text-[#8B5CF6]" />
                  <span className="hidden sm:inline">4. Avatar & Audio Synthesizer</span>
                  <span className="sm:hidden">4. Avatar/Voz</span>
                </button>

                <button
                  type="button"
                  onClick={() => toggleV3Module("youtube-longform")}
                  className={`flex items-center gap-1 px-2.5 py-1 rounded-lg text-[11px] font-bold border transition-all cursor-pointer ${
                    activeV3Module === "youtube-longform"
                      ? "bg-[#8B5CF6] text-white border-[#8B5CF6] shadow-sm"
                      : "bg-[#8B5CF6]/10 text-[#8B5CF6] border-[#8B5CF6]/40 hover:bg-[#8B5CF6]/20"
                  }`}
                >
                  <FiFilm size={12} className="text-[#8B5CF6]" />
                  <span className="hidden sm:inline">5. YouTube Largo (4×5m)</span>
                  <span className="sm:hidden">5. YouTube</span>
                </button>
              </div>

              <span className="hidden sm:inline-block px-2 py-0.5 rounded bg-emerald-500/10 border border-emerald-500/25 text-[9px] font-black text-emerald-500 uppercase tracking-wider">
                ✓ Royalty-Free
              </span>
            </div>

            {/* UGCore v3.0 Module Panels */}
            <AnimatePresence>
              {activeV3Module === "intelligence" && (
                <motion.div
                  initial={{ opacity: 0, height: 0 }}
                  animate={{ opacity: 1, height: "auto" }}
                  exit={{ opacity: 0, height: 0 }}
                  className="border-b border-glass-border bg-bg-card/70 p-4 space-y-3 max-h-[60vh] overflow-y-auto custom-scrollbar"
                >
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div>
                      <h4 className="text-xs font-black uppercase text-foreground flex items-center gap-1.5">
                        <FiTrendingUp className="text-indigo-500" />
                        <span>
                          Módulo 1: Pre-Production Intelligence Engine (Hooks
                          Predictivos)
                        </span>
                      </h4>
                      <p className="text-[10px] text-muted">
                        Ganchos de alta retención basados en métricas de los
                        primeros 3 segundos en TikTok, Reels y Shorts.
                      </p>
                    </div>
                    <div className="flex items-center gap-1">
                      {SOCIAL_PLATFORMS.map((plat) => (
                        <button
                          key={plat.id}
                          type="button"
                          onClick={() => handleAnalyzeHooks(plat.id)}
                          className={`px-2.5 py-1 rounded text-[10px] font-bold border transition-all cursor-pointer ${
                            targetPlatform === plat.id
                              ? "bg-indigo-600 text-white border-indigo-600"
                              : "bg-glass-bg text-muted border-glass-border hover:text-foreground"
                          }`}
                        >
                          {plat.name} ({plat.avgRetentionTarget})
                        </button>
                      ))}
                    </div>
                  </div>

                  {isLoadingHooks ? (
                    <div className="py-4 flex items-center justify-center gap-2 text-xs text-muted">
                      <FiLoader className="animate-spin" />
                      <span>Calculando hooks predictivos...</span>
                    </div>
                  ) : (
                    <div className="grid grid-cols-1 md:grid-cols-3 gap-2.5">
                      {predictiveHooks.map((hk) => (
                        <div
                          key={hk.id}
                          className="p-3 rounded-lg border border-glass-border bg-bg-card flex flex-col justify-between space-y-2"
                        >
                          <div className="space-y-1.5">
                            <div className="flex items-center justify-between">
                              <span className="text-[10px] font-black text-indigo-400">
                                {hk.framework}
                              </span>
                              <span className="px-1.5 py-0.5 rounded bg-emerald-500/15 text-emerald-500 text-[9px] font-bold">
                                Retención 3s: {hk.retention3s}% • CTR{" "}
                                {hk.estimatedCtr}
                              </span>
                            </div>
                            <p className="text-[11px] font-semibold text-foreground leading-snug">
                              &ldquo;{hk.hookText}&rdquo;
                            </p>
                          </div>
                          <div className="flex flex-col gap-1.5 pt-1">
                            <div className="flex items-center gap-1.5">
                              <button
                                type="button"
                                onClick={() => applyViralHook(hk, false)}
                                className="flex-1 py-1 rounded bg-primary/15 text-primary hover:bg-primary/25 text-[10px] font-bold transition-colors cursor-pointer"
                              >
                                Usar en Guion
                              </button>
                              <button
                                type="button"
                                onClick={() => applyViralHook(hk, true)}
                                className="flex-1 py-1 rounded bg-indigo-600/30 text-indigo-300 hover:bg-indigo-600/50 text-[10px] font-bold transition-colors cursor-pointer"
                              >
                                Armar 3 Escenas
                              </button>
                            </div>
                            <button
                              type="button"
                              onClick={() => handleGenerateTikTokHook(hk)}
                              className="w-full py-1.5 rounded-lg bg-gradient-to-r from-pink-600 to-indigo-600 hover:from-pink-500 hover:to-indigo-500 text-white text-[10px] font-black transition-all shadow flex items-center justify-center gap-1 cursor-pointer"
                            >
                              <FiZap className="w-3 h-3" />
                              <span>🎬 Generar TikTok Ahora (9:16)</span>
                            </button>
                          </div>
                        </div>
                      ))}
                    </div>
                  )}
                </motion.div>
              )}

              {activeV3Module === "ecommerce" && (
                <motion.div
                  initial={{ opacity: 0, height: 0 }}
                  animate={{ opacity: 1, height: "auto" }}
                  exit={{ opacity: 0, height: 0 }}
                  className="border-b border-glass-border bg-bg-card/70 p-4 space-y-3 max-h-[60vh] overflow-y-auto custom-scrollbar"
                >
                  <div>
                    <h4 className="text-xs font-black uppercase text-foreground flex items-center gap-1.5">
                      <FiLink className="text-indigo-500" />
                      <span>
                        Módulo 2: Instant E-Commerce URL-to-Video Pipeline
                      </span>
                    </h4>
                    <p className="text-[10px] text-muted">
                      Pega el link de Shopify, Amazon, Mercado Libre o tu web
                      para extraer imágenes, beneficios, oferta y guion UGC en
                      segundos.
                    </p>
                  </div>

                  <form
                    onSubmit={handleExtractEcommerceUrl}
                    className="flex flex-col sm:flex-row items-stretch sm:items-center gap-2"
                  >
                    <input
                      type="text"
                      value={ecommerceUrl}
                      onChange={(e) => setEcommerceUrl(e.target.value)}
                      placeholder="https://mitienda.myshopify.com/products/... o link de Amazon / Mercado Libre"
                      className="flex-1 px-3 py-2 rounded bg-bg-card border border-glass-border text-xs text-foreground placeholder-muted outline-none focus:border-indigo-500"
                    />
                    <button
                      type="submit"
                      disabled={isExtractingUrl || !ecommerceUrl.trim()}
                      className="px-4 py-2 rounded bg-indigo-600 hover:bg-indigo-700 text-white text-xs font-bold flex items-center justify-center gap-1.5 transition-all disabled:opacity-50 cursor-pointer"
                    >
                      {isExtractingUrl ? (
                        <>
                          <FiLoader className="animate-spin" />
                          <span>Extrayendo producto...</span>
                        </>
                      ) : (
                        <>
                          <FiZap />
                          <span>Extraer URL y Generar Anuncio</span>
                        </>
                      )}
                    </button>
                  </form>

                  {extractedProduct && (
                    <div className="p-2.5 rounded bg-emerald-500/10 border border-emerald-500/25 flex items-center justify-between text-xs">
                      <div className="truncate pr-2">
                        <span className="font-black text-emerald-500 mr-1.5">
                          ✓ Extraído ({extractedProduct.marketplace}):
                        </span>
                        <span className="font-bold text-foreground">
                          {extractedProduct.title}
                        </span>
                        {extractedProduct.price && (
                          <span className="ml-2 px-1.5 py-0.5 rounded bg-emerald-500 text-white text-[10px] font-bold">
                            {extractedProduct.price}
                          </span>
                        )}
                      </div>
                      <span className="text-[10px] text-emerald-400 font-semibold whitespace-nowrap">
                        Guion e imágenes cargados
                      </span>
                    </div>
                  )}
                </motion.div>
              )}

              {activeV3Module === "timeline" && (
                <motion.div
                  initial={{ opacity: 0, height: 0 }}
                  animate={{ opacity: 1, height: "auto" }}
                  exit={{ opacity: 0, height: 0 }}
                  className="border-b border-glass-border bg-bg-card/70 p-4 space-y-3 max-h-[60vh] overflow-y-auto custom-scrollbar"
                >
                  <div className="flex items-center justify-between">
                    <div>
                      <h4 className="text-xs font-black uppercase text-foreground flex items-center gap-1.5">
                        <FiLayers className="text-indigo-500" />
                        <span>
                          Módulo 3: Text-Based Hybrid Timeline & Capas Gráficas
                        </span>
                      </h4>
                      <p className="text-[10px] text-muted">
                        Superposición multicapa en tiempo real (Subtítulos
                        dinámicos, Lower-Thirds, Badge de oferta y transiciones
                        por corte).
                      </p>
                    </div>
                    <button
                      type="button"
                      onClick={() => {
                        setVideoMode("long");
                        setLongSubMode("scenes");
                      }}
                      className="px-2.5 py-1 rounded bg-indigo-600/15 text-indigo-400 border border-indigo-500/30 text-[10px] font-bold cursor-pointer"
                    >
                      Abrir Cortes por Escena
                    </button>
                  </div>

                  <div className="grid grid-cols-1 md:grid-cols-3 gap-2">
                    <input
                      type="text"
                      value={overlaySubtitle}
                      onChange={(e) => setOverlaySubtitle(e.target.value)}
                      placeholder="Subtítulo Dinámico Central (ej: ¡30% OFF Solo Hoy!)"
                      className="px-3 py-1.5 rounded bg-bg-card border border-glass-border text-xs text-foreground placeholder-muted outline-none focus:border-indigo-500"
                    />
                    <input
                      type="text"
                      value={overlayLowerThird}
                      onChange={(e) => setOverlayLowerThird(e.target.value)}
                      placeholder="Lower-Third Inferior (ej: Sofía Morales • Especialista)"
                      className="px-3 py-1.5 rounded bg-bg-card border border-glass-border text-xs text-foreground placeholder-muted outline-none focus:border-indigo-500"
                    />
                    <input
                      type="text"
                      value={overlayCtaBadge}
                      onChange={(e) => setOverlayCtaBadge(e.target.value)}
                      placeholder="Badge Superior (ej: ENVÍO GRATIS • LINK EN BIO)"
                      className="px-3 py-1.5 rounded bg-bg-card border border-glass-border text-xs text-foreground placeholder-muted outline-none focus:border-indigo-500"
                    />
                  </div>
                </motion.div>
              )}

              {activeV3Module === "consistency" && (
                <motion.div
                  initial={{ opacity: 0, height: 0 }}
                  animate={{ opacity: 1, height: "auto" }}
                  exit={{ opacity: 0, height: 0 }}
                  className="border-b border-glass-border bg-bg-card/70 p-4 space-y-3 max-h-[60vh] overflow-y-auto custom-scrollbar"
                >
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div>
                      <h4 className="text-xs font-black uppercase text-foreground flex items-center gap-1.5">
                        <FiCpu className="text-indigo-500" />
                        <span>
                          Módulo 4: Advanced Character Consistency (UCID) &
                          Micro-Expression Engine
                        </span>
                      </h4>
                      <p className="text-[10px] text-muted">
                        Persistencia de rasgos faciales, vestimenta e
                        iluminación entre escenas con sincronización emocional y
                        micro-gestos orgánicos.
                      </p>
                    </div>
                    <label className="flex items-center gap-1.5 text-xs font-bold text-emerald-500 cursor-pointer">
                      <input
                        type="checkbox"
                        checked={ucidLockEnabled}
                        onChange={(e) => setUcidLockEnabled(e.target.checked)}
                        className="rounded accent-emerald-500"
                      />
                      <span>Activar Candado Universal ({ucidCode})</span>
                    </label>
                  </div>

                  <div className="grid grid-cols-1 md:grid-cols-3 gap-2.5">
                    <div className="space-y-1">
                      <label className="text-[10px] font-bold text-muted uppercase">
                        Universal Character ID (UCID)
                      </label>
                      <input
                        type="text"
                        value={ucidCode}
                        onChange={(e) => setUcidCode(e.target.value)}
                        className="w-full px-2.5 py-1.5 rounded bg-bg-card border border-glass-border text-xs font-bold text-foreground outline-none"
                      />
                    </div>

                    <div className="space-y-1">
                      <label className="text-[10px] font-bold text-muted uppercase">
                        Sincronización Emocional
                      </label>
                      <select
                        value={emotionId}
                        onChange={(e) => setEmotionId(e.target.value)}
                        className="w-full px-2.5 py-1.5 rounded bg-bg-card border border-glass-border text-xs font-bold text-foreground outline-none"
                      >
                        {EMOTION_PROFILES.map((em) => (
                          <option key={em.id} value={em.id}>
                            {em.label}
                          </option>
                        ))}
                      </select>
                    </div>

                    <div className="space-y-1">
                      <label className="text-[10px] font-bold text-muted uppercase">
                        Sintetizador de Audio Comercial & Sincronía
                      </label>
                      <select
                        value={voiceProfileId}
                        onChange={(e) => setVoiceProfileId(e.target.value)}
                        className="w-full px-2.5 py-1.5 rounded bg-bg-card border border-glass-border text-xs font-bold text-foreground outline-none"
                      >
                        {COMMERCIAL_VOICE_PROFILES.map((vp) => (
                          <option key={vp.id} value={vp.id}>
                            {vp.label}
                          </option>
                        ))}
                      </select>
                      <div className="flex items-center gap-3 pt-1">
                        <label className="flex items-center gap-1 text-[10px] font-semibold text-foreground cursor-pointer">
                          <input
                            type="checkbox"
                            checked={wardrobeLock}
                            onChange={(e) => setWardrobeLock(e.target.checked)}
                            className="rounded accent-indigo-500"
                          />
                          <span>Fijar Vestimenta</span>
                        </label>
                        <label className="flex items-center gap-1 text-[10px] font-semibold text-foreground cursor-pointer">
                          <input
                            type="checkbox"
                            checked={lightingLock}
                            onChange={(e) => setLightingLock(e.target.checked)}
                            className="rounded accent-indigo-500"
                          />
                          <span>Fijar Luz 5600K</span>
                        </label>
                      </div>
                    </div>
                  </div>

                  <div className="flex flex-wrap items-center gap-1.5 pt-1">
                    <span className="text-[10px] font-bold text-muted mr-1">
                      Micro-gestos orgánicos:
                    </span>
                    {MICRO_EXPRESSIONS.map((me) => {
                      const active = microExpressionIds.includes(me.id);
                      return (
                        <button
                          key={me.id}
                          type="button"
                          onClick={() => toggleMicroExpression(me.id)}
                          className={`px-2 py-0.5 rounded-full text-[10px] font-bold border transition-all cursor-pointer ${
                            active
                              ? "bg-indigo-600/20 text-indigo-400 border-indigo-500/40"
                              : "bg-glass-bg text-muted border-glass-border"
                          }`}
                        >
                          {active ? "✓ " : "+ "}
                          {me.label}
                        </button>
                      );
                    })}
                  </div>
                </motion.div>
              )}

              {activeV3Module === "youtube-longform" && (
                <motion.div
                  initial={{ opacity: 0, height: 0 }}
                  animate={{ opacity: 1, height: "auto" }}
                  exit={{ opacity: 0, height: 0 }}
                  className="border-b border-[#8B5CF6]/40 bg-bg-card/95 p-4 space-y-3 max-h-[75vh] overflow-y-auto custom-scrollbar"
                >
                  <div className="flex flex-wrap items-center justify-between gap-2 pb-1 border-b border-glass-border/60">
                    <div>
                      <h4 className="text-xs font-black uppercase text-foreground flex items-center gap-1.5">
                        <span className="w-2.5 h-2.5 rounded-full bg-[#8B5CF6] ring-2 ring-white inline-block" />
                        <span>
                          Pipeline Universal YouTube Formato Largo (4 Capítulos × 5 Min = 20:00)
                        </span>
                      </h4>
                      <p className="text-[10px] text-muted">
                        B-Roll cada {YOUTUBE_LONGFORM_CONFIG.bRollIntervalSeconds}s (48 cortes totales) • Identidad <span className="font-bold text-[#8B5CF6]">#8B5CF6</span> y <span className="font-bold text-foreground">#FFFFFF</span> • Marcas de tiempo SEO automáticas.
                      </p>
                    </div>
                    <div className="flex items-center gap-1.5">
                      <span className="px-2 py-0.5 rounded bg-[#8B5CF6] text-white text-[9px] font-black uppercase tracking-wider">
                        #8B5CF6 + #FFFFFF
                      </span>
                      <span className="px-2 py-0.5 rounded bg-emerald-500/15 text-emerald-500 border border-emerald-500/30 text-[9px] font-black uppercase">
                        48 B-Rolls
                      </span>
                    </div>
                  </div>

                  {/* Topic Input & Action Bar */}
                  <div className="flex flex-col md:flex-row items-stretch md:items-center gap-2">
                    <input
                      type="text"
                      value={ytTopic}
                      onChange={(e) => {
                        setYtTopic(e.target.value);
                        handleGenerateYouTubeBlueprint(e.target.value);
                      }}
                      placeholder="Tema del video de YouTube (ej: Cómo automatizar ventas con IA en 2026)..."
                      className="flex-1 px-3 py-2 rounded-lg bg-bg-card border border-[#8B5CF6]/50 text-xs font-semibold text-foreground placeholder-muted outline-none focus:border-[#8B5CF6]"
                    />
                    <div className="flex flex-wrap items-center gap-2 shrink-0">
                      <button
                        type="button"
                        onClick={() => handleGenerateYouTubeBlueprint(ytTopic)}
                        className="px-3 py-2 rounded-lg bg-[#8B5CF6]/15 hover:bg-[#8B5CF6]/25 border border-[#8B5CF6]/40 text-[#8B5CF6] text-xs font-black whitespace-nowrap cursor-pointer transition-all"
                      >
                        🔄 4 Capítulos
                      </button>
                      <button
                        type="button"
                        onClick={handleGenerateYouTubeChapter}
                        className="px-3.5 py-2 rounded-lg bg-[#8B5CF6] hover:bg-[#7C3AED] text-white text-xs font-black whitespace-nowrap cursor-pointer transition-all shadow-md flex items-center gap-1.5"
                      >
                        <span>🎬 Generar Cap. {selectedYtChapter} (16:9)</span>
                      </button>
                      <button
                        type="button"
                        onClick={handleApplyYouTubeFullAndClose}
                        className="px-3 py-2 rounded-lg bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-black whitespace-nowrap cursor-pointer transition-all shadow-md flex items-center gap-1.5"
                      >
                        <span>🚀 Preparar Todo (16:9)</span>
                      </button>
                    </div>
                  </div>

                  {/* 4 Chapters Modular Grid */}
                  {ytBlueprint && (
                    <div className="space-y-3">
                      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-2">
                        {ytBlueprint.chapters.map((ch) => {
                          const isSelected = selectedYtChapter === ch.chapterNumber;
                          return (
                            <div
                              key={ch.chapterNumber}
                              onClick={() => setSelectedYtChapter(ch.chapterNumber)}
                              className={`p-2.5 rounded-xl border transition-all cursor-pointer flex flex-col justify-between space-y-2 ${
                                isSelected
                                  ? "border-[#8B5CF6] bg-[#8B5CF6]/10 ring-1 ring-[#8B5CF6]"
                                  : "border-glass-border bg-bg-card hover:border-[#8B5CF6]/40"
                              }`}
                            >
                              <div className="space-y-1">
                                <div className="flex items-center justify-between">
                                  <span className="px-1.5 py-0.5 rounded bg-[#8B5CF6] text-white text-[9px] font-black">
                                    CAPÍTULO {ch.chapterNumber} (5 MIN)
                                  </span>
                                  <span className="text-[10px] font-mono font-bold text-[#8B5CF6]">
                                    {ch.startTimestamp} - {ch.endTimestamp}
                                  </span>
                                </div>
                                <p className="text-[11px] font-bold text-foreground line-clamp-2 leading-snug">
                                  {ch.title}
                                </p>
                                <p className="text-[9px] text-muted line-clamp-2">
                                  {ch.objective}
                                </p>
                              </div>
                              <div className="pt-1 border-t border-glass-border/60 flex items-center justify-between text-[9px] font-bold">
                                <span className="text-[#8B5CF6]">
                                  🎬 {ch.bRollCount} B-Rolls (cada 25s)
                                </span>
                                <span className="text-muted">
                                  Ver matriz →
                                </span>
                              </div>
                            </div>
                          );
                        })}
                      </div>

                      {/* Selected Chapter B-Roll Matrix (Every 25s) & Metadata Export */}
                      {(() => {
                        const activeCh =
                          ytBlueprint.chapters.find(
                            (c) => c.chapterNumber === selectedYtChapter
                          ) || ytBlueprint.chapters[0];
                        return (
                          <div className="grid grid-cols-1 lg:grid-cols-2 gap-2.5">
                            {/* B-Roll Every 25s Inspector */}
                            <div className="p-3 rounded-xl border border-glass-border bg-bg-card space-y-2 flex flex-col">
                              <div className="flex items-center justify-between">
                                <span className="text-[10px] font-black uppercase text-[#8B5CF6]">
                                  Matriz B-Roll Cada 25s • Cap. {activeCh.chapterNumber} ({activeCh.startTimestamp} - {activeCh.endTimestamp})
                                </span>
                                <span className="text-[9px] font-bold text-muted">
                                  Tonos #8B5CF6 & #FFFFFF
                                </span>
                              </div>
                              <div className="max-h-48 overflow-y-auto space-y-1 pr-1 custom-scrollbar">
                                {activeCh.bRollCues.map((cue) => (
                                  <div
                                    key={cue.cueNumber}
                                    className="flex items-start gap-2 text-[10px] p-1.5 rounded bg-glass-bg border border-glass-border/60"
                                  >
                                    <span className="px-1.5 py-0.5 rounded bg-[#8B5CF6] text-white font-mono font-bold text-[9px] flex-shrink-0">
                                      {cue.timestamp}
                                    </span>
                                    <span className="text-foreground font-medium leading-tight">
                                      <strong className="text-[#8B5CF6]">
                                        B-Roll #{cue.cueNumber} (+{cue.relativeSecond}s):
                                      </strong>{" "}
                                      {cue.visualDirection}
                                    </span>
                                  </div>
                                ))}
                              </div>
                            </div>

                            {/* Automatic Timestamps & Metadata Exporter */}
                            <div className="p-3 rounded-xl border border-glass-border bg-bg-card flex flex-col justify-between space-y-2">
                              <div className="space-y-1.5">
                                <div className="flex items-center justify-between">
                                  <span className="text-[10px] font-black uppercase text-foreground">
                                    ⏱️ Metadatos + Timestamps
                                  </span>
                                  <div className="flex items-center gap-1.5">
                                    <button
                                      type="button"
                                      onClick={handleCopyYouTubeMetadata}
                                      className="px-2.5 py-1 rounded bg-[#8B5CF6] hover:bg-[#7C3AED] text-white text-[10px] font-bold cursor-pointer transition-all"
                                    >
                                      {copiedYtMeta
                                        ? "✓ ¡Copiado!"
                                        : "📋 Copiar"}
                                    </button>
                                    <button
                                      type="button"
                                      onClick={handleDownloadYouTubeMetadata}
                                      className="px-2 py-1 rounded bg-glass-bg hover:bg-white/10 border border-glass-border text-foreground text-[10px] font-bold cursor-pointer"
                                    >
                                      ⬇️ JSON
                                    </button>
                                  </div>
                                </div>
                                <pre className="p-2 rounded bg-glass-bg border border-glass-border text-[10px] font-mono text-secondary-text whitespace-pre-wrap max-h-40 overflow-y-auto custom-scrollbar">
                                  {ytBlueprint.seoMetadata.description}
                                </pre>
                              </div>
                              <p className="text-[9px] text-muted">
                                Incluye: Título SEO, Capítulos (00:00, 05:00, 10:00, 15:00) y prompt miniatura en <span className="text-[#8B5CF6] font-bold">#8B5CF6</span> y <span className="font-bold text-foreground">#FFFFFF</span>.
                              </p>
                            </div>
                          </div>
                        );
                      })()}
                    </div>
                  )}
                </motion.div>
              )}
            </AnimatePresence>

            {/* AI Influencer & Promotion Studio Panel (15 Influencers • Minimal Config) */}
            <AnimatePresence>
              {isInfluencerMode && (
                <motion.div
                  initial={{ opacity: 0, height: 0 }}
                  animate={{ opacity: 1, height: "auto" }}
                  exit={{ opacity: 0, height: 0 }}
                  className="border-b border-glass-border bg-bg-card/50 p-4 space-y-3 max-h-[60vh] overflow-y-auto custom-scrollbar"
                >
                  {/* Selector Principal de Estilo de Video: 🎭 Con Avatar / Rostro vs 🌌 Ambientes Cinemáticos (Estilo Gemini) */}
                  <div className="p-3 rounded-2xl bg-gradient-to-r from-bg-card via-[#8B5CF6]/15 to-bg-card border border-glass-border shadow-sm mb-3">
                    <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                      <div>
                        <div className="flex items-center gap-2">
                          <span className="w-2.5 h-2.5 rounded-full bg-[#8B5CF6] animate-pulse" />
                          <span className="text-xs font-black text-foreground uppercase tracking-wider">
                            Estilo de Producción
                          </span>
                        </div>
                        <p className="text-[11px] text-muted mt-0.5">
                          {creationStyleMode === "avatar"
                            ? "Videos con influencers IA y presentadores hablando a cámara."
                            : "Mundos, paisajes, tomas de producto B-Roll y escenas de película sin rostro (Estilo Gemini & Veo 3.1)."}
                        </p>
                      </div>

                      <div className="flex items-center gap-1.5 bg-solid-bg/90 p-1 rounded-full border border-glass-border">
                        <button
                          type="button"
                          onClick={() => setCreationStyleMode("avatar")}
                          className={`flex items-center gap-1.5 px-3.5 py-1.5 rounded-full text-xs font-black transition-all cursor-pointer ${
                            creationStyleMode === "avatar"
                              ? "bg-emerald-500 text-white shadow-md ring-2 ring-emerald-400/30"
                              : "text-muted hover:text-foreground"
                          }`}
                        >
                          <span>🎭 Con Rostro (UGC)</span>
                        </button>
                        <button
                          type="button"
                          onClick={() => {
                            setCreationStyleMode("cinematic");
                            if (selectedModel.id === "seedance-2") {
                              const veo = MODELS.find((m) => m.id === "veo-3-1") || MODELS[0];
                              setSelectedModel(veo);
                              toast.success("🌌 Modelo Veo 3.1 seleccionado para ambientes cinemáticos");
                            }
                          }}
                          className={`flex items-center gap-1.5 px-3.5 py-1.5 rounded-full text-xs font-black transition-all cursor-pointer ${
                            creationStyleMode === "cinematic"
                              ? "bg-gradient-to-r from-[#8B5CF6] to-indigo-600 text-white shadow-md ring-2 ring-[#8B5CF6]/40 shadow-[#8B5CF6]/30"
                              : "text-muted hover:text-foreground"
                          }`}
                        >
                          <span>🌌 Ambientes (Estilo Gemini)</span>
                          <span className="text-[9px] px-1.5 py-0.5 rounded-full bg-white/20 font-bold uppercase tracking-wider">Sin Rostro</span>
                        </button>
                      </div>
                    </div>
                  </div>

                  {creationStyleMode === "cinematic" ? (
                    <div className="space-y-4 pt-1">
                      {/* 1. Selector de Temática / Ambientación */}
                      <div className="space-y-2">
                        <div className="flex items-center justify-between">
                          <span className="text-xs font-black uppercase tracking-wider text-foreground flex items-center gap-1.5">
                            <span>🌌 1. Elige la Temática de Ambientación ({CINEMATIC_THEMES.length} Entornos):</span>
                          </span>
                          <span className="text-[10px] font-bold text-[#8B5CF6]">
                            Sin Rostro • Fotorrealismo 4K
                          </span>
                        </div>

                        <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5">
                          {CINEMATIC_THEMES.map((theme) => {
                            const isSelected = selectedCinematicThemeId === theme.id;
                            return (
                              <button
                                key={theme.id}
                                type="button"
                                onClick={() => {
                                  setSelectedCinematicThemeId(theme.id);
                                  if (!cinematicUserIdea) {
                                    setCinematicUserIdea(theme.recommendedIdeas[0]);
                                  }
                                }}
                                className={`relative flex flex-col p-2.5 rounded-xl border text-left transition-all cursor-pointer overflow-hidden group ${
                                  isSelected
                                    ? "border-[#8B5CF6] bg-[#8B5CF6]/15 ring-2 ring-[#8B5CF6]/50 shadow-lg shadow-[#8B5CF6]/20"
                                    : "border-glass-border bg-bg-card/70 hover:border-white/30 hover:bg-bg-card"
                                }`}
                              >
                                {theme.previewImage && (
                                  <div className="relative w-full h-16 rounded-lg overflow-hidden mb-2">
                                    <img
                                      src={theme.previewImage}
                                      alt={theme.name}
                                      className="w-full h-full object-cover transition-transform duration-500 group-hover:scale-105"
                                    />
                                    <div className="absolute inset-0 bg-gradient-to-t from-black/80 via-black/20 to-transparent" />
                                    <span className="absolute top-1 left-1 px-1.5 py-0.5 rounded-full bg-black/70 backdrop-blur-md text-[8px] font-black text-white">
                                      {theme.badge}
                                    </span>
                                    <span className="absolute bottom-1 right-1 text-base">
                                      {theme.emoji}
                                    </span>
                                  </div>
                                )}
                                <span className="text-xs font-bold text-foreground leading-snug line-clamp-1">
                                  {theme.name}
                                </span>
                                <span className="text-[10px] text-muted line-clamp-2 mt-0.5 leading-tight">
                                  {theme.description}
                                </span>
                              </button>
                            );
                          })}
                        </div>
                      </div>

                      {/* 2. Selector de Movimiento de Cámara Cinemática */}
                      <div className="space-y-2 pt-2 border-t border-glass-border/60">
                        <span className="text-xs font-black uppercase tracking-wider text-foreground flex items-center gap-1.5">
                          <span>🎥 2. Efecto de Cámara Cinemática:</span>
                        </span>
                        <div className="flex flex-wrap gap-1.5">
                          {CINEMATIC_CAMERA_EFFECTS.map((cam) => {
                            const isSelected = selectedCinematicCameraId === cam.id;
                            return (
                              <button
                                key={cam.id}
                                type="button"
                                onClick={() => setSelectedCinematicCameraId(cam.id)}
                                className={`flex items-center gap-1.5 px-3 py-1.5 rounded-full text-xs font-bold transition-all cursor-pointer ${
                                  isSelected
                                    ? "bg-gradient-to-r from-[#8B5CF6] to-indigo-600 text-white shadow-sm ring-1 ring-white/40"
                                    : "bg-glass-bg text-secondary-text hover:text-foreground border border-glass-border hover:bg-white/5"
                                }`}
                              >
                                <span>{cam.icon}</span>
                                <span>{cam.shortLabel}</span>
                              </button>
                            );
                          })}
                        </div>
                      </div>

                      {/* 3. Selector de Iluminación & Atmósfera */}
                      <div className="space-y-2 pt-2 border-t border-glass-border/60">
                        <span className="text-xs font-black uppercase tracking-wider text-foreground flex items-center gap-1.5">
                          <span>💡 3. Iluminación & Atmósfera Visual:</span>
                        </span>
                        <div className="flex flex-wrap gap-1.5">
                          {CINEMATIC_LIGHTING_STYLES.map((light) => {
                            const isSelected = selectedCinematicLightingId === light.id;
                            return (
                              <button
                                key={light.id}
                                type="button"
                                onClick={() => setSelectedCinematicLightingId(light.id)}
                                className={`flex items-center gap-1.5 px-3 py-1.5 rounded-full text-xs font-bold transition-all cursor-pointer ${
                                  isSelected
                                    ? "bg-amber-500/20 text-amber-300 border border-amber-400 ring-1 ring-amber-400/50"
                                    : "bg-glass-bg text-secondary-text hover:text-foreground border border-glass-border hover:bg-white/5"
                                }`}
                              >
                                <span>{light.shortLabel}</span>
                              </button>
                            );
                          })}
                        </div>
                      </div>

                      {/* 4. Plantillas de Ideas de 1 Clic para esta temática */}
                      {(() => {
                        const currentTheme =
                          CINEMATIC_THEMES.find((t) => t.id === selectedCinematicThemeId) ||
                          CINEMATIC_THEMES[0];
                        return (
                          <div className="space-y-2 pt-2 border-t border-glass-border/60">
                            <span className="text-[11px] font-bold text-muted flex items-center gap-1">
                              <span>⚡ Ideas Rápidas para {currentTheme.name}:</span>
                            </span>
                            <div className="flex flex-wrap gap-1.5">
                              {currentTheme.recommendedIdeas.map((idea, idx) => (
                                <button
                                  key={idx}
                                  type="button"
                                  onClick={() => setCinematicUserIdea(idea)}
                                  className="px-2.5 py-1 rounded-lg bg-glass-bg hover:bg-[#8B5CF6]/20 border border-glass-border text-left text-[11px] text-secondary-text hover:text-white transition-all cursor-pointer"
                                >
                                  💡 &quot;{idea}&quot;
                                </button>
                              ))}
                            </div>
                          </div>
                        );
                      })()}

                      {/* 5. Campo de Idea o Producto Personalizado */}
                      <div className="space-y-1.5 pt-2 border-t border-glass-border/60">
                        <div className="flex items-center justify-between">
                          <label className="text-xs font-bold text-foreground">
                            ✍️ Describe lo que quieres ver en la escena (o usa una idea rápida arriba):
                          </label>
                          {cinematicUserIdea && (
                            <button
                              type="button"
                              onClick={() => setCinematicUserIdea("")}
                              className="text-[10px] text-muted hover:text-rose-400 cursor-pointer"
                            >
                              Limpiar
                            </button>
                          )}
                        </div>
                        <textarea
                          value={cinematicUserIdea}
                          onChange={(e) => setCinematicUserIdea(e.target.value)}
                          rows={2}
                          placeholder="Ej: Un frasco de perfume de cristal sobre pedestal de piedra negra con agua ondulando suavemente al atardecer..."
                          className="w-full px-3 py-2 rounded-xl bg-solid-bg/80 border border-glass-border text-xs text-foreground placeholder-muted outline-none focus:border-[#8B5CF6] transition-all resize-none"
                        />
                      </div>

                      {/* 6. Vista Previa en Vivo del Prompt Cinemático Optimizado */}
                      <div className="p-3 rounded-xl bg-solid-bg/90 border border-[#8B5CF6]/30 space-y-1.5">
                        <div className="flex items-center justify-between">
                          <span className="text-[10px] font-black uppercase text-[#8B5CF6] tracking-wider flex items-center gap-1">
                            <span>🎬 Prompt Cinemático Maestro (Optimizado para Veo 3.1 & Grok)</span>
                          </span>
                          <span className="text-[9px] px-2 py-0.5 rounded bg-emerald-500/20 text-emerald-400 font-bold">
                            4K • 35mm • 0 Rostros
                          </span>
                        </div>
                        <p className="text-[11px] text-secondary-text font-mono leading-relaxed line-clamp-3">
                          {buildCinematicPrompt({
                            themeId: selectedCinematicThemeId,
                            cameraEffectId: selectedCinematicCameraId,
                            lightingStyleId: selectedCinematicLightingId,
                            userIdea: cinematicUserIdea,
                            aspectRatio: modelSettings?.aspect_ratio || "9:16",
                            resolution: modelSettings?.resolution || "720p",
                          })}
                        </p>
                      </div>
                    </div>
                  ) : (
                    <>
                  {/* Selector Principal de Modo Avatar: (1) Stock/Estudio vs (2) Gemelo Digital */}
                  <div className="flex flex-wrap items-center justify-between gap-2 pb-2 border-b border-glass-border/60">
                    <div className="flex flex-wrap items-center gap-1.5 w-full sm:w-auto">
                      <span className="text-[10px] font-black uppercase tracking-wider text-muted mr-1">
                        Avatar:
                      </span>
                      <button
                        type="button"
                        onClick={() => setAvatarSourceType("stock")}
                        className={`flex items-center gap-1.5 px-3 py-1.5 rounded-full text-xs font-bold transition-all cursor-pointer ${
                          avatarSourceType === "stock"
                            ? "bg-emerald-500 text-white shadow-sm ring-2 ring-emerald-400/40"
                            : "bg-glass-bg text-secondary-text hover:text-foreground border border-glass-border"
                        }`}
                      >
                        <span className="hidden sm:inline">🎭 1. Avatares de Stock & Vestuario ({AI_INFLUENCERS.length} Modelos)</span>
                        <span className="sm:hidden">🎭 1. Avatares Stock ({AI_INFLUENCERS.length})</span>
                      </button>
                      <button
                        type="button"
                        onClick={() => setAvatarSourceType("digital-twin")}
                        className={`flex items-center gap-1.5 px-3 py-1.5 rounded-full text-xs font-bold transition-all cursor-pointer ${
                          avatarSourceType === "digital-twin"
                            ? "bg-[#8B5CF6] text-white shadow-sm ring-2 ring-white/40 shadow-[#8B5CF6]/30"
                            : "bg-[#8B5CF6]/15 text-[#8B5CF6] border border-[#8B5CF6]/40 hover:bg-[#8B5CF6]/25"
                        }`}
                      >
                        <span className="hidden sm:inline">🧬 2. Subir Gemelo Digital / Custom Avatar (Clonación 2-5m)</span>
                        <span className="sm:hidden">🧬 2. Gemelo Digital</span>
                      </button>
                    </div>

                    <span className="hidden sm:inline-block text-[9px] font-bold text-muted">
                      {avatarSourceType === "stock"
                        ? "15 modelos profesionales preconfigurados"
                        : "Video 2 a 5 min • Clonación rostro y voz"}
                    </span>
                  </div>

                  {avatarSourceType === "digital-twin" ? (
                    /* Módulo 2: Subir Gemelo Digital / Custom Avatar (Video 2-5m • #8B5CF6) */
                    <div className="p-3.5 rounded-xl bg-[#8B5CF6]/10 border border-[#8B5CF6]/40 space-y-3">
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <div>
                          <div className="flex items-center gap-2">
                            <span className="w-2.5 h-2.5 rounded-full bg-[#8B5CF6] ring-2 ring-white" />
                            <h4 className="text-xs font-black uppercase text-foreground">
                              Subir Gemelo Digital / Custom Avatar (Video 2 a 5 Minutos • Identidad #8B5CF6)
                            </h4>
                          </div>
                          <p className="text-[10px] text-muted mt-0.5">
                            Sube un video de entrenamiento (2 a 5 min) para procesar la clonación del rostro y voz con armonía visual en tonos #8B5CF6 y blanco.
                          </p>
                        </div>
                        <span className="px-2.5 py-0.5 rounded bg-[#8B5CF6] text-white text-[9px] font-black uppercase">
                          Calibrado #8B5CF6 + #FFFFFF
                        </span>
                      </div>

                      <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-4 gap-2.5">
                        <div>
                          <label className="text-[10px] font-bold uppercase text-muted block mb-1">
                            Nombre del Gemelo Digital
                          </label>
                          <input
                            type="text"
                            value={twinName}
                            onChange={(e) => setTwinName(e.target.value)}
                            placeholder="Ej: Mi Gemelo IA (Carlos)"
                            className="w-full px-2.5 py-1.5 rounded bg-bg-card border border-glass-border text-xs font-semibold text-foreground outline-none focus:border-[#8B5CF6]"
                          />
                        </div>

                        <div>
                          <label className="text-[10px] font-bold uppercase text-muted block mb-1">
                            Código UCID
                          </label>
                          <input
                            type="text"
                            value={twinUcid}
                            onChange={(e) => setTwinUcid(e.target.value)}
                            placeholder="UCID-TWIN-01"
                            className="w-full px-2.5 py-1.5 rounded bg-bg-card border border-glass-border text-xs font-mono font-bold text-[#8B5CF6] outline-none"
                          />
                        </div>

                        <div>
                          <label className="text-[10px] font-bold uppercase text-muted block mb-1">
                            Idioma & Voz de Clonación
                          </label>
                          <select
                            value={twinVoiceLanguageId}
                            onChange={(e) => setTwinVoiceLanguageId(e.target.value)}
                            className="w-full px-2.5 py-1.5 rounded bg-bg-card border border-glass-border text-xs font-bold text-foreground outline-none"
                          >
                            {INFLUENCER_LANGUAGES.map((l) => (
                              <option key={l.id} value={l.id}>
                                {l.label}
                              </option>
                            ))}
                          </select>
                        </div>

                        <div>
                          <label className="text-[10px] font-bold uppercase text-muted block mb-1">
                            Duración Calibrada: {twinVideoDurationMinutes} min
                          </label>
                          <input
                            type="range"
                            min={2.0}
                            max={5.0}
                            step={0.5}
                            value={twinVideoDurationMinutes}
                            onChange={(e) => setTwinVideoDurationMinutes(parseFloat(e.target.value))}
                            className="w-full h-1.5 bg-slate-200 rounded-full appearance-none cursor-pointer accent-[#8B5CF6] mt-2"
                          />
                        </div>
                      </div>

                      {/* File Upload Buttons */}
                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                        <div className="p-3 rounded-lg bg-bg-card border border-dashed border-[#8B5CF6]/50 flex items-center justify-between gap-2">
                          <div className="min-w-0">
                            <div className="text-[11px] font-bold text-foreground flex items-center gap-1.5 truncate">
                              <FiVideo className="text-[#8B5CF6] shrink-0" />
                              <span className="truncate">
                                {twinVideoFileName || "Video de Entrenamiento (2 a 5 min)"}
                              </span>
                            </div>
                            <p className="text-[9px] text-muted mt-0.5">
                              MP4, MOV o WEBM hablando frente a cámara.
                            </p>
                          </div>
                          <input
                            type="file"
                            ref={twinVideoInputRef}
                            onChange={handleTwinVideoUpload}
                            accept="video/*"
                            className="hidden"
                          />
                          <button
                            type="button"
                            onClick={() => twinVideoInputRef.current?.click()}
                            disabled={isUploadingTwinMedia}
                            className="px-3 py-1.5 rounded bg-[#8B5CF6] hover:bg-[#7C3AED] text-white text-xs font-bold whitespace-nowrap cursor-pointer transition-all"
                          >
                            {isUploadingTwinMedia ? "Cargando..." : "Subir Video"}
                          </button>
                        </div>

                        <div className="p-3 rounded-lg bg-bg-card border border-dashed border-emerald-500/50 flex items-center justify-between gap-2">
                          <div className="flex items-center gap-2 min-w-0">
                            {twinFaceImageUrl ? (
                              <img
                                src={twinFaceImageUrl}
                                alt="Face frame"
                                className="w-8 h-8 rounded-full object-cover border border-emerald-500 shrink-0"
                              />
                            ) : (
                              <FiImage className="text-emerald-500 text-lg shrink-0" />
                            )}
                            <div className="min-w-0">
                              <div className="text-[11px] font-bold text-foreground truncate">
                                Fotograma Facial (@image1)
                              </div>
                              <p className="text-[9px] text-muted truncate">
                                {twinFaceImageUrl ? "Fotograma fijado" : "Sube una foto clara de rostro"}
                              </p>
                            </div>
                          </div>
                          <input
                            type="file"
                            ref={twinFaceInputRef}
                            onChange={handleTwinFaceUpload}
                            accept="image/*"
                            className="hidden"
                          />
                          <button
                            type="button"
                            onClick={() => twinFaceInputRef.current?.click()}
                            disabled={isUploadingTwinMedia}
                            className="px-3 py-1.5 rounded bg-emerald-500 hover:bg-emerald-600 text-white text-xs font-bold whitespace-nowrap cursor-pointer transition-all"
                          >
                            Subir Rostro
                          </button>
                        </div>
                      </div>

                      {/* Action Button without biometric checkbox block */}
                      <div className="flex flex-col sm:flex-row items-center justify-between gap-3 pt-2 border-t border-[#8B5CF6]/30">
                        <div className="text-[10px] text-muted">
                          Identidad visual en tonos <strong className="text-[#8B5CF6]">#8B5CF6</strong> y <strong className="text-foreground">#FFFFFF</strong> activa para todos los escenarios.
                        </div>
                        <button
                          type="button"
                          onClick={handleCloneAndActivateDigitalTwin}
                          disabled={isProcessingTwin}
                          className="px-5 py-2.5 rounded-xl bg-[#8B5CF6] hover:bg-[#7C3AED] text-white text-xs font-black flex items-center gap-2 transition-all cursor-pointer shadow-lg shadow-[#8B5CF6]/25 whitespace-nowrap"
                        >
                          {isProcessingTwin ? (
                            <>
                              <FiLoader className="animate-spin" size={13} />
                              <span>Procesando Clonación...</span>
                            </>
                          ) : (
                            <>
                              <FiCheck size={14} />
                              <span>🧬 Procesar y Activar Gemelo Digital</span>
                            </>
                          )}
                        </button>
                      </div>
                    </div>
                  ) : null}

                  {/* Row 1: 15 AI Influencers Roster */}
                  <div className="space-y-1.5">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <div className="flex items-center gap-2">
                        <span className="text-[11px] font-black uppercase tracking-wider text-muted">
                          1. Catálogo de {AI_INFLUENCERS.length} Influencers IA
                          (Configuración Mínima 1-Click):
                        </span>
                        <span className="px-2 py-0.5 rounded bg-emerald-500/15 text-emerald-500 text-[9px] font-black uppercase">
                          Preset #{selectedInfluencer?.number || 1} •{" "}
                          {selectedInfluencer?.ucid || "UCID-01"}
                        </span>
                      </div>

                      <div className="flex items-center gap-3">
                        <label className="flex items-center gap-1.5 text-[11px] font-semibold text-secondary-text cursor-pointer">
                          <input
                            type="checkbox"
                            checked={useInfluencerReferenceImage}
                            onChange={(e) =>
                              setUseInfluencerReferenceImage(e.target.checked)
                            }
                            className="rounded accent-emerald-500"
                          />
                          <span>Rostro @image1 activo</span>
                        </label>
                        <button
                          type="button"
                          onClick={() =>
                            setIsMinimalInfluencerConfig(
                              !isMinimalInfluencerConfig
                            )
                          }
                          className="px-2 py-0.5 rounded border border-glass-border bg-glass-bg text-[10px] font-bold text-secondary-text hover:text-foreground cursor-pointer"
                        >
                          {isMinimalInfluencerConfig
                            ? "⚙️ Ver campos opcionales"
                            : "⚡ Volver a Config. Mínima"}
                        </button>
                      </div>
                    </div>

                    <div className="lg:hidden grid grid-cols-2 sm:grid-cols-3 md:grid-cols-5 gap-2 max-h-72 overflow-y-auto custom-scrollbar pr-1">
                      {[...customDigitalTwins, ...AI_INFLUENCERS].map((inf) => {
                        const isSelected = selectedInfluencer?.id === inf.id;
                        return (
                          <button
                            key={inf.id}
                            type="button"
                            onClick={() => handleSelectInfluencer(inf)}
                            className={`flex items-center gap-2 p-1.5 rounded-lg border text-left transition-all cursor-pointer ${
                              isSelected
                                ? "border-emerald-500 bg-emerald-500/10 ring-1 ring-emerald-500"
                                : "border-glass-border bg-bg-card hover:border-primary/40"
                            }`}
                          >
                            <div className="relative flex-shrink-0">
                              <img
                                src={inf.avatar}
                                alt={inf.name}
                                className="w-9 h-9 rounded-full object-cover border border-white/20"
                              />
                              <span className="absolute -top-1 -left-1 px-1 rounded-full bg-black/80 text-white text-[8px] font-black">
                                #{inf.number}
                              </span>
                            </div>
                            <div className="min-w-0 flex-1">
                              <div className="flex items-center justify-between gap-1">
                                <span className="text-[11px] font-bold text-foreground truncate">
                                  {inf.name}
                                </span>
                              </div>
                              <p className="text-[9px] text-emerald-500 font-bold truncate">
                                {inf.badge}
                              </p>
                              <p className="text-[9px] text-muted truncate">
                                {inf.niche}
                              </p>
                            </div>
                          </button>
                        );
                      })}
                    </div>
                  </div>

                  {/* Row 2: Rostro, Estilo, Ropa, Voz & Idioma Customization */}
                  <div className="space-y-2 pt-2 border-t border-glass-border/60">
                    <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-4 gap-2">
                      {/* 1. Elegir Rostro */}
                      <div>
                        <label className="text-[9px] font-black uppercase text-muted block mb-1">
                          1. Rostro / Actor
                        </label>
                        <div className="flex items-center gap-1.5">
                          {getEffectiveInfluencerAvatar() && (
                            <img
                              src={getEffectiveInfluencerAvatar()}
                              alt="Rostro activo"
                              className="w-7 h-7 rounded-full object-cover border border-emerald-500 flex-shrink-0"
                            />
                          )}
                          <select
                            value={influencerFacePresetId}
                            onChange={(e) => {
                              const val = e.target.value;
                              setInfluencerFacePresetId(val);
                              if (val === "custom-upload" && !customFaceUrl) {
                                faceInputRef.current?.click();
                              }
                            }}
                            title="Elegir el rostro del Influencer o subir uno propio"
                            className="flex-1 min-w-0 px-2 py-1.5 rounded bg-bg-card border border-glass-border text-[10px] font-bold text-foreground outline-none cursor-pointer focus:border-emerald-500"
                          >
                            {INFLUENCER_FACE_PRESETS.map((fp) => (
                              <option key={fp.id} value={fp.id}>
                                {fp.label}
                              </option>
                            ))}
                          </select>
                          <input
                            type="file"
                            ref={faceInputRef}
                            onChange={handleCustomFaceUpload}
                            accept="image/*"
                            className="hidden"
                          />
                          <button
                            type="button"
                            onClick={() => faceInputRef.current?.click()}
                            disabled={isUploadingCustomFace}
                            title="Subir tu propia foto de rostro para el Influencer (@image1)"
                            className="px-2 py-1.5 rounded bg-emerald-500/15 hover:bg-emerald-500/25 border border-emerald-500/30 text-emerald-500 text-[10px] font-bold whitespace-nowrap cursor-pointer flex items-center gap-1"
                          >
                            {isUploadingCustomFace ? (
                              <FiLoader className="animate-spin" size={11} />
                            ) : (
                              <FiImage size={11} />
                            )}
                            <span>Subir</span>
                          </button>
                        </div>
                      </div>

                      {/* 2. Elegir Estilo del Influencer */}
                      <div>
                        <label className="text-[9px] font-black uppercase text-muted block mb-1">
                          2. Estilo Escenario
                        </label>
                        <select
                          value={influencerPersonaStyleId}
                          onChange={(e) =>
                            setInfluencerPersonaStyleId(e.target.value)
                          }
                          title="Elegir el estilo visual y escenario del Influencer"
                          className="w-full px-2.5 py-1.5 rounded bg-bg-card border border-glass-border text-[10px] font-bold text-foreground outline-none cursor-pointer focus:border-emerald-500"
                        >
                          {INFLUENCER_PERSONA_STYLES.map((ps) => (
                            <option key={ps.id} value={ps.id}>
                              {ps.label}
                            </option>
                          ))}
                        </select>
                      </div>

                      {/* 3. Elegir Ropa / Vestimenta */}
                      <div>
                        <label className="text-[9px] font-black uppercase text-emerald-400 block mb-1">
                          3. 👗 Vestuario / Ropa
                        </label>
                        <select
                          value={influencerWardrobeId}
                          onChange={(e) =>
                            setInfluencerWardrobeId(e.target.value)
                          }
                          title="Elegir la ropa o vestimenta del Avatar"
                          className="w-full px-2.5 py-1.5 rounded bg-bg-card border border-emerald-500/40 text-[10px] font-bold text-foreground outline-none cursor-pointer focus:border-emerald-500"
                        >
                          {INFLUENCER_WARDROBE_OPTIONS.map((w) => (
                            <option key={w.id} value={w.id}>
                              {w.label}
                            </option>
                          ))}
                        </select>
                      </div>

                      {/* 4. Elegir Voz Comercial */}
                      <div>
                        <label className="text-[9px] font-black uppercase text-muted block mb-1">
                          4. Voz Comercial
                        </label>
                        <select
                          value={voiceProfileId}
                          onChange={(e) => setVoiceProfileId(e.target.value)}
                          title="Elegir el timbre y estilo de voz del Influencer"
                          className="w-full px-2.5 py-1.5 rounded bg-bg-card border border-glass-border text-[10px] font-bold text-foreground outline-none cursor-pointer focus:border-emerald-500"
                        >
                          {COMMERCIAL_VOICE_PROFILES.map((vp) => (
                            <option key={vp.id} value={vp.id}>
                              {vp.label}
                            </option>
                          ))}
                        </select>
                      </div>
                    </div>

                    {influencerWardrobeId === "custom" && (
                      <div className="p-2 rounded-lg bg-emerald-500/10 border border-emerald-500/30 space-y-1">
                        <span className="text-[10px] font-bold text-emerald-400 flex items-center gap-1">
                          👗 Personalizar Vestuario del Avatar:
                        </span>
                        <input
                          type="text"
                          value={customWardrobeText}
                          onChange={(e) => setCustomWardrobeText(e.target.value)}
                          placeholder="Describe la ropa exacta (ej: blazer formal azul marino con blusa de seda blanca y reloj elegante)"
                          className="w-full px-3 py-1.5 rounded bg-bg-card border border-emerald-500/40 text-xs text-foreground placeholder-muted outline-none focus:border-emerald-500"
                        />
                      </div>
                    )}

                    {/* Row 2.5: HeyGen-Style Virtual Environments & Chroma / Realistic Compositing */}
                    <div className="p-2.5 rounded-xl border border-[#8B5CF6]/35 bg-[#8B5CF6]/5 space-y-2">
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <div className="flex items-center gap-2">
                          <span className="w-2 h-2 rounded-full bg-[#8B5CF6] ring-2 ring-white inline-block" />
                          <span className="text-[10px] font-black uppercase tracking-wider text-foreground">
                            Estudios & Entornos Virtuales (Estilo HeyGen • Croma
                            & Integración Realista):
                          </span>
                        </div>

                        <div className="flex flex-wrap items-center gap-2">
                          <select
                            value={influencerCompositingModeId}
                            onChange={(e) =>
                              setInfluencerCompositingModeId(e.target.value)
                            }
                            title="Modo de integración de croma o relighting realista del avatar sobre el entorno"
                            className="px-2.5 py-1 rounded bg-bg-card border border-[#8B5CF6]/40 text-[10px] font-bold text-foreground outline-none cursor-pointer focus:border-[#8B5CF6]"
                          >
                            {INFLUENCER_COMPOSITING_MODES.map((cm) => (
                              <option key={cm.id} value={cm.id}>
                                {cm.label}
                              </option>
                            ))}
                          </select>

                          <label className="flex items-center gap-1 text-[10px] font-semibold text-secondary-text cursor-pointer">
                            <input
                              type="checkbox"
                              checked={useVirtualEnvImageRef}
                              onChange={(e) =>
                                setUseVirtualEnvImageRef(e.target.checked)
                              }
                              className="rounded accent-[#8B5CF6]"
                            />
                            <span>Inyectar referencia visual de estudio</span>
                          </label>

                          <input
                            type="file"
                            ref={envInputRef}
                            onChange={handleCustomEnvUpload}
                            accept="image/*"
                            className="hidden"
                          />
                          <button
                            type="button"
                            onClick={() => envInputRef.current?.click()}
                            disabled={isUploadingCustomEnv}
                            className="px-2.5 py-1 rounded bg-[#8B5CF6] hover:bg-[#7C3AED] text-white text-[10px] font-bold flex items-center gap-1 cursor-pointer transition-all"
                          >
                            {isUploadingCustomEnv ? (
                              <FiLoader className="animate-spin" size={11} />
                            ) : (
                              <FiImage size={11} />
                            )}
                            <span>Subir Fondo Propio</span>
                          </button>
                        </div>
                      </div>

                      {/* Virtual Environments Carousel / Grid */}
                      <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-5 gap-1.5">
                        {INFLUENCER_VIRTUAL_ENVIRONMENTS.map((env) => {
                          const isSelected = influencerVirtualEnvId === env.id;
                          const thumbUrl =
                            env.id === "custom-environment" && customEnvImageUrl
                              ? customEnvImageUrl
                              : env.previewUrl;
                          return (
                            <button
                              key={env.id}
                              type="button"
                              onClick={() => {
                                setInfluencerVirtualEnvId(env.id);
                                if (env.id === "chroma-green-studio") {
                                  setInfluencerCompositingModeId(
                                    "pure-chroma-green"
                                  );
                                } else if (
                                  influencerCompositingModeId ===
                                  "pure-chroma-green"
                                ) {
                                  setInfluencerCompositingModeId(
                                    "realistic-relight"
                                  );
                                }
                                if (
                                  env.id === "custom-environment" &&
                                  !customEnvImageUrl &&
                                  !customEnvText
                                ) {
                                  envInputRef.current?.click();
                                }
                              }}
                              className={`flex items-center gap-2 p-1.5 rounded-lg border text-left transition-all cursor-pointer ${
                                isSelected
                                  ? "border-[#8B5CF6] bg-[#8B5CF6]/15 ring-1 ring-[#8B5CF6]"
                                  : "border-glass-border bg-bg-card hover:border-[#8B5CF6]/40"
                              }`}
                            >
                              <div className="relative w-10 h-7 rounded overflow-hidden flex-shrink-0 border border-white/20 flex items-center justify-center bg-slate-900">
                                {thumbUrl ? (
                                  <img
                                    src={thumbUrl}
                                    alt={env.name}
                                    className="w-full h-full object-cover"
                                  />
                                ) : env.isChromaScreen ? (
                                  <div className="w-full h-full bg-[#00FF00] flex items-center justify-center text-[8px] font-black text-black">
                                    CROMA
                                  </div>
                                ) : (
                                  <div
                                    className="w-full h-full flex items-center justify-center text-[9px] font-black text-white"
                                    style={{
                                      background:
                                        env.id === "wellness-violet-white"
                                          ? "linear-gradient(135deg, #8B5CF6 0%, #FFFFFF 100%)"
                                          : "#334155",
                                    }}
                                  >
                                    SET
                                  </div>
                                )}
                                {getEffectiveInfluencerAvatar() && (
                                  <img
                                    src={getEffectiveInfluencerAvatar()}
                                    alt="Avatar en set"
                                    className="absolute bottom-0 right-0 w-4 h-4 rounded-full object-cover border border-white shadow"
                                  />
                                )}
                              </div>
                              <div className="min-w-0 flex-1">
                                <p className="text-[10px] font-bold text-foreground truncate">
                                  {env.shortLabel}
                                </p>
                                <p className="text-[8px] font-black text-[#8B5CF6] uppercase truncate">
                                  {env.badge}
                                </p>
                              </div>
                            </button>
                          );
                        })}
                      </div>

                      {influencerVirtualEnvId === "custom-environment" && (
                        <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-2 pt-1">
                          <input
                            type="text"
                            value={customEnvText}
                            onChange={(e) => setCustomEnvText(e.target.value)}
                            placeholder="Describe tu escenario virtual personalizado (ej: Estudio de bienestar minimalista con arcos blancos y luces #8B5CF6)..."
                            className="flex-1 px-3 py-1.5 rounded bg-bg-card border border-[#8B5CF6]/50 text-xs text-foreground placeholder-muted outline-none focus:border-[#8B5CF6]"
                          />
                          {customEnvImageUrl && (
                            <span className="px-2.5 py-1 rounded bg-emerald-500/15 text-emerald-500 text-[10px] font-bold whitespace-nowrap">
                              ✓ Imagen de fondo subida lista para composición
                            </span>
                          )}
                        </div>
                      )}
                    </div>

                    {/* Row 3: Modo (Producto / Servicio / Video), Idioma & 1-Click Script */}
                    <div className="flex flex-wrap items-center justify-between gap-2 pt-1">
                      <div className="flex items-center flex-wrap gap-1.5">
                        <span className="text-[10px] font-black uppercase tracking-wider text-muted mr-1">
                          2. Modo:
                        </span>
                        <button
                          type="button"
                          onClick={() => handlePromoTypeChange("product")}
                          className={`flex items-center gap-1 px-2.5 py-1 rounded text-[10px] font-bold transition-all cursor-pointer ${
                            promoType === "product"
                              ? "bg-primary text-white"
                              : "bg-glass-bg text-muted hover:text-foreground border border-glass-border"
                          }`}
                        >
                          <FiShoppingBag size={11} />
                          <span>Producto</span>
                        </button>
                        <button
                          type="button"
                          onClick={() => handlePromoTypeChange("service")}
                          className={`flex items-center gap-1 px-2.5 py-1 rounded text-[10px] font-bold transition-all cursor-pointer ${
                            promoType === "service"
                              ? "bg-primary text-white"
                              : "bg-glass-bg text-muted hover:text-foreground border border-glass-border"
                          }`}
                        >
                          <FiBriefcase size={11} />
                          <span>Servicio</span>
                        </button>
                        <button
                          type="button"
                          onClick={() => handlePromoTypeChange("video")}
                          className={`flex items-center gap-1 px-2.5 py-1 rounded text-[10px] font-bold transition-all cursor-pointer ${
                            promoType === "video"
                              ? "bg-primary text-white"
                              : "bg-glass-bg text-muted hover:text-foreground border border-glass-border"
                          }`}
                        >
                          <FiPlayCircle size={11} />
                          <span>Video</span>
                        </button>

                        <select
                          value={influencerLanguage}
                          onChange={(e) =>
                            handleInfluencerLanguageChange(e.target.value)
                          }
                          title="Elegir el idioma en el que hablará el Influencer IA"
                          className="px-2.5 py-1 rounded bg-bg-card border border-emerald-500/40 text-[10px] font-bold text-foreground outline-none cursor-pointer focus:border-emerald-500"
                        >
                          {INFLUENCER_LANGUAGES.map((lang) => (
                            <option key={lang.id} value={lang.id}>
                              Idioma: {lang.label}
                            </option>
                          ))}
                        </select>
                      </div>

                      <div className="flex items-center gap-2 flex-1 min-w-[240px] max-w-xl">
                        <input
                          type="text"
                          value={promoName}
                          onChange={(e) => setPromoName(e.target.value)}
                          placeholder={`Opcional: Nombre (Preset activo: "${selectedInfluencer?.defaultName || "Automático"}")`}
                          className="flex-1 px-3 py-1.5 rounded bg-bg-card border border-glass-border text-xs text-foreground placeholder-muted outline-none focus:border-primary"
                        />
                        <button
                          type="button"
                          onClick={() => applyInfluencerPromoToScript()}
                          className="flex items-center gap-1 px-3 py-1.5 rounded bg-emerald-500 hover:bg-emerald-600 text-white text-[11px] font-bold whitespace-nowrap transition-colors cursor-pointer shadow-sm"
                          title="Generar guion inmediato con configuración mínima"
                        >
                          <FiCheck size={13} />
                          <span>⚡ Armar Guion 1-Click</span>
                        </button>
                      </div>
                    </div>

                    {!isMinimalInfluencerConfig && (
                      <div className="grid grid-cols-1 md:grid-cols-4 gap-2 pt-1">
                        <select
                          value={promoStyle}
                          onChange={(e) => setPromoStyle(e.target.value)}
                          className="px-2.5 py-1.5 rounded bg-bg-card border border-glass-border text-xs font-bold text-foreground outline-none"
                        >
                          {currentPromoCategory.styles.map((st) => (
                            <option key={st.id} value={st.id}>
                              Acción: {st.label}
                            </option>
                          ))}
                        </select>
                        <input
                          type="text"
                          value={customFaceTrait}
                          onChange={(e) => setCustomFaceTrait(e.target.value)}
                          placeholder="Rasgos faciales extra (ej: gafas, pecas, barba)"
                          className="px-3 py-1.5 rounded bg-bg-card border border-glass-border text-xs text-foreground placeholder-muted outline-none focus:border-primary"
                        />
                        <input
                          type="text"
                          value={promoBenefit}
                          onChange={(e) => setPromoBenefit(e.target.value)}
                          placeholder={`Beneficio (Preset: "${selectedInfluencer?.defaultBenefit || ""}")`}
                          className="px-3 py-1.5 rounded bg-bg-card border border-glass-border text-xs text-foreground placeholder-muted outline-none focus:border-primary"
                        />
                        <input
                          type="text"
                          value={promoCta}
                          onChange={(e) => setPromoCta(e.target.value)}
                          placeholder={`CTA (Preset: "${selectedInfluencer?.defaultCta || ""}")`}
                          className="px-3 py-1.5 rounded bg-bg-card border border-glass-border text-xs text-foreground placeholder-muted outline-none focus:border-primary"
                        />
                      </div>
                    )}
                  </div>
                  </>
                  )}
                </motion.div>
              )}
            </AnimatePresence>

            {/* Image Preview List */}
            <AnimatePresence>
              {uploadedImages.length > 0 && (
                <motion.div
                  initial={{ opacity: 0, y: 10 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0, y: 10 }}
                  className="flex items-center gap-3 p-4 border-b border-glass-border overflow-x-auto no-scrollbar"
                >
                  {uploadedImages.map((img, index) => (
                    <motion.div
                      key={img.id}
                      layout
                      initial={{ scale: 0.8, opacity: 0 }}
                      animate={{ scale: 1, opacity: 1 }}
                      className="relative group flex-shrink-0"
                    >
                      <img
                        src={img.preview}
                        className={`w-8 h-8 rounded object-cover border border-glass-border shadow-sm transition-opacity ${img.status === "uploading" ? "opacity-40" : "opacity-100"}`}
                        alt={`Upload ${index + 1}`}
                      />
                      {img.status === "uploading" && (
                        <div className="absolute inset-0 flex items-center justify-center">
                          <FiLoader className="text-primary animate-spin text-sm" />
                        </div>
                      )}
                      <button
                        onClick={() => removeImage(img.id)}
                        className="absolute inset-0 flex items-center justify-center bg-black/40 opacity-0 group-hover:opacity-100 transition-opacity rounded"
                      >
                        <FiTrash2 className="text-white text-xs" />
                      </button>
                    </motion.div>
                  ))}

                  {uploadedImages.length < 7 && (
                    <button
                      onClick={() => fileInputRef.current?.click()}
                      className="w-8 h-8 rounded border-2 border-dashed border-glass-border flex flex-col items-center justify-center text-muted hover:text-foreground hover:border-primary/50 transition-all group"
                    >
                      <FiPlus className="text-lg group-hover:scale-110 transition-transform" />
                    </button>
                  )}
                </motion.div>
              )}
            </AnimatePresence>

            {/* Dedicated Voice, Speed & Custom Audio Selector (Directly visible before generation) */}
            <div className="px-4 py-2.5 border-b border-glass-border/70 bg-bg-card/40 flex flex-col gap-2">
              <div className="flex flex-wrap items-center justify-between gap-2.5">
              <div className="flex flex-wrap items-center gap-2">
                <div className="flex items-center gap-1.5 text-xs font-bold text-foreground">
                  <FiMic className="text-indigo-400" />
                  <span className="text-[11px] uppercase tracking-wide">Voz IA:</span>
                </div>

                {/* Motor de Voz: ElevenLabs HD vs Kokoro */}
                <div className="flex items-center gap-1 bg-glass-bg border border-glass-border rounded-lg p-0.5">
                  <button
                    type="button"
                    onClick={() => {
                      if (elevenLabsConfigured) {
                        setVoiceEngine("elevenlabs");
                      } else {
                        setShowElevenLabsConfig((v) => !v);
                      }
                    }}
                    className={`px-2 py-0.5 rounded text-[10px] font-bold transition-all cursor-pointer flex items-center gap-1 ${
                      elevenLabsConfigured && voiceEngine !== "kokoro"
                        ? "bg-emerald-600 text-white shadow-sm"
                        : "text-muted hover:text-foreground"
                    }`}
                    title="Usar tus créditos de ElevenLabs (Multilingual v2 HD en español y voces clonadas)"
                  >
                    <span>
                      {elevenLabsConfigured
                        ? `⚡ ElevenLabs HD${
                            elevenLabsSubscription
                              ? ` (${elevenLabsSubscription.charactersRemaining.toLocaleString()} chars)`
                              : ""
                          }`
                        : "⚡ Conectar ElevenLabs"}
                    </span>
                  </button>
                  <button
                    type="button"
                    onClick={() => setVoiceEngine("kokoro")}
                    className={`px-2 py-0.5 rounded text-[10px] font-bold transition-all cursor-pointer ${
                      !elevenLabsConfigured || voiceEngine === "kokoro"
                        ? "bg-indigo-600 text-white shadow-sm"
                        : "text-muted hover:text-foreground"
                    }`}
                    title="Usar voz estándar Kokoro-82M en Replicate"
                  >
                    Kokoro
                  </button>
                </div>

                {elevenLabsConfigured && voiceEngine !== "kokoro" && elevenLabsVoices.length > 0 ? (
                  <select
                    value={selectedElevenLabsVoiceId}
                    onChange={(e) => setSelectedElevenLabsVoiceId(e.target.value)}
                    title="Elegir una voz de tu cuenta de ElevenLabs (incluye tus voces clonadas)"
                    className="px-2.5 py-1 rounded-lg bg-bg-card border border-emerald-500/50 text-xs font-semibold text-foreground outline-none focus:border-emerald-400 cursor-pointer max-w-[230px]"
                  >
                    <option value="">✨ Automática según perfil comercial</option>
                    {elevenLabsVoices.map((ev) => (
                      <option key={ev.voice_id} value={ev.voice_id}>
                        {ev.category === "cloned" ? "⭐ [Clonada] " : "🎙️ "}
                        {ev.name}
                      </option>
                    ))}
                  </select>
                ) : (
                  <select
                    value={voiceProfileId}
                    onChange={(e) => setVoiceProfileId(e.target.value)}
                    className="px-2.5 py-1 rounded-lg bg-bg-card border border-glass-border text-xs font-semibold text-foreground outline-none focus:border-indigo-500 cursor-pointer"
                  >
                    {COMMERCIAL_VOICE_PROFILES.map((vp) => (
                      <option key={vp.id} value={vp.id}>
                        {vp.label}
                      </option>
                    ))}
                  </select>
                )}

                <button
                  type="button"
                  onClick={() => setShowElevenLabsConfig((v) => !v)}
                  className="px-2 py-1 rounded-lg bg-bg-card border border-glass-border text-[10px] font-bold text-muted hover:text-foreground cursor-pointer"
                  title="Configurar o cambiar tu API Key de ElevenLabs"
                >
                  ⚙️ ElevenLabs
                </button>

                <div className="flex items-center gap-1 bg-glass-bg border border-glass-border rounded-lg p-0.5">
                  <span className="text-[10px] font-bold text-muted px-1.5">Velocidad:</span>
                  {VOICE_SPEED_OPTIONS.map((sp) => (
                    <button
                      key={sp.id}
                      type="button"
                      onClick={() => setVoiceSpeedId(sp.id)}
                      className={`px-2 py-0.5 rounded text-[10px] font-bold transition-all cursor-pointer ${
                        voiceSpeedId === sp.id
                          ? "bg-indigo-600 text-white shadow-sm"
                          : "text-muted hover:text-foreground"
                      }`}
                      title={sp.description}
                    >
                      {sp.label}
                    </button>
                  ))}
                </div>

                {/* Reproductor de Audio de Prueba en Vivo */}
                <div className="flex items-center gap-1.5">
                  <button
                    type="button"
                    onClick={() => handlePlayVoicePreview()}
                    className={`flex items-center gap-1.5 px-3 py-1 rounded-lg text-xs font-bold border transition-all cursor-pointer ${
                      isPlayingVoiceSample
                        ? "bg-amber-500 text-black border-amber-400 animate-pulse shadow-md"
                        : "bg-indigo-600/20 hover:bg-indigo-600/35 text-indigo-300 border-indigo-500/40"
                    }`}
                    title="Escuchar muestra de audio con la velocidad y timbre seleccionados"
                  >
                    {isPlayingVoiceSample ? (
                      <>
                        <FiSquare className="text-xs" />
                        <span>⏹️ Detener Audio</span>
                      </>
                    ) : (
                      <>
                        <FiVolume2 className="text-xs" />
                        <span>🎧 Probar Audio ({VOICE_SPEED_OPTIONS.find((s) => s.id === voiceSpeedId)?.shortLabel || "0.8x"})</span>
                      </>
                    )}
                  </button>

                  <select
                    value={samplePhraseType}
                    onChange={(e) => setSamplePhraseType(e.target.value)}
                    className="px-2 py-1 rounded bg-bg-card border border-glass-border text-[10px] font-semibold text-muted hover:text-foreground outline-none cursor-pointer"
                    title="Tipo de texto para la prueba de voz"
                  >
                    <option value="preview">
                      Frase de Ritmo ({VOICE_SPEED_OPTIONS.find((s) => s.id === voiceSpeedId)?.shortLabel || "0.8x"})
                    </option>
                    <option value="commercial">Guion Comercial UGC</option>
                  </select>
                </div>
              </div>

              <div className="flex items-center gap-2">
                <input
                  type="file"
                  ref={voiceAudioInputRef}
                  onChange={handleCustomVoiceUpload}
                  accept="audio/mp3,audio/wav,audio/m4a,audio/mpeg,.mp3,.wav,.m4a"
                  className="hidden"
                />
                {customVoiceAudioUrl ? (
                  <div className="flex items-center gap-1.5 px-2.5 py-1 rounded-lg bg-emerald-500/15 border border-emerald-500/30 text-emerald-400 text-[11px] font-bold">
                    <span>🎤 Audio Propio: {customVoiceFileName || "Cargado"}</span>
                    <button
                      type="button"
                      onClick={() => {
                        setCustomVoiceAudioUrl(null);
                        setCustomVoiceFileName("");
                      }}
                      className="hover:text-red-400 cursor-pointer ml-1 text-xs"
                      title="Quitar audio propio"
                    >
                      ✕
                    </button>
                  </div>
                ) : (
                  <button
                    type="button"
                    onClick={() => voiceAudioInputRef.current?.click()}
                    disabled={isUploadingCustomVoice}
                    className="px-2.5 py-1 rounded-lg bg-indigo-600/15 hover:bg-indigo-600/25 border border-indigo-500/40 text-indigo-400 text-[11px] font-bold flex items-center gap-1.5 cursor-pointer transition-all"
                  >
                    {isUploadingCustomVoice ? (
                      <>
                        <FiLoader className="animate-spin text-xs" />
                        <span>Subiendo voz...</span>
                      </>
                    ) : (
                      <>
                        <FiMic className="text-xs" />
                        <span>+ Subir Mi Propia Voz (Audio)</span>
                      </>
                    )}
                  </button>
                )}
              </div>
              </div>

              {showElevenLabsConfig && (
                <div className="p-2.5 rounded-xl bg-emerald-950/25 border border-emerald-500/35 flex flex-wrap items-center justify-between gap-2 text-xs">
                  <div className="flex flex-wrap items-center gap-2 flex-1 min-w-[240px]">
                    <span className="font-bold text-emerald-300 text-[11px]">
                      🔑 API Key de ElevenLabs:
                    </span>
                    <input
                      type="password"
                      value={userElevenLabsKey}
                      onChange={(e) => setUserElevenLabsKey(e.target.value)}
                      placeholder="Pega tu sk_... (o configúrala como ELEVENLABS_API_KEY en Vercel)"
                      className="flex-1 min-w-[200px] px-2.5 py-1 rounded-lg bg-bg-card border border-glass-border text-xs text-foreground placeholder-muted outline-none focus:border-emerald-400"
                    />
                    <button
                      type="button"
                      disabled={isLoadingElevenLabs}
                      onClick={async () => {
                        if (typeof window !== "undefined") {
                          if (userElevenLabsKey.trim()) {
                            window.localStorage.setItem(
                              "ugcore_elevenlabs_key",
                              userElevenLabsKey.trim()
                            );
                          } else {
                            window.localStorage.removeItem("ugcore_elevenlabs_key");
                          }
                        }
                        const ok = await fetchElevenLabsStatus(userElevenLabsKey);
                        if (ok) {
                          toast.success("ElevenLabs conectado y listo con tus voces.");
                          setShowElevenLabsConfig(false);
                        } else {
                          toast.error("No se pudo conectar con ElevenLabs. Verifica tu API Key.");
                        }
                      }}
                      className="px-3 py-1 rounded-lg bg-emerald-600 hover:bg-emerald-500 text-white font-bold text-[11px] cursor-pointer disabled:opacity-50"
                    >
                      {isLoadingElevenLabs ? "Verificando..." : "Guardar y Conectar"}
                    </button>
                  </div>
                  <div className="text-[10px] text-muted">
                    {elevenLabsConfigured ? (
                      <span className="text-emerald-400 font-semibold">
                        ✅ Conectado ({elevenLabsVoices.length} voces disponibles
                        {elevenLabsSubscription
                          ? ` • ${elevenLabsSubscription.charactersRemaining.toLocaleString()} caracteres libres`
                          : ""}
                        )
                      </span>
                    ) : elevenLabsError ? (
                      <span className="text-amber-400 font-semibold">⚠️ {elevenLabsError}</span>
                    ) : (
                      <span>
                        Obtén tu clave en elevenlabs.io → Profile → API Keys (o agrégala en Vercel como <code>ELEVENLABS_API_KEY</code>).
                      </span>
                    )}
                  </div>
                </div>
              )}
            </div>

            {isPlayingVoiceSample && (
              <div className="px-4 py-2 bg-indigo-950/40 border-b border-indigo-500/30 flex items-center justify-between text-xs text-indigo-200">
                <div className="flex items-center gap-2">
                  <span className="w-2 h-2 rounded-full bg-amber-400 animate-ping inline-block" />
                  <span className="font-bold text-foreground">
                    🔊 Reproduciendo locución de prueba:
                  </span>
                  <span className="text-muted">
                    {VOICE_SPEED_OPTIONS.find((s) => s.id === voiceSpeedId)?.label} • {COMMERCIAL_VOICE_PROFILES.find((v) => v.id === voiceProfileId)?.label}
                  </span>
                </div>
                <button
                  type="button"
                  onClick={() => handlePlayVoicePreview()}
                  className="px-2 py-0.5 rounded bg-amber-500 text-black font-bold text-[10px] hover:bg-amber-400 cursor-pointer"
                >
                  Detener
                </button>
              </div>
            )}

            {/* Prompt Input OR Hybrid Text-Timeline Scene Builder */}
            {videoMode === "long" && longSubMode === "scenes" ? (
              <div className="p-4 space-y-2.5 max-h-[210px] overflow-y-auto custom-scrollbar">
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-2">
                    <button
                      type="button"
                      onClick={() => fileInputRef.current?.click()}
                      className="p-1.5 rounded hover:bg-glass-hover text-muted hover:text-foreground transition-colors"
                      title="Subir foto del producto o referencia"
                    >
                      <FiImage size={18} />
                    </button>
                    <span className="text-[11px] font-bold text-muted">
                      Hybrid Text-Timeline Editor ({getEffectiveTotalDuration()}
                      s en total • cada bloque de texto controla un corte de
                      escena):
                    </span>
                  </div>
                  <button
                    type="button"
                    onClick={addScene}
                    className="flex items-center gap-1 px-2.5 py-1 rounded bg-primary/10 text-primary hover:bg-primary/20 text-[11px] font-bold transition-colors cursor-pointer"
                  >
                    <FiPlus size={12} />
                    <span>Agregar Corte / Escena</span>
                  </button>
                </div>

                {scenes.map((scene, idx) => (
                  <div
                    key={scene.id}
                    className="flex flex-wrap sm:flex-nowrap items-start gap-2 p-2.5 rounded bg-bg-card border border-glass-border"
                  >
                    <span className="px-2 py-1 rounded bg-glass-hover text-[10px] font-black text-foreground whitespace-nowrap mt-0.5">
                      Corte {idx + 1}
                    </span>
                    <textarea
                      value={scene.prompt}
                      onChange={(e) =>
                        updateScene(scene.id, "prompt", e.target.value)
                      }
                      placeholder={
                        idx === 0
                          ? "Ej: Hook inicial del Influencer mirando a cámara presentando el producto/servicio..."
                          : idx === 1
                            ? "Ej: Mostrando los beneficios y cómo funciona el producto/servicio/video..."
                            : "Ej: Llamado a la acción final invitando a hacer clic en el enlace..."
                      }
                      rows={1}
                      className="flex-1 bg-transparent border-none outline-none text-xs font-medium text-foreground placeholder-muted resize-none"
                    />
                    <div className="flex items-center gap-1">
                      <select
                        value={scene.transition || "cut"}
                        onChange={(e) =>
                          updateScene(scene.id, "transition", e.target.value)
                        }
                        className="px-2 py-1 rounded bg-glass-bg border border-glass-border text-[10px] font-bold text-secondary-text outline-none"
                        title="Transición de cámara"
                      >
                        {TIMELINE_TRANSITIONS.map((tr) => (
                          <option key={tr.id} value={tr.id}>
                            {tr.label}
                          </option>
                        ))}
                      </select>
                      <select
                        value={scene.duration}
                        onChange={(e) =>
                          updateScene(
                            scene.id,
                            "duration",
                            parseInt(e.target.value, 10)
                          )
                        }
                        className="px-2 py-1 rounded bg-glass-bg border border-glass-border text-[11px] font-bold text-foreground outline-none"
                      >
                        {selectedModel.fixedClipDuration ? (
                          <>
                            <option value={8}>8s</option>
                            <option value={16}>16s</option>
                            <option value={24}>24s</option>
                          </>
                        ) : (
                          <>
                            <option value={6}>6s</option>
                            <option value={10}>10s</option>
                            <option value={15}>15s</option>
                            {selectedModel.maxClipDuration >= 30 && (
                              <>
                                <option value={20}>20s</option>
                                <option value={30}>30s</option>
                              </>
                            )}
                          </>
                        )}
                      </select>
                      {scenes.length > 2 && (
                        <button
                          type="button"
                          onClick={() => removeScene(scene.id)}
                          className="p-1 text-muted hover:text-rose-500 transition-colors"
                          title="Eliminar escena"
                        >
                          <FiTrash2 size={13} />
                        </button>
                      )}
                    </div>
                  </div>
                ))}
              </div>
            ) : (
              <div className="p-4 pb-1 grid grid-cols-1 md:grid-cols-2 gap-3">
                {/* CAJA 1: Prompt Visual / Dirección Creativa (NUNCA se lee en voz alta) */}
                <div className="rounded-xl border border-violet-500/35 bg-violet-950/10 p-3 flex flex-col gap-1.5">
                  <div className="flex items-center justify-between gap-2">
                    <div className="flex items-center gap-1.5 flex-wrap">
                      <span className="text-[11px] font-extrabold uppercase tracking-wide text-violet-300">
                        🎬 1. Prompt Visual y Escena
                      </span>
                      <span className="px-1.5 py-0.5 rounded bg-violet-500/20 text-violet-200 text-[9px] font-bold">
                        NO se lee en voz alta
                      </span>
                    </div>
                    <button
                      type="button"
                      onClick={() => fileInputRef.current?.click()}
                      className="p-1 rounded hover:bg-glass-hover text-muted hover:text-foreground transition-colors cursor-pointer"
                      title="Subir foto de tu producto, servicio o referencia"
                    >
                      <FiImage size={16} />
                    </button>
                  </div>
                  <textarea
                    value={visualPrompt}
                    onChange={(e) => setVisualPrompt(e.target.value)}
                    placeholder="Describe TODO lo que quieres que aparezca y suceda en el video: lugar, contexto, objetos (ej. cuencos, plantas, velas), luz cálida, ropa, gestos de manos, expresión y movimiento de cámara..."
                    className="w-full bg-transparent border-none outline-none text-xs font-medium text-foreground placeholder-muted/80 resize-none min-h-[78px] max-h-[180px] overflow-y-auto no-scrollbar leading-relaxed"
                    rows={3}
                  />
                </div>

                {/* CAJA 2: Guion Hablado Exacto (LO ÚNICO que dice la voz) */}
                <div className="rounded-xl border border-emerald-500/35 bg-emerald-950/10 p-3 flex flex-col gap-1.5">
                  <div className="flex items-center justify-between gap-2">
                    <div className="flex items-center gap-1.5 flex-wrap">
                      <span className="text-[11px] font-extrabold uppercase tracking-wide text-emerald-300">
                        🎙️ 2. Guion Hablado (Texto)
                      </span>
                      <span className="px-1.5 py-0.5 rounded bg-emerald-500/20 text-emerald-200 text-[9px] font-bold">
                        SOLO lo que dice la voz
                      </span>
                    </div>
                  </div>
                  <textarea
                    value={prompt}
                    onChange={(e) => setPrompt(e.target.value)}
                    placeholder={
                      selectedModel.id === "ltx-video"
                        ? "Este modelo es solo visual (sin voz). Usa la Caja 1 para tu escena."
                        : "Escribe ÚNICAMENTE las palabras exactas que dirá la voz (ej: Hola, ¿sientes que el estrés no te deja descansar? Hoy te invito a vivir una sesión de calma profunda...)"
                    }
                    className="w-full bg-transparent border-none outline-none text-xs font-medium text-foreground placeholder-muted/80 resize-none min-h-[78px] max-h-[180px] overflow-y-auto no-scrollbar leading-relaxed"
                    rows={3}
                  />
                </div>
              </div>
            )}

            {!hasEffectiveReferenceImage() &&
              !selectedModel.supportsTextToVideo && (
                <p className="px-4 pt-2 text-[10px] text-amber-600">
                  Seedance 2 requiere una imagen de referencia (sube una imagen
                  o activa Influencer IA).
                </p>
              )}

            <input
              type="file"
              ref={fileInputRef}
              onChange={handleImageUpload}
              multiple
              accept="image/*"
              className="hidden"
            />

            {/* Parameters & Model Selection Bar (Integrated) */}
            <div className="flex items-center justify-between px-4 py-3 bg-glass-bg border-t border-glass-border rounded-b">
              <div className="flex items-center gap-1 flex-wrap">
                <button
                  onClick={() => setIsModelsModalOpen(true)}
                  className="flex items-center gap-2 px-3 py-1.5 rounded bg-glass-bg border border-glass-border hover:bg-glass-hover transition-colors group"
                >
                  <selectedModel.icon className="text-xs text-muted group-hover:text-foreground" />
                  <span className="text-xs font-medium text-foreground">
                    {selectedModel.name}
                  </span>
                </button>

                <div className="w-px h-4 bg-glass-border mx-2" />

                {/* Dynamic Parameters */}
                <div className="flex items-center flex-wrap gap-2 max-w-[340px] md:max-w-none">
                  {selectedModel.params &&
                    Object.keys(selectedModel.params).map((key) => {
                      const param = selectedModel.params[key];
                      if (key === "duration") {
                        if (videoMode === "long") {
                          if (longSubMode === "scenes") {
                            return (
                              <div
                                key={key}
                                className="flex items-center gap-1.5 px-3 py-1 rounded bg-primary/10 text-primary text-xs font-bold"
                              >
                                <span>
                                  Total: {getEffectiveTotalDuration()}s (
                                  {getEstimatedSceneCount()} escenas)
                                </span>
                              </div>
                            );
                          }
                          return (
                            <RangeParameter
                              key="long-duration"
                              label="Duración Total"
                              value={longTotalDuration}
                              min={selectedModel.fixedClipDuration ? 16 : 20}
                              max={180}
                              step={selectedModel.fixedClipDuration ? 8 : 5}
                              presets={
                                selectedModel.fixedClipDuration
                                  ? [16, 24, 32, 48, 64, 96, 120, 160]
                                  : LONG_VIDEO_PRESETS
                              }
                              unit="s"
                              helperText={`Se generarán ${getEstimatedSceneCount()} escenas continuas automáticamente`}
                              onChange={(val) => setLongTotalDuration(val)}
                            />
                          );
                        }

                        if (param.min) {
                          return (
                            <RangeParameter
                              key={key}
                              label="Length"
                              value={modelSettings[key]}
                              min={param.min}
                              max={param.max}
                              unit="s"
                              onChange={(val) => updateSetting(key, val)}
                            />
                          );
                        }
                      }
                      if (param.options && param.options.length > 1) {
                        return (
                          <CustomDropdown
                            key={key}
                            label={key.replace("_", " ")}
                            value={modelSettings[key]}
                            options={param.options}
                            onChange={(val) => updateSetting(key, val)}
                          />
                        );
                      }
                      if (param.options && param.options.length === 1) {
                        return (
                          <div
                            key={key}
                            className="flex items-center gap-1.5 px-3 py-1"
                          >
                            <span className="text-xs font-medium text-muted capitalize">
                              {key.replace("_", " ")}:
                            </span>
                            <span className="text-xs font-medium text-foreground">
                              {param.options[0]}s
                            </span>
                          </div>
                        );
                      }
                      return null;
                    })}
                </div>
              </div>

              <div className="flex flex-wrap items-center gap-2">
                {/* Selector Modo Real Fal.ai vs Modo Demo */}
                <button
                  type="button"
                  onClick={() => {
                    setIsSandboxMode((prev) => {
                      const next = !prev;
                      toast(
                        next
                          ? "⚪ Modo Demostración activado: Genera vistas de prueba sin consumir Replicate."
                          : "🚀 Modo Real activado: Genera videos reales con Inteligencia Artificial en Replicate (NVIDIA).",
                        { icon: next ? "⚪" : "🚀" }
                      );
                      return next;
                    });
                  }}
                  className={`flex items-center gap-1.5 px-3 py-1.5 rounded-full text-xs font-black transition-all cursor-pointer border shadow-sm ${
                    isSandboxMode
                      ? "bg-amber-500/20 text-amber-300 border-amber-400 hover:bg-amber-500/30"
                      : "bg-purple-500/20 text-purple-300 border-purple-400 hover:bg-purple-500/30"
                  }`}
                  title={
                    isSandboxMode
                      ? "Modo Demo: Haz clic para cambiar a Modo Real (Replicate)"
                      : "Modo Real Replicate (NVIDIA): Haz clic para cambiar a Modo Demo"
                  }
                >
                  <span
                    className={`w-2 h-2 rounded-full ${
                      isSandboxMode ? "bg-amber-400" : "bg-purple-400 animate-ping"
                    }`}
                  />
                  <span>
                    {isSandboxMode
                      ? "⚪ Modo Demo (Prueba)"
                      : "🚀 Motor Real: Replicate (NVIDIA)"}
                  </span>
                </button>

                {/* Show credit balance & cost */}
                <div className="flex items-center gap-2 px-3 py-1.5 bg-glass-bg border border-glass-border rounded-full">
                  <FaCoins className="text-yellow-500 text-xs" />
                  <span className="text-[10px] font-bold text-secondary-text">
                    Motor: Replicate (NVIDIA)
                  </span>
                  <span className="text-muted">•</span>
                  <span className="text-[10px] font-black text-purple-400">
                    {isAdminUser
                      ? "Acceso Maestro Admin"
                      : `Saldo: ${Number(availableCredits).toLocaleString()} CR`}
                  </span>
                </div>

                <button
                  onClick={handleGenerate}
                  disabled={isGenerating}
                  className="px-4 py-2.5 rounded-xl text-white font-black text-xs shadow-lg transition-all disabled:opacity-40 disabled:cursor-not-allowed flex items-center justify-center gap-1.5 cursor-pointer active:scale-95 bg-gradient-to-r from-purple-600 via-indigo-600 to-pink-600 hover:from-purple-500 hover:to-pink-500 shadow-purple-500/25 ring-1 ring-purple-400/40"
                  title="Generar Video con Replicate (NVIDIA)"
                >
                  {isGenerating ? (
                    <>
                      <FiLoader className="text-sm animate-spin" />
                      <span>Generando con Replicate...</span>
                    </>
                  ) : (
                    <>
                      <FiZap className="text-sm" />
                      <span className="hidden sm:inline">
                        🎬 Generar Video Real (Replicate)
                      </span>
                      <span className="sm:hidden">
                        ⚡ Generar Video
                      </span>
                    </>
                  )}
                </button>
              </div>
            </div>
          </div>
        </div>

        {/* Models Modal */}
        <AnimatePresence>
          {isModelsModalOpen && (
            <div className="fixed inset-0 z-[1000] flex items-center justify-center p-4">
              <motion.div
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                exit={{ opacity: 0 }}
                onClick={() => setIsModelsModalOpen(false)}
                className="absolute inset-0 bg-black/20 backdrop-blur-sm"
              />
              <motion.div
                initial={{ opacity: 0, scale: 0.95, y: 20 }}
                animate={{ opacity: 1, scale: 1, y: 0 }}
                exit={{ opacity: 0, scale: 0.95, y: 20 }}
                className="relative w-full max-w-5xl h-[80vh] bg-bg-card rounded shadow-2xl flex flex-col overflow-y-auto"
              >
                <div className="p-6 border-b border-divider/50 flex items-center gap-6">
                  <div className="relative flex-1">
                    <FiSearch className="absolute left-4 top-1/2 -translate-y-1/2 text-secondary-text" />
                    <input
                      type="text"
                      value={modelSearch}
                      onChange={(e) => setModelSearch(e.target.value)}
                      placeholder="Buscar modelos..."
                      className="w-full pl-12 pr-4 py-2 bg-glass-bg border border-glass-border rounded text-xs font-bold text-primary-text outline-none focus:bg-bg-card focus:border-divider transition-all"
                    />
                  </div>
                  <button
                    onClick={() => setIsModelsModalOpen(false)}
                    className="p-2 hover:bg-glass-hover rounded-full transition-colors"
                  >
                    <FiX className="text-xl text-secondary-text" />
                  </button>
                </div>

                <div className="flex-1 p-6 custom-scrollbar">
                  <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
                    {MODELS.filter((m) => {
                      const q = modelSearch.trim().toLowerCase();
                      if (!q) return true;
                      return (
                        m.name.toLowerCase().includes(q) ||
                        m.description.toLowerCase().includes(q) ||
                        m.type.toLowerCase().includes(q)
                      );
                    }).map((model) => (
                      <div
                        key={model.id}
                        onClick={() => handleModelSelect(model)}
                        className={`p-5 rounded border transition-all cursor-pointer space-y-4 group ${selectedModel.id === model.id ? "border-primary ring-1 ring-primary bg-bg-card-hover" : "border-divider/50 bg-bg-card hover:border-divider hover:shadow-md"}`}
                      >
                        <div className="flex items-center justify-between">
                          <div
                            className={`w-10 h-10 rounded flex items-center justify-center border border-divider/50 transition-all ${selectedModel.id === model.id ? "bg-primary text-white" : "bg-bg-card-hover text-secondary-text group-hover:bg-primary group-hover:text-white"}`}
                          >
                            <model.icon className="text-lg" />
                          </div>
                          <span
                            className={`px-2 py-0.5 rounded text-xs font-medium ${
                              model.type === "OPEN SOURCE"
                                ? "bg-emerald-500/20 text-emerald-400 border border-emerald-500/40 font-black"
                                : model.type === "MODEL"
                                  ? "bg-amber-100 text-amber-600"
                                  : model.type === "TOOL"
                                    ? "bg-purple-100 text-purple-600"
                                    : "bg-emerald-100 text-emerald-600"
                            }`}
                          >
                            {model.badge ? `⚡ ${model.badge}` : model.type}
                          </span>
                        </div>
                        <div className="space-y-2">
                          <h4 className="text-xs font-medium text-primary-text">
                            {model.name}
                          </h4>
                          <p className="text-xs text-secondary-text font-bold leading-relaxed">
                            {model.description}
                          </p>
                        </div>
                        <div className="pt-2 flex items-center gap-2">
                          <span className="text-xs font-medium text-secondary-text/80">
                            {model.params
                              ? Object.keys(model.params).join(" • ")
                              : model.metadata}
                          </span>
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              </motion.div>
            </div>
          )}
        </AnimatePresence>
      </main>
    </div>
  );
}
