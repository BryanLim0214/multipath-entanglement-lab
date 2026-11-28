/**
 * Fills the {{key}} and {{pct:key}} placeholders in the script with values from data/story.json.
 * Numbers are never typed into the script; a missing key is an error, not a blank.
 */

/**
 * Format one value for display.
 * @param {string} raw Value as written by the exporter (a string such as "0.48").
 * @param {string} mode "" for as written, "pct" for a whole percent.
 * @returns {string} Display text.
 */
export function formatValue(raw, mode) {
  if (mode === 'pct') {
    const v = Number(raw);
    if (!Number.isFinite(v)) throw new Error(`not a number: ${raw}`);
    return `${Math.round(v * 100)}%`;
  }
  // Whole numbers of five digits or more get thousands separators (32,056), years and short counts do not.
  if (/^\d{5,}$/.test(String(raw))) return Number(raw).toLocaleString('en-US');
  return String(raw);
}

/**
 * Color class for a key, so numbers wear the method colors (single path, multipath, paper).
 * @param {string} key Story key.
 * @returns {string} CSS class or "".
 */
export function keyClass(key) {
  if (/^paper/.test(key)) return 'gold';
  if (/^ext|Dead|Done/.test(key)) return 'ext';
  if (/SP(SPF|Heu|ILP|n)/.test(key)) return 'sp';
  if (/MP(Heu|ILP|n)/.test(key)) return 'mp';
  return '';
}

/**
 * Replace placeholders with values.
 * @param {string} template Script text.
 * @param {Record<string,string>} num The story.num table.
 * @param {{html?: boolean}} [opts] html wraps numbers in spans with color classes.
 * @returns {string} Filled text.
 */
export function fill(template, num, opts = {}) {
  return String(template || '').replace(/\{\{(?:(pct):)?([A-Za-z0-9]+)\}\}/g, (_, mode, key) => {
    if (!(key in num)) throw new Error(`story.json has no key "${key}"`);
    const text = formatValue(num[key], mode || '');
    if (!opts.html) return text;
    return `<span class="num ${keyClass(key)}">${text}</span>`;
  });
}

/**
 * Escape text for safe use inside HTML before placeholders are filled.
 * @param {string} s Raw text.
 * @returns {string} Escaped text.
 */
export function escapeHtml(s) {
  return String(s).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
}

/**
 * Escape, then fill with colored number spans.
 * @param {string} template Script text.
 * @param {Record<string,string>} num The story.num table.
 * @returns {string} HTML.
 */
export function fillHtml(template, num) {
  return fill(escapeHtml(template), num, { html: true });
}
