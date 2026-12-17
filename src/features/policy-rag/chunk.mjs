// Splits markdown into chunks by "## heading"
export function chunkMarkdown(text, maxChars = 900) {
  const sections = text.split(/^## /m).slice(1);
  const chunks = [];
  for (const section of sections) {
    const [headingLine, ...rest] = section.split("\n");
    const heading = headingLine.trim();
    const paragraphs = rest.join("\n").split(/\n\s*\n/).map((p) => p.trim()).filter(Boolean);
    let current = "";
    for (const p of paragraphs) {
      if (current && (current + "\n\n" + p).length > maxChars) {
        chunks.push({ heading, content: `${heading}\n${current}` });
        current = p;
      } else {
        current = current ? current + "\n\n" + p : p;
      }
    }
    if (current) chunks.push({ heading, content: `${heading}\n${current}` });
  }
  return chunks;
}
