import Notification from '../models/Notification.js';
import Choriste from '../models/Choriste.js';
import Evenement from '../models/Evenement.js';
import { sendMail } from '../config/mailer.js';

export const getAll = async (req, res) => {
  const notifs = await Notification.find()
    .populate('destinataires', 'nom prenom email')
    .populate('evenementId', 'titre date')
    .sort({ createdAt: -1 });
  res.json(notifs);
};

export const create = async (req, res) => {
  const notif = await Notification.create(req.body);
  res.status(201).json(notif);
};

export const sendNotification = async (req, res) => {
  try {
    const notif = await Notification.findById(req.params.id)
      .populate('destinataires')
      .populate('evenementId');
    
    if (!notif) return res.status(404).json({ message: 'Notification introuvable' });

    const htmlTemplate = (choriste) => `
      <div style="font-family: Arial, sans-serif; max-width: 600px; margin: auto; padding: 20px; background: #f9fafb;">
        <div style="background: linear-gradient(135deg, #7c3aed, #a78bfa); padding: 30px; border-radius: 12px 12px 0 0; text-align: center;">
          <h1 style="color: white; margin: 0; font-size: 24px;">🎵 Chorus App</h1>
        </div>
        <div style="background: white; padding: 30px; border-radius: 0 0 12px 12px;">
          <p style="color: #374151; font-size: 16px;">Bonjour <strong>${choriste.genre === "Sœur" ? "Sr." : "Fr."} ${[choriste.prenom, choriste.nom].filter(Boolean).join(" ")}</strong>,</p>
          <h2 style="color: #7c3aed; font-size: 20px; margin-top: 24px;">${notif.titre}</h2>
          <p style="color: #4b5563; line-height: 1.6; white-space: pre-line;">${notif.message}</p>
          ${notif.evenementId ? `
            <div style="background: #f5f3ff; border-left: 4px solid #7c3aed; padding: 16px; margin-top: 24px; border-radius: 6px;">
              <p style="margin: 0; color: #5b21b6; font-weight: bold;">📅 ${notif.evenementId.titre}</p>
              <p style="margin: 8px 0 0; color: #6d28d9;">Le ${new Date(notif.evenementId.date).toLocaleDateString('fr-FR', { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' })}</p>
            </div>
          ` : ''}
          <p style="color: #6b7280; font-size: 14px; margin-top: 30px;">
            Que Dieu vous bénisse 🙏<br>
            <em>L'équipe Chorus App</em>
          </p>
        </div>
      </div>
    `;

    const promises = notif.destinataires
      .filter((c) => c.email)
      .map((c) => sendMail({
        to: c.email,
        subject: `[Chorus App] ${notif.titre}`,
        html: htmlTemplate(c)
      }));

    await Promise.all(promises);
    notif.envoyee = true;
    notif.dateEnvoi = new Date();
    await notif.save();

    res.json({ message: `${promises.length} email(s) envoyé(s)`, notif });
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
};

export const remove = async (req, res) => {
  await Notification.findByIdAndDelete(req.params.id);
  res.json({ message: 'Notification supprimée' });
};

// Envoi rapide de convocation à un événement
export const convoquerEvenement = async (req, res) => {
  try {
    const { evenementId, message, titre } = req.body;
    const evenement = await Evenement.findById(evenementId);
    if (!evenement) return res.status(404).json({ message: 'Événement introuvable' });

    const choristes = await Choriste.find({ actif: true });
    const notif = await Notification.create({
      titre: titre || `Convocation: ${evenement.titre}`,
      message: message || `Vous êtes convoqué(e) pour "${evenement.titre}". Merci de confirmer votre présence.`,
      destinataires: choristes.map((c) => c._id),
      type: 'Convocation',
      evenementId
    });

    // Envoyer automatiquement
    req.params.id = notif._id;
    return sendNotification(req, res);
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
};