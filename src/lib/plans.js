export const ADMIN_INITIAL_CREDITS = 999999;

export const PRICING_CONFIG = {
  currency: "USD",
  billing_cycle: "once",
};

export const TOOL_CREDIT_COSTS = {
  image: 2,          // Flux Schnell HD
  imageKontext: 4,   // Flux Kontext Pro (Integración realista personaje + fondo)
  voice: 3,          // Locución ElevenLabs HD
  music: 4,          // Música Ambiental IA (MusicGen)
  "wan-s2v": 15,     // Avatar Creativo HD + Voz ElevenLabs (Wan 2.2 S2V)
  "omni-human": 25,  // Actuación Humana Ultra-Realista (Omni-Human)
  "veo-3-fast": 60,  // Cine Realista con Contexto y Audio (Google Veo 3 Fast)
  "sync-lipsync": 8, // Avatar Económico Rápido (SadTalker)
  "ltx-video": 8,    // B-Roll Cinemático sin Voz (LTX-Video)
  fullVideoPerMin: 15, // Full Video Creator hasta 30 minutos (15 CR/min)
};

export const CREDIT_PACKAGES = [
  {
    id: "basic",
    name: "Starter",
    price: 9,
    originalPrice: 15,
    priceUsd: 9,
    priceLabel: "$9 USD",
    originalPriceLabel: "$15 USD",
    billingCycle: "once",
    billingNote: "Pago único • Tus créditos nunca vencen",
    costPerCreditLabel: "$0.036 / CR",
    credits: 250,
    videoEstimate: "~15 clips creativos o 1 video completo de hasta 15 min",
    videoCapacityLabel: "250 Créditos • Pago único sin suscripción",
    targetAudience: "Emprendedores y creadores que empiezan a producir contenido",
    popular: false,
    badge: "Ideal para Empezar",
    description:
      "Recarga accesible sin suscripción mensual. Perfecta para crear tus primeros Reels, anuncios con voz HD e imágenes fotorrealistas.",
    features: [
      "250 Créditos de pago único (no vencen)",
      "Estudio de Imágenes HD (Flux • 2 CR/imagen)",
      "Estudio de Voz realista en español (ElevenLabs • 3 CR)",
      "Avatar Creativo Wan 2.2 + Música IA ambiental",
      "Full Video Creator: videos narrados hasta 15 minutos",
      "Licencia comercial incluida sin marca de agua",
    ],
    entitlements: [
      "250 Créditos sin vencimiento",
      "Imágenes IA + Voz ElevenLabs + Música IA",
      "Videos cortos creativos y Full Video Creator",
      "Uso comercial libre de regalías",
    ],
  },
  {
    id: "standard",
    name: "Creador",
    price: 19,
    originalPrice: 29,
    priceUsd: 19,
    priceLabel: "$19 USD",
    originalPriceLabel: "$29 USD",
    billingCycle: "once",
    billingNote: "Pago único • Tus créditos nunca vencen",
    costPerCreditLabel: "$0.023 / CR",
    credits: 800,
    videoEstimate: "~50 clips creativos o videos largos hasta 30 minutos",
    videoCapacityLabel: "800 Créditos • Videos completos hasta 30 min",
    targetAudience: "Creadores de YouTube, TikTok, Reels y marcas activas",
    popular: true,
    badge: "⭐ Más Elegido",
    description:
      "El paquete favorito para crear videos completos de hasta 30 minutos, anuncios con Google Veo 3 Fast y contenido diario.",
    features: [
      "800 Créditos de pago único (ahorra 35% por crédito)",
      "Full Video Creator desbloqueado hasta 30 minutos",
      "Director Creativo IA (guion + escenas automáticas)",
      "Acceso a Google Veo 3 Fast, Wan 2.2 S2V y Omni-Human",
      "Integración realista de tu foto + fondo (Flux Kontext)",
      "Voz ElevenLabs HD + Música ambiental + Subtítulos",
    ],
    entitlements: [
      "800 Créditos sin vencimiento",
      "Full Video Creator hasta 30 minutos",
      "Todos los motores de Video, Imagen, Voz y Música",
      "Exportación HD con licencia comercial",
    ],
  },
  {
    id: "professional",
    name: "Pro & Agencia",
    price: 49,
    originalPrice: 69,
    priceUsd: 49,
    priceLabel: "$49 USD",
    originalPriceLabel: "$69 USD",
    billingCycle: "once",
    billingNote: "Pago único • Tus créditos nunca vencen",
    costPerCreditLabel: "$0.019 / CR",
    credits: 2500,
    videoEstimate: "~160 clips creativos o 5+ videos largos de 30 minutos",
    videoCapacityLabel: "2,500 Créditos • Producción profesional",
    targetAudience: "Agencias de marketing, canales monetizados y e-commerce",
    popular: false,
    badge: "Alto Volumen",
    description:
      "Máxima rentabilidad por crédito para agencias, marcas con pauta constante y canales de YouTube que producen a escala.",
    features: [
      "2,500 Créditos de pago único (solo $0.019 por crédito)",
      "Videos largos de hasta 30 minutos con múltiples capítulos",
      "Todos los motores cinematográficos (Veo 3 Fast, Wan 2.2, Omni-Human)",
      "Imágenes Flux Kontext para integrar productos y avatares",
      "Estudio de Voz ElevenLabs HD + Música original ilimitada por saldo",
      "Soporte prioritario y licencia comercial para clientes",
    ],
    entitlements: [
      "2,500 Créditos sin vencimiento",
      "Videos hasta 30 min + Producción para clientes",
      "Todos los estudios creativos desbloqueados",
      "Licencia comercial multi-marca",
    ],
  },
  {
    id: "business",
    name: "Estudio Empresas",
    price: 99,
    originalPrice: 149,
    priceUsd: 99,
    priceLabel: "$99 USD",
    originalPriceLabel: "$149 USD",
    billingCycle: "once",
    billingNote: "Pago único • Tus créditos nunca vencen",
    costPerCreditLabel: "$0.016 / CR",
    credits: 6000,
    videoEstimate: "~400 clips o producción masiva para equipos y empresas",
    videoCapacityLabel: "6,000 Créditos • Mejor precio por crédito",
    targetAudience: "Empresas, estudios creativos y equipos de contenido",
    popular: false,
    badge: "Mejor Valor",
    description:
      "Bolsa masiva de créditos al menor costo unitario para equipos de marketing, academias y marcas de alto volumen.",
    features: [
      "6,000 Créditos de pago único ($0.016 por crédito)",
      "Full Video Creator hasta 30 minutos por proyecto",
      "Acceso completo a Imagen, Video, Voz, Música y Director IA",
      "Procesamiento prioritario en todos los motores",
      "Licencia comercial empresarial transferible",
      "Acompañamiento dedicado para tu equipo",
    ],
    entitlements: [
      "6,000 Créditos sin vencimiento",
      "Acceso total sin límites diarios",
      "Licencia comercial empresarial completa",
    ],
  },
];

