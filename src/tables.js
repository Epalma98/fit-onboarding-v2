// Page numbers are draft placeholders. Only the local PDF picker creates image IDs.
export const tablePattern = /\[\[table:([^\]]+)\]\]/gi;

export function withTables(section, tables = []) {
  const linked = [];
  for (const [, id] of section.body.matchAll(tablePattern)) {
    const table = tables.find(t => t.id === id);
    if (!table) throw Error(`Select the original table in “${section.title}” or remove its [[table:${id}]] marker.`);
    if (!linked.includes(table)) linked.push(table);
  }
  return { ...section, tables: linked };
}

// Pasted plans often use a single newline after headings or before a list.
export function contentBlocks(text) {
  const blocks = [];
  let current;
  for (const raw of text.split(/\r?\n/)) {
    const line = raw.trim();
    if (!line) { current = null; continue; }
    const kind = line.startsWith("# ") ? "heading" : /^[-•] /.test(line) ? "list" : "text";
    if (kind === "heading" || current?.kind !== kind) {
      current = { kind, lines: [] };
      blocks.push(current);
    }
    current.lines.push(kind === "text" ? line : line.slice(2));
  }
  return blocks;
}
