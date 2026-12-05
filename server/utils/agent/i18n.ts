// Claudia 2025-12-05: Traducción en el servidor para el motor de reglas.
// Reutiliza los mismos ficheros de idioma que el cliente (i18n/locales/*.json).

import es from '../../../i18n/locales/es.json'
import en from '../../../i18n/locales/en.json'
import pt from '../../../i18n/locales/pt.json'
import fr from '../../../i18n/locales/fr.json'
import de from '../../../i18n/locales/de.json'
import it from '../../../i18n/locales/it.json'
import nl from '../../../i18n/locales/nl.json'
import ca from '../../../i18n/locales/ca.json'
import ro from '../../../i18n/locales/ro.json'
import sv from '../../../i18n/locales/sv.json'
import da from '../../../i18n/locales/da.json'
import nb from '../../../i18n/locales/nb.json'
import fi from '../../../i18n/locales/fi.json'
import pl from '../../../i18n/locales/pl.json'
import cs from '../../../i18n/locales/cs.json'
import el from '../../../i18n/locales/el.json'
import ru from '../../../i18n/locales/ru.json'
import tr from '../../../i18n/locales/tr.json'

type Dict = Record<string, unknown>

const LOCALES: Record<string, Dict> = {
  es, en, pt, fr, de, it, nl, ca, ro, sv, da, nb, fi, pl, cs, el, ru, tr
}

/** Códigos de idioma soportados (debe coincidir con nuxt.config.ts). */
export const SUPPORTED_LOCALES = Object.keys(LOCALES)

export function isSupportedLocale(locale: string): boolean {
  return Boolean(LOCALES[locale])
}

function lookup(dict: Dict, key: string): unknown {
  return key.split('.').reduce<unknown>((acc, part) => {
    if (acc && typeof acc === 'object') return (acc as Dict)[part]
    return undefined
  }, dict)
}

/** Traduce una clave con marcadores {param}. Cae a español si falta. */
export function translate(
  locale: string,
  key: string,
  params: Record<string, string | number> = {}
): string {
  let value = lookup(LOCALES[locale] ?? es, key)
  if (typeof value !== 'string') value = lookup(es, key)
  if (typeof value !== 'string') return key
  return value.replace(/\{(\w+)\}/g, (_, name: string) =>
    params[name] !== undefined ? String(params[name]) : `{${name}}`
  )
}

/** Devuelve una lista de cadenas traducidas (para arrays como los ejemplos). */
export function translateList(locale: string, key: string): string[] {
  const value = lookup(LOCALES[locale] ?? es, key) ?? lookup(es, key)
  return Array.isArray(value) ? (value as string[]) : []
}
