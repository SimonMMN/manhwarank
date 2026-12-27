// Le Worker sert aussi l'interface et utilise sa propre API sur workers.dev.
// Une fois le Worker déployé, insérer son URL publique HTTPS entre les apostrophes.
const githubPagesAPI = ''
window.API_BASE = location.hostname.endsWith('.github.io') ? githubPagesAPI.replace(/\/$/, '') : ''
window.API_PENDING = location.hostname.endsWith('.github.io') && !window.API_BASE
