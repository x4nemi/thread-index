"use client";

import { useSyncExternalStore } from "react";

// The site is a static export, so the language is picked on the client: the visitor's saved choice,
// else their browser language. The pre-rendered HTML is English and switches right after it loads.

export type Locale = "en" | "es";
export const LOCALES: readonly Locale[] = ["en", "es"];

const LOCALE_KEY = "thread-index:locale";
const listeners = new Set<() => void>();
let current: Locale | null = null;

function readLocale(): Locale {
  if (current) return current;
  const stored = window.localStorage.getItem(LOCALE_KEY);
  current = stored === "en" || stored === "es" ? stored : navigator.language.toLowerCase().startsWith("es") ? "es" : "en";
  return current;
}

export function setLocale(locale: Locale) {
  current = locale;
  try {
    window.localStorage.setItem(LOCALE_KEY, locale);
  } catch {
    // Private mode or storage full: the choice still applies until the page is reloaded.
  }
  listeners.forEach((l) => l());
}

function subscribe(listener: () => void) {
  listeners.add(listener);
  return () => listeners.delete(listener);
}

export function useLocale(): Locale {
  return useSyncExternalStore(subscribe, readLocale, () => "en");
}

/** The strings for the current language. */
export function useT(): Messages {
  return MESSAGES[useLocale()];
}

const pad = (n: number) => String(n).padStart(2, "0");

// Thread names (DMC and Anchor) stay as the makers publish them, in English.
const en = {
  pageTitle: { home: "Thread Index · DMC and Anchor floss converter", palettes: "My palettes · Thread Index" },
  language: { label: "Language", en: "English", es: "Español" },

  masthead: {
    home: "Thread Index home",
    palettes: "My palettes",
    material: "Six-strand cotton",
    footer: "THREAD INDEX / SAMPLE LIBRARY",
  },

  banner: {
    kicker: "THE EMBROIDERY FLOSS CONVERTER",
    title1: "Find your",
    title2: "thread match.",
    intro: "Compare DMC and Anchor shades and find a substitute by thread number.",
    caption: "FIG. 01  /  BOTANICAL SAMPLER",
  },

  lookup: {
    kicker: "01 / THREAD LOOKUP",
    title: "Convert a thread",
    fieldLabel: (brand: string) => `${brand} thread number`,
    convertFrom: "Convert from",
    placeholder: (example: string) => `e.g. ${example}`,
    clear: "Clear",
    find: "Find match",
    try: "Try:",
    suggested: "Suggested match",
    approximate: "APPROXIMATE",
    alsoMatch: "Also a close match for",
    savePair: "Save this pair to your palettes",
    noAnchorTitle: (dmc: string) => `No Anchor match for DMC ${dmc} yet`,
    noAnchorBody: (name: string) => `${name} isn’t in our Anchor chart yet. Enter an Anchor number, or switch back to DMC.`,
    noMatchTitle: (query: string) => `No match for “${query}”`,
    enterNumber: (brand: string) => `Enter a ${brand} number`,
    noMatchBody: "Check the number or try one of the example codes.",
    pending: (brand: string) => `${brand} match pending`,
    accuracy: "Screen colors are approximate. Check actual floss before substituting.",
  },

  library: {
    kicker: "02 / COLOR LIBRARY",
    title: "Browse thread shades",
    guideDmc: "Every DMC shade, next to its Anchor match where our chart has one.",
    guideAnchor: "Each card shows an Anchor shade next to its DMC match.",
    countDmc: (shades: number, matched: number) => `${shades} DMC SHADES · ${pad(matched)} WITH ANCHOR MATCH`,
    countAnchor: (pairs: number) => `${pad(pairs)} SHADE PAIRS`,
    pending: "Match pending",
  },

  save: {
    add: (label: string) => `Save ${label}`,
    remove: (label: string) => `Remove ${label} from saved colors`,
  },

  palettes: {
    back: "Back to converter",
    kicker: "03 / MY PALETTES",
    title: "Your thread palettes",
    intro:
      "Save shades from the library, group them into palettes and drag them into any order. Every color shows its DMC shade and the Anchor match together.",
    newPalette: "New palette",
    untitled: "Untitled palette",
    empty: "No palettes yet.",
    createFirst: "Create your first palette",

    savedKicker: "SAVED SHADES",
    savedCount: (n: number) => `${pad(n)} SAVED`,
    savedTitle: "Your saved colors",
    savedHelp: "Tap the heart on any library card to save it here, then drag a shade into a palette.",
    noSaved: "No saved colors yet.",
    browse: "Browse the library",
    noSavedEnd: "and tap the heart on a shade.",
    anchorPending: "Anchor match pending",
    dragInto: (dmc: string) => `Drag DMC ${dmc} into a palette`,
    unsave: (dmc: string) => `Remove DMC ${dmc} from saved colors`,

    drawerLabel: "Saved shades",
    drawerKicker: "SAVED · ",
    drawerHint: "Drag a shade onto a palette",

    nameLabel: "Palette name",
    colorCount: (n: number) => `${pad(n)} ${n === 1 ? "COLOR" : "COLORS"} · DMC + ANCHOR`,
    duplicate: "ALREADY IN THIS PALETTE",
    release: "RELEASE TO PLACE",
    reorderHint: "DRAG TO REORDER",
    deleteLabel: (name: string) => `Delete ${name}`,
    deleteConfirm: (name: string) => `Delete “${name}”? This can't be undone.`,
    dropHere: "Drop a saved shade here",
    addLabel: (name: string) => `Add a saved shade to ${name}`,
    pickOne: "or pick one…",
    reorder: (dmc: string) => `Reorder DMC ${dmc}`,
    removeChip: (dmc: string) => `Remove DMC ${dmc}`,
  },
};

