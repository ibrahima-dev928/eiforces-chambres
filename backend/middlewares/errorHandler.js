/**
 * Handler global d'erreurs
 * À placer TOUJOURS en dernier dans server.js
 */
export function errorHandler(err, req, res, next) {
  console.error('❌ Erreur :', err.message);

  // Erreur Supabase
  if (err.code) {
    return res.status(400).json({
      error: err.message,
      code: err.code,
      details: err.details
    });
  }

  // Erreur custom avec status
  if (err.status) {
    return res.status(err.status).json({ error: err.message });
  }

  // Erreur générique
  res.status(500).json({ error: 'Erreur interne du serveur' });
}

/**
 * Wrapper pour gérer les erreurs des fonctions async
 */
export function asyncHandler(fn) {
  return (req, res, next) => Promise.resolve(fn(req, res, next)).catch(next);
}