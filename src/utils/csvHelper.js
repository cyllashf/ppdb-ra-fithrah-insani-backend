// src/utils/csvHelper.js
const UTF8_BOM = '\uFEFF';
const FORMULA_PREFIX_REGEX = /^[=+\-@\t\r]/;

/**
 * Mengamankan sel CSV dari formula injection (OWASP) sekaligus melakukan quoting RFC 4180.
 */
function escapeCsvCell(rawValue) {
  let str = rawValue === null || rawValue === undefined ? '' : String(rawValue);

  if (FORMULA_PREFIX_REGEX.test(str)) {
    str = `'${str}`;
  }

  const escaped = str.replace(/"/g, '""');
  return `"${escaped}"`;
}

/**
 * Membangun string CSV UTF-8 dengan BOM agar rapi dibuka di Microsoft Excel.
 * @param {object} options
 * @param {string[]} options.headers
 * @param {Array<Array<unknown>>} options.rows
 */
function buildCsv({ headers, rows }) {
  const headerLine = headers.map(escapeCsvCell).join(',');
  const dataLines = rows.map((row) => row.map(escapeCsvCell).join(','));
  return `${UTF8_BOM}${[headerLine, ...dataLines].join('\r\n')}`;
}

module.exports = {
  escapeCsvCell,
  buildCsv,
};
