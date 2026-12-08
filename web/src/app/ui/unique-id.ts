let lastId = 0;

/** A document-unique id for wiring labels, hints and errors to a control. */
export function uniqueId(prefix: string): string {
  return `${prefix}-${++lastId}`;
}
