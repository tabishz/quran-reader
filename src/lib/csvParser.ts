import type { Ayah } from '$lib/types';

export function parseCSV(csv: string): Ayah[] {
  const lines = csv.trim().split('\n');
  const header = lines[0];
  if (!header.includes('ayah')) {
    throw new Error('Invalid CSV format: missing ayah column');
  }

  const ayahs: Ayah[] = [];
  for (let i = 1; i < lines.length; i++) {
    const line = lines[i];
    const firstComma = line.indexOf(',');
    if (firstComma === -1) continue;

    const ayahNum = parseInt(line.substring(0, firstComma), 10);
    let text = line.substring(firstComma + 1);

    if (text.startsWith('"') && text.endsWith('"')) {
      text = text.slice(1, -1);
    }

    ayahs.push({ ayah: ayahNum, text });
  }

  return ayahs.sort((a, b) => a.ayah - b.ayah);
}
