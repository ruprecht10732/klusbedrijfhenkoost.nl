/**
 * Basic HTML escaping function.
 * Replaces &, <, >, ", ' with their HTML entities.
 * @param {string} str The string to escape.
 * @returns {string} The escaped string.
 */
function escapeHTML(str) {
  if (typeof str !== 'string') {
    return str; // Return non-strings as is
  }
  return str.replace(/[&<>"']/g, function(match) {
    switch (match) {
      case '&': return '&';
      case '<': return '<';
      case '>': return '>';
      case '"': return '"';
      case "'": return "'"; // Use double quotes for the return string
      default: return match;
    }
  });
}

module.exports = { escapeHTML };