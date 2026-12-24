const DELIMITERS = [",", ";", "\t"];

function delimiterOf(text: string) {
  const counts = DELIMITERS.map(() => 0);
  let quoted = false;
  for (let i = 0; i < text.length; i++) {
    const char = text[i]!;
    if (quoted) {
      if (char !== '"') continue;
      if (text[i + 1] === '"') i++;
      else quoted = false;
    } else if (char === '"' && (i === 0 || DELIMITERS.includes(text[i - 1]!))) {
      quoted = true;
    } else if (char === "\n" || char === "\r") {
      break;
    } else if (DELIMITERS.includes(char)) {
      counts[DELIMITERS.indexOf(char)]!++;
    }
  }
  return DELIMITERS[counts.indexOf(Math.max(...counts))]!;
}

export function parseCsv(text: string): string[][] | "unclosed_quote" {
  const body = text.startsWith("\uFEFF") ? text.slice(1) : text;
  const delimiter = delimiterOf(body);
  const records: string[][] = [];
  let record: string[] = [];
  let cell = "";
  let quoted = false;
  let cellStart = 0;
  let recordStart = 0;

  for (let i = 0; i < body.length; i++) {
    const char = body[i]!;
    if (quoted) {
      if (char !== '"') cell += char;
      else if (body[i + 1] === '"') {
        cell += '"';
        i++;
      } else quoted = false;
    } else if (char === '"' && i === cellStart) {
      quoted = true;
    } else if (char === delimiter) {
      record.push(cell);
      cell = "";
      cellStart = i + 1;
    } else if (char === "\n" || char === "\r") {
      if (char === "\r" && body[i + 1] === "\n") i++;
      record.push(cell);
      records.push(record);
      record = [];
      cell = "";
      cellStart = recordStart = i + 1;
    } else {
      cell += char;
    }
  }
  if (quoted) return "unclosed_quote";
  if (recordStart < body.length) records.push([...record, cell]);
  return records;
}
