export const UTF8_BOM = '\uFEFF';

const FORMULA_PREFIX_RE = /^[=+\-@\t\r]/;

/**
 * Escape a cell value for CSV export with formula-injection hardening.
 * @param {*} value
 * @returns {string}
 */
export const escapeCsv = (value) => {
  if (value === null || value === undefined) {
    return '""';
  }
  let str = String(value);
  if (FORMULA_PREFIX_RE.test(str)) {
    str = `'${str}`;
  }
  return `"${str.replace(/"/g, '""')}"`;
};

/**
 * Build a UTF-8 BOM CSV string from headers and row matrices.
 * @param {string[]} headers
 * @param {Array<Array<*>>} rows
 * @returns {string}
 */
export const buildCsv = (headers, rows) => {
  const headerLine = headers.join(',');
  const dataLines = rows.map((row) => row.map((cell) => escapeCsv(cell)).join(','));
  return `${UTF8_BOM}${[headerLine, ...dataLines].join('\n')}`;
};
