import express from 'express';
import './config/erreursAsync.js';
import cors from 'cors';
import morgan from 'morgan';
import dotenv from 'dotenv';
import { connectDB } from './config/db.js';
import authRoutes from './routes/auth.js';
import choristeRoutes from './routes/choristes.js';
import presenceRoutes from './routes/presences.js';
import chantRoutes from './routes/chants.js';
import evenementRoutes from './routes/evenements.js';
import notificationRoutes from './routes/notifications.js';
import cotisationRoutes from './routes/cotisations.js';
import programmeRoutes from './routes/programmes.js';
import audioRoutes from './routes/audio.js';
import planningRoutes from './routes/planning.js';
import messageRoutes from './routes/messages.js';
import demandeRoutes from './routes/demandes.js';
import devoirRoutes from './routes/devoirs.js';
import userRoutes from './routes/users.js';
import activiteRoutes from './routes/activite.js';
import recueilRoutes from './routes/recueils.js';
import choraleRoutes from './routes/chorale.js';
import conversationRoutes from './routes/conversations.js';
import { migrer } from './config/migrations.js';
import path from 'path';

dotenv.config();
const app = express();

app.use(cors({ origin: process.env.CLIENT_URL, credentials: true }));
app.use(express.json({ limit: '5mb' }));
app.use(morgan('dev'));
app.use('/uploads', express.static(path.join(process.cwd(), 'uploads')));

app.get('/api/health', (_, res) => res.json({ status: 'ok', app: 'Chorus App' }));

app.use('/api/auth', authRoutes);
app.use('/api/choristes', choristeRoutes);
app.use('/api/presences', presenceRoutes);
app.use('/api/chants', chantRoutes);
app.use('/api/evenements', evenementRoutes);
app.use('/api/notifications', notificationRoutes);
app.use('/api/cotisations', cotisationRoutes);
app.use('/api/programmes', programmeRoutes);
app.use('/api/audio', audioRoutes);
app.use('/api/planning', planningRoutes);
app.use('/api/messages', messageRoutes);
app.use('/api/demandes-partitions', demandeRoutes);
app.use('/api/devoirs', devoirRoutes);
app.use('/api/users', userRoutes);
app.use('/api/activite', activiteRoutes);
app.use('/api/recueils', recueilRoutes);
app.use('/api/chorale/messages', choraleRoutes);
app.use('/api/conversations', conversationRoutes);

// Gestionnaire d'erreurs
app.use((err, req, res, next) => {
  console.error(err);
  if (res.headersSent) return next(err);
  if (err.code === 'LIMIT_FILE_SIZE') return res.status(400).json({ message: 'Fichier trop volumineux' });
  // Identifiant mal formé dans l'adresse, ou données refusées par le modèle
  if (err.name === 'CastError') return res.status(404).json({ message: 'Élément introuvable' });
  if (err.name === 'ValidationError') return res.status(400).json({ message: Object.values(err.errors).map((e) => e.message).join(' · ') });
  if (err.code === 11000) return res.status(400).json({ message: 'Cet élément existe déjà' });
  res.status(500).json({ message: 'Erreur du serveur. Réessayez dans un instant.' });
});

const PORT = process.env.PORT || 5000;
connectDB().then(async () => {
  await migrer().catch((err) => console.error('Mise à niveau des données impossible :', err.message));
  app.listen(PORT, () => console.log(`🚀 Chorus App API sur http://localhost:${PORT}`));
});