export type Messages = typeof en;

const es: Messages = {
  pageTitle: { home: "Thread Index · Conversor de hilos DMC y Anchor", palettes: "Mis paletas · Thread Index" },
  language: { label: "Idioma", en: "English", es: "Español" },

  masthead: {
    home: "Inicio de Thread Index",
    palettes: "Mis paletas",
    material: "Algodón de seis hebras",
    footer: "THREAD INDEX / MUESTRARIO",
  },

  banner: {
    kicker: "EL CONVERSOR DE HILOS DE BORDAR",
    title1: "Encuentra tu",
    title2: "hilo equivalente.",
    intro: "Compara tonos DMC y Anchor y encuentra un sustituto por número de hilo.",
    caption: "FIG. 01  /  DECHADO BOTÁNICO",
  },

  lookup: {
    kicker: "01 / BUSCAR HILO",
    title: "Convierte un hilo",
    fieldLabel: (brand) => `Número de hilo ${brand}`,
    convertFrom: "Convertir desde",
    placeholder: (example) => `p. ej. ${example}`,
    clear: "Borrar",
    find: "Buscar",
    try: "Prueba:",
    suggested: "Equivalencia sugerida",
    approximate: "APROXIMADO",
    alsoMatch: "También se parece a",
    savePair: "Guarda este par en tus paletas",
    noAnchorTitle: (dmc) => `Aún no hay equivalente Anchor para DMC ${dmc}`,
    noAnchorBody: (name) =>
      `${name} todavía no está en nuestra tabla de Anchor. Escribe un número Anchor o vuelve a DMC.`,
    noMatchTitle: (query) => `Sin resultados para “${query}”`,
    enterNumber: (brand) => `Escribe un número ${brand}`,
    noMatchBody: "Revisa el número o prueba uno de los códigos de ejemplo.",
    pending: (brand) => `Equivalente ${brand} pendiente`,
    accuracy: "Los colores en pantalla son aproximados. Compara con el hilo real antes de sustituir.",
  },

  library: {
    kicker: "02 / CATÁLOGO DE COLORES",
    title: "Explora los tonos",
    guideDmc: "Todos los tonos DMC, junto a su equivalente Anchor cuando nuestra tabla lo tiene.",
    guideAnchor: "Cada tarjeta muestra un tono Anchor junto a su equivalente DMC.",
    countDmc: (shades, matched) => `${shades} TONOS DMC · ${pad(matched)} CON EQUIVALENTE ANCHOR`,
    countAnchor: (pairs) => `${pad(pairs)} PARES DE TONOS`,
    pending: "Equivalente pendiente",
  },

  save: {
    add: (label) => `Guardar ${label}`,
    remove: (label) => `Quitar ${label} de los colores guardados`,
  },

  palettes: {
    back: "Volver al conversor",
    kicker: "03 / MIS PALETAS",
    title: "Tus paletas de hilos",
    intro:
      "Guarda tonos del catálogo, agrúpalos en paletas y arrástralos en el orden que quieras. Cada color muestra su tono DMC y el equivalente Anchor juntos.",
    newPalette: "Nueva paleta",
    untitled: "Paleta sin nombre",
    empty: "Todavía no tienes paletas.",
    createFirst: "Crea tu primera paleta",

    savedKicker: "TONOS GUARDADOS",
    savedCount: (n) => `${pad(n)} ${n === 1 ? "GUARDADO" : "GUARDADOS"}`,
    savedTitle: "Tus colores guardados",
    savedHelp: "Toca el corazón de cualquier tarjeta del catálogo para guardarla aquí y luego arrastra el tono a una paleta.",
    noSaved: "Aún no tienes colores guardados.",
    browse: "Explora el catálogo",
    noSavedEnd: "y toca el corazón de un tono.",
    anchorPending: "Equivalente Anchor pendiente",
    dragInto: (dmc) => `Arrastrar DMC ${dmc} a una paleta`,
    unsave: (dmc) => `Quitar DMC ${dmc} de los colores guardados`,

    drawerLabel: "Tonos guardados",
    drawerKicker: "GUARDADOS · ",
    drawerHint: "Arrastra un tono a una paleta",

    nameLabel: "Nombre de la paleta",
    colorCount: (n) => `${pad(n)} ${n === 1 ? "COLOR" : "COLORES"} · DMC + ANCHOR`,
    duplicate: "YA ESTÁ EN ESTA PALETA",
    release: "SUELTA PARA COLOCAR",
    reorderHint: "ARRASTRA PARA ORDENAR",
    deleteLabel: (name) => `Eliminar ${name}`,
    deleteConfirm: (name) => `¿Eliminar “${name}”? No se puede deshacer.`,
    dropHere: "Suelta aquí un tono guardado",
    addLabel: (name) => `Añadir un tono guardado a ${name}`,
    pickOne: "o elige uno…",
    reorder: (dmc) => `Reordenar DMC ${dmc}`,
    removeChip: (dmc) => `Quitar DMC ${dmc}`,
  },
};

const MESSAGES: Record<Locale, Messages> = { en, es };
