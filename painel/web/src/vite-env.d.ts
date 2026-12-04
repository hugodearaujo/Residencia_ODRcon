/// <reference types="vite/client" />

interface ImportMetaEnv {
  /** Versão publicada (ex.: "9c47cd1 · 06/11 22:10"), injetada no build do Docker. Indefinida no dev. */
  readonly VITE_VERSAO?: string
}

interface ImportMeta {
  readonly env: ImportMetaEnv
}
