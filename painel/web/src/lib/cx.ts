export type ClassValue = string | number | bigint | boolean | null | undefined

/** Junta classes ignorando valores falsos. Sem merge: evite passar classes que brigam com as do componente. */
export function cx(...classes: ClassValue[]): string {
  return classes.filter((c): c is string => typeof c === 'string' && c.length > 0).join(' ')
}
