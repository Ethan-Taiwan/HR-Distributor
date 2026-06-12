import { Member } from '../types';

/**
 * Parses a CSV raw text string into descriptive Member structures.
 * Supports handling quotes, commas, and tries to smartly identify headers like "姓名", "Name", "部門".
 */
export function parseCSV(text: string): Member[] {
  const lines: string[] = [];
  let currentLine = '';
  let inQuotes = false;

  for (let i = 0; i < text.length; i++) {
    const char = text[i];
    const nextChar = text[i + 1];

    if (char === '"') {
      if (inQuotes && nextChar === '"') {
        currentLine += '"';
        i++; // Skip the second quote
      } else {
        inQuotes = !inQuotes;
      }
    } else if ((char === '\r' || char === '\n') && !inQuotes) {
      if (char === '\r' && nextChar === '\n') {
        i++;
      }
      lines.push(currentLine);
      currentLine = '';
    } else {
      currentLine += char;
    }
  }
  if (currentLine) {
    lines.push(currentLine);
  }

  const rows = lines
    .map(line => {
      const result: string[] = [];
      let cell = '';
      let quotes = false;
      for (let i = 0; i < line.length; i++) {
        const c = line[i];
        if (c === '"') {
          quotes = !quotes;
        } else if (c === ',' && !quotes) {
          result.push(cell.trim());
          cell = '';
        } else {
          cell += c;
        }
      }
      result.push(cell.trim());
      return result;
    })
    .filter(row => row.some(cell => cell !== ''));

  if (rows.length === 0) return [];

  // Determine headers if present
  const firstRow = rows[0];
  let nameIndex = 0;
  let deptIndex = -1;
  let hasHeader = false;

  const headerKeys = ['姓名', 'name', 'Name', '成員', 'member', '姓名*'];
  const deptKeys = ['部門', 'department', 'dept', 'Department', 'Dept', '組別'];

  const foundNameIndex = firstRow.findIndex(cell =>
    headerKeys.some(key => cell.toLowerCase().includes(key))
  );
  const foundDeptIndex = firstRow.findIndex(cell =>
    deptKeys.some(key => cell.toLowerCase().includes(key))
  );

  if (foundNameIndex !== -1) {
    nameIndex = foundNameIndex;
    hasHeader = true;
  }
  if (foundDeptIndex !== -1) {
    deptIndex = foundDeptIndex;
    hasHeader = true;
  }

  const dataRows = hasHeader ? rows.slice(1) : rows;

  return dataRows.map((row, idx) => {
    const name = row[nameIndex] || row[0] || `成員 ${idx + 1}`;
    const department = deptIndex !== -1 ? row[deptIndex] : undefined;
    return {
      id: `m-${Date.now()}-${idx}-${Math.random().toString(36).substr(2, 5)}`,
      name: name.replace(/^["']|["']$/g, ''),
      department: department ? department.replace(/^["']|["']$/g, '') : undefined,
    };
  });
}

/**
 * Creates CSV string from grouped names.
 */
export function exportGroupsToCSV(groups: { name: string; members: Member[] }[]): string {
  const headers = ['組別', '姓名', '部門'];
  const rows = [headers.join(',')];

  groups.forEach(group => {
    group.members.forEach(member => {
      const row = [
        `"${group.name.replace(/"/g, '""')}"`,
        `"${member.name.replace(/"/g, '""')}"`,
        `"${(member.department || '').replace(/"/g, '""')}"`
      ];
      rows.push(row.join(','));
    });
  });

  return rows.join('\n');
}
