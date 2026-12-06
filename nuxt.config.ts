import tailwindcss from '@tailwindcss/vite'

// Claudia 2025-12-05: dominio de producción (override con NUXT_PUBLIC_SITE_URL).
const siteUrl = process.env.NUXT_PUBLIC_SITE_URL || 'https://spacefly.io'

// https://nuxt.com/docs/api/configuration/nuxt-config
export default defineNuxtConfig({
  compatibilityDate: '2025-07-15',
  devtools: { enabled: true },

  modules: ['@nuxtjs/i18n'],

  css: ['~/assets/css/main.css'],

  // SEO básico y canónico sobre el dominio de producción.
  app: {
    head: {
      htmlAttrs: { lang: 'es' },
      title: 'Spacefly — Vuelos baratos y last minute',
      meta: [
        { charset: 'utf-8' },
        { name: 'viewport', content: 'width=device-width, initial-scale=1' },
        {
          name: 'description',
          content:
            'Spacefly compara tarifas en tiempo real y te muestra los vuelos más baratos y las salidas last minute, con un agente que caza el mejor precio.'
        },
        { property: 'og:type', content: 'website' },
        { property: 'og:site_name', content: 'Spacefly' },
        { property: 'og:title', content: 'Spacefly — Vuelos baratos y last minute' },
        {
          property: 'og:description',
          content:
            'Vuelos baratos y last minute con un agente que busca ±2 días y aeropuertos cercanos para darte el precio real.'
        },
        { property: 'og:url', content: siteUrl },
        { name: 'twitter:card', content: 'summary' }
      ],
      link: [{ rel: 'canonical', href: siteUrl }],
      // Claudia 2025-12-06: script de afiliado de Travelpayouts "Drive".
      // Va en el <head> de todas las páginas (aquí aplica a todo el sitio).
      script: [
        {
          src: 'https://emrldtp.com/NjEyMTkz.js?t=612193',
          async: true,
          'data-cmp-ab': '2'
        }
      ]
    }
  },

  vite: {
    plugins: [tailwindcss()]
  },

  // Claudia 2025-12-05: 18 idiomas (es, en + europeo ampliado).
  // Estrategia "no_prefix": el idioma se cambia sin tocar la URL.
  i18n: {
    strategy: 'no_prefix',
    defaultLocale: 'es',
    // Dominio de producción (hreflang/canónicas de idioma).
    baseUrl: siteUrl,
    lazy: true,
    langDir: 'locales',
    locales: [
      { code: 'es', language: 'es-ES', name: 'Español', file: 'es.json' },
      { code: 'en', language: 'en-GB', name: 'English', file: 'en.json' },
      { code: 'pt', language: 'pt-PT', name: 'Português', file: 'pt.json' },
      { code: 'fr', language: 'fr-FR', name: 'Français', file: 'fr.json' },
      { code: 'de', language: 'de-DE', name: 'Deutsch', file: 'de.json' },
      { code: 'it', language: 'it-IT', name: 'Italiano', file: 'it.json' },
      { code: 'nl', language: 'nl-NL', name: 'Nederlands', file: 'nl.json' },
      { code: 'ca', language: 'ca-ES', name: 'Català', file: 'ca.json' },
      { code: 'ro', language: 'ro-RO', name: 'Română', file: 'ro.json' },
      { code: 'sv', language: 'sv-SE', name: 'Svenska', file: 'sv.json' },
      { code: 'da', language: 'da-DK', name: 'Dansk', file: 'da.json' },
      { code: 'nb', language: 'nb-NO', name: 'Norsk', file: 'nb.json' },
      { code: 'fi', language: 'fi-FI', name: 'Suomi', file: 'fi.json' },
      { code: 'pl', language: 'pl-PL', name: 'Polski', file: 'pl.json' },
      { code: 'cs', language: 'cs-CZ', name: 'Čeština', file: 'cs.json' },
      { code: 'el', language: 'el-GR', name: 'Ελληνικά', file: 'el.json' },
      { code: 'ru', language: 'ru-RU', name: 'Русский', file: 'ru.json' },
      { code: 'tr', language: 'tr-TR', name: 'Türkçe', file: 'tr.json' }
    ],
    detectBrowserLanguage: {
      useCookie: true,
      cookieKey: 'idioma',
      redirectOn: 'root',
      alwaysRedirect: false
    }
  },

  // Claudia 2025-12-05: secretos y configuración sensible solo en el servidor.
  runtimeConfig: {
    // Proveedor de vuelos activo: 'mock' o 'duffel'.
    flightProvider: process.env.FLIGHT_PROVIDER || 'mock',
    // Token de Duffel (se rellenará cuando exista la cuenta). Nunca se expone al cliente.
    duffelToken: process.env.DUFFEL_TOKEN || '',
    // ID de afiliado de Travelpayouts (respaldo Aviasales cuando FLIGHT_PROVIDER=affiliate).
    travelpayoutsMarker: process.env.TRAVELPAYOUTS_MARKER || '',
    // Claudia 2025-12-07: correo de confirmación de reserva (Resend). Vacío = desactivado.
    resendApiKey: process.env.RESEND_API_KEY || '',
    emailFrom: process.env.EMAIL_FROM || '',
    emailFromName: process.env.EMAIL_FROM_NAME || '',
    // Claudia 2025-12-07: token de la ruta temporal de prueba de email. Vacío = desactivada.
    devTestToken: process.env.DEV_TEST_TOKEN || '',
    // Dominio público (URLs canónicas, enlaces absolutos). Override: NUXT_PUBLIC_SITE_URL.
    public: {
      siteUrl
    }
  },

  // Cabeceras de seguridad básicas desde el inicio.
  nitro: {
    routeRules: {
      '/**': {
        headers: {
          'X-Content-Type-Options': 'nosniff',
          'X-Frame-Options': 'DENY',
          'Referrer-Policy': 'strict-origin-when-cross-origin',
          'Permissions-Policy': 'camera=(), microphone=(), geolocation=()'
        }
      }
    }
  }
})
