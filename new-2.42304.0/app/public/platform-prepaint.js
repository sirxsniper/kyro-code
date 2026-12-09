// Pre-paint platform flag. index.html ships data-platform="desktop" and main.jsx only writes the real host value
// after React mounts, so on Windows every html[data-platform="win32"] rule — the caption-button inset, the single
// scrollbar lane, the Segoe UI stack — arrives one frame late and the macOS layout paints first.
//
// Deliberately additive: it only ever writes the win32 value. On macOS and Linux nothing changes here, so the HTML
// keeps going desktop -> darwin exactly as before, and this file cannot alter the Mac build's first paint.
// Served from 'self' because index.html's CSP is script-src 'self' (no inline).
if (/Win/i.test(navigator.platform || '')) {
  document.documentElement.dataset.platform = "win32";
}