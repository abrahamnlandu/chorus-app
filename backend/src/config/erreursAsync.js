/**
 * Express 4 ne transmet pas au gestionnaire d'erreurs les erreurs des fonctions « async » :
 * la promesse rejetée arrêterait le serveur. On fait suivre ces erreurs à « next ».
 */
import Layer from 'express/lib/router/layer.js';

Layer.prototype.handle_request = function handle(req, res, next) {
  const fn = this.handle;
  if (fn.length > 3) return next(); // gestionnaire d'erreurs : ignoré ici, comme dans Express
  try {
    const r = fn(req, res, next);
    if (r && typeof r.then === 'function') r.catch(next);
  } catch (err) {
    next(err);
  }
};
