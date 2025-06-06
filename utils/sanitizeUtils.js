// utils/sanitizeUtils.js
function escapeHTML(str) {
  if (typeof str !== 'string') {
    return str;
  }
  // This is the correct mapping to prevent XSS
  const escape = {
    '&': '&amp;',
    '<': '&lt;',
    '>': '&gt;',
    '"': '&quot;',
    "'": '&#39;'
  };
  return str.replace(/[&<>"']/g, (match) => escape[match]);
}

module.exports = { escapeHTML };
