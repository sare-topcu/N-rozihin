// app.json'u genişletir: web derlemesi bir alt yolda yayınlanacaksa (ör. GitHub Pages: /N-rozihin)
// EXPO_BASE_URL ortam değişkeniyle verilir. Kendi alan adında kökte yayınlanırken boş bırakılır.
module.exports = ({ config }) => ({
  ...config,
  experiments: { ...(config.experiments || {}), baseUrl: process.env.EXPO_BASE_URL || '' },
});
