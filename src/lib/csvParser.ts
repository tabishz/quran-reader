interface CSVRow {
  ayah: number;
  text: string;
}

export function parseCSV(csv: string): CSVRow[] {
  const lines = csv.trim().split('\n');
  const header = lines[0];
  if (!header.includes('ayah')) {
    throw new Error('Invalid CSV format: missing ayah column');
  }

  const rows: CSVRow[] = [];
  for (let i = 1; i < lines.length; i++) {
    const line = lines[i];
    const firstComma = line.indexOf(',');
    if (firstComma === -1) continue;

    const ayahNum = parseInt(line.substring(0, firstComma), 10);
    let text = line.substring(firstComma + 1);

    if (text.startsWith('"') && text.endsWith('"')) {
      text = text.slice(1, -1);
    }

    rows.push({ ayah: ayahNum, text });
  }

  return rows.sort((a, b) => a.ayah - b.ayah);
}
