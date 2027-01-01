import express from 'express';
import cors from 'cors';
import dotenv from 'dotenv';

import authRoutes from './routes/auth.js';
import batimentsRoutes from './routes/batiments.js';
import chambresRoutes from './routes/chambres.js';
import equipementsRoutes from './routes/equipements.js';
import stagiairesRoutes from './routes/stagiaires.js';
import affectationsRoutes from './routes/affectations.js';
import renovationsRoutes from './routes/renovations.js';
import signalementsRoutes from './routes/signalements.js';
import dashboardRoutes from './routes/dashboard.js';
import photosRoutes from './routes/photos.js';
import permanencesRoutes from './routes/permanences.js';
import { scopeGerant } from './middlewares/scope.js';
import { errorHandler } from './middlewares/errorHandler.js';
import documentsAppRoutes from './routes/documentsApp.js';

dotenv.config();

const app = express();

// Adresse du site autorisé (le « / » final éventuel est retiré)
// En prod sur Vercel, FRONTEND_URL peut être l'URL du site Vercel (ex: https://eiforces.vercel.app)
// En dev, on retombe sur localhost:5173
const origin = (process.env.FRONTEND_URL || 'http://localhost:5173').replace(/\/+$/, '');
app.use(cors({ origin, credentials: true }));
app.use(express.json());

app.get('/api/health', (req, res) => res.json({ status: 'ok', time: new Date().toISOString() }));

app.use('/api/auth', authRoutes);
app.use('/api/batiments', batimentsRoutes);
app.use('/api/chambres', scopeGerant('chambres'), chambresRoutes);
app.use('/api/equipements', equipementsRoutes);
app.use('/api/stagiaires', scopeGerant('stagiaires'), stagiairesRoutes);
app.use('/api/affectations', scopeGerant('affectations'), affectationsRoutes);
app.use('/api/renovations', scopeGerant('renovations'), renovationsRoutes);
app.use('/api/signalements', scopeGerant('signalements'), signalementsRoutes);
app.use('/api/dashboard', dashboardRoutes);
app.use('/api/photos', photosRoutes);
app.use('/api/permanences', permanencesRoutes);
app.use('/api/documents-app', documentsAppRoutes);

app.use((req, res) => res.status(404).json({ error: 'Route introuvable' }));
app.use(errorHandler);   // TOUJOURS en dernier

// En local (dev), on écoute le port. Sur Vercel (production), on n'écoute pas : Vercel gère l'HTTP.
const PORT = process.env.PORT || 5000;
if (process.env.NODE_ENV !== 'production' && !process.env.VERCEL) {
  app.listen(PORT, () => console.log(`API EIFORCES sur http://localhost:${PORT}`));
}

// ✅ Export de l'app pour Vercel (serverless)
export default app;