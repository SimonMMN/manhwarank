// Le Worker sert aussi l'interface et utilise sa propre API sur workers.dev.
const githubPagesAPI = 'https://manhwarank.simon-minyem-mi-ngui-cbe.workers.dev'
window.API_BASE = location.hostname.endsWith('.github.io') ? githubPagesAPI.replace(/\/$/, '') : ''
window.API_PENDING = location.hostname.endsWith('.github.io') && !window.API_BASE
