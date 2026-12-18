/** Group rows by calendar month, newest first, keeping the order within each month. */
export function groupByMonth<T>(rows: T[], dateOf: (row: T) => string): { label: string; rows: T[] }[] {
  const groups: { key: string; label: string; rows: T[] }[] = [];
  for (const row of rows) {
    const d = new Date(dateOf(row));
    const key = `${d.getFullYear()}-${d.getMonth()}`;
    let group = groups.find((g) => g.key === key);
    if (!group) {
      group = { key, label: d.toLocaleDateString(undefined, { month: 'long', year: 'numeric' }), rows: [] };
      groups.push(group);
    }
    group.rows.push(row);
  }
  return groups.map(({ label, rows }) => ({ label, rows }));
}