export const FREE_DEMO_PACKAGE = {
  id: "demo",
  name: "Bienvenida Gratis",
  price: 0,
  originalPrice: 0,
  priceUsd: 0,
  priceLabel: "GRATIS",
  originalPriceLabel: "",
  billingCycle: "once",
  billingNote: "Sin tarjeta • 50 créditos de regalo al registrarte",
  costPerCreditLabel: "$0",
  credits: 50,
  videoEstimate: "Prueba real: Imágenes HD + Voz ElevenLabs + 1 Video creativo",
  videoCapacityLabel: "50 Créditos gratis de bienvenida (sin tarjeta)",
  targetAudience: "Quienes quieren probar la calidad del estudio antes de recargar",
  popular: false,
  badge: "Gratis Sin Tarjeta",
  description:
    "Empieza gratis ahora mismo con 50 créditos de regalo para probar el Director IA, imágenes HD, voces en español y tu primer video creativo.",
  features: [
    "50 créditos gratis de bienvenida (sin tarjeta de crédito)",
    "Crea imágenes fotorrealistas HD (2 CR c/u)",
    "Genera locuciones en español con ElevenLabs (3 CR)",
    "Crea tu primer video creativo real con Wan 2.2 (15 CR)",
    "Recarga créditos desde $9 USD solo cuando los necesites",
  ],
  entitlements: [
    "50 créditos únicos de bienvenida",
    "Acceso a Imágenes, Voz, Música y Video",
    "Sin tarjeta ni suscripciones ocultas",
  ],
};

export function getPackageById(planId) {
  if (planId === "demo" || planId === "free") return FREE_DEMO_PACKAGE;
  const aliasMap = {
    starter: "basic",
    creator: "standard",
    pro: "professional",
  };
  const normalizedId = aliasMap[planId] || planId;
  return (
    CREDIT_PACKAGES.find((p) => p.id === normalizedId || p.id === planId) ||
    CREDIT_PACKAGES[1] // default Creador ($19)
  );
}
