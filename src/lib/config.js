const config = {
  appName: "UGCore Studio",
  auth: {
    secret: process.env.NEXTAUTH_SECRET,
    url: process.env.NEXTAUTH_URL || "http://localhost:3000",
    webhook_url: process.env.WEBHOOK_URL || process.env.NEXTAUTH_URL || "http://localhost:3000",
  },
  stripe: {
    publishableKey: process.env.NEXT_PUBLIC_STRIPE_PUBLISHABLE_KEY,
    secretKey: process.env.STRIPE_SECRET_KEY,
    webhookSecret: process.env.STRIPE_WEBHOOK_SECRET,
    plans: {
      basic:        { id: "basic",        name: "Starter",          credits: 250,  price: 900  },
      standard:     { id: "standard",     name: "Creador",          credits: 800,  price: 1900 },
      pro:          { id: "professional", name: "Pro & Agencia",    credits: 2500, price: 4900 },
      professional: { id: "professional", name: "Pro & Agencia",    credits: 2500, price: 4900 },
      business:     { id: "business",     name: "Estudio Empresas", credits: 6000, price: 9900 },
    },
  },
  ai: {
    apiKey: process.env.UGC_API_KEY || process.env.MUAPIAPP_API_KEY,
    generationCost: 10,
    model: "gpt-4o",
  },
};

export default config;
