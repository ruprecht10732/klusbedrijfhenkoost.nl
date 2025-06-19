
function escapeHTML(str) {
  if (typeof str !== 'string') {
    return str;
  }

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
