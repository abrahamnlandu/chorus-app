import { useState } from 'react';
import { Upload, FileText, Download, Eye, Trash2, Pencil, MapPin, BookOpen } from 'lucide-react';
import toast from 'react-hot-toast';
import { chantService } from '../services/chantService';
import Modal from './Modal';
import { FileDrop, ProgressUpload } from './ui';
import { FORMATS, FORMATS_DETAIL, formatTag, tailleFichier } from '../theme';
import { useAuth } from '../context/AuthContext';
import { sectionsPartitions } from '../utils/permissions';
import { LIBELLE_CHORALE } from '../utils/roles';

const PUPITRES_PARTITION = ['Tous', 'Soprano', 'Alto', 'Tenor', 'Basse', 'Instruments'];
const LIBRE = 'Partition libre';

/** Où trouver la partition, en une ligne */
export function emplacementDe(p) {
  const morceaux = [];
  if (p.recueil?.nom) morceaux.push(p.recueil.nom);
  if (p.numero) morceaux.push(`n° ${p.numero}`);
  if (p.emplacement) morceaux.push(p.emplacement);
  else if (p.recueil?.emplacement) morceaux.push(p.recueil.emplacement);
  return morceaux.join(' · ');
}

/** Une partition dans une liste : format, rangement, PDF éventuel */
export function PartitionLigne({ p, gestion, onApercu, onModifier, onSupprimer }) {
  const lieu = emplacementDe(p);
  return (
    <li className="surface p-3 flex items-center gap-3">
      <div className={`w-10 h-12 rounded-md flex items-center justify-center text-[10px] font-bold shrink-0 border ${p.url ? 'bg-rose-400/10 border-rose-400/25 text-rose-300' : 'bg-navy-750 border-navy-600 text-cream-400'}`}>
        {p.url ? 'PDF' : <BookOpen size={16} />}
      </div>
      <div className="flex-1 min-w-0">
        <div className="flex flex-wrap items-center gap-1.5">
          <p className="text-sm font-semibold text-cream-50 truncate">{p.titre || 'Partition'}</p>
          <span className={formatTag[p.format] || 'tag-muted'}>{p.format || LIBRE}</span>
        </div>
        <p className="text-xs text-cream-400 truncate mt-0.5">
          {p.pupitre && p.pupitre !== 'Tous' ? `${p.pupitre} · ` : 'Toutes les voix · '}
          {lieu ? <><MapPin size={10} className="inline -mt-0.5" /> {lieu}</> : 'Rangement non précisé'}
          {p.exemplaires ? ` · ${p.exemplaires} exemplaire${p.exemplaires > 1 ? 's' : ''}` : ''}
          {p.taille ? ` · ${tailleFichier(p.taille)}` : ''}
        </p>
      </div>
      {p.url && (
        <>
          {onApercu && <button onClick={() => onApercu(p)} className="icon-btn" title="Aperçu"><Eye size={16} /></button>}
          <a href={p.url} download={p.filename || `${p.titre}.pdf`} className="icon-btn" title="Télécharger"><Download size={16} /></a>
        </>
      )}
      {gestion && <button onClick={() => onModifier(p)} className="icon-btn" title="Modifier le classement"><Pencil size={16} /></button>}
      {gestion && <button onClick={() => onSupprimer(p)} className="icon-btn-danger" title="Supprimer"><Trash2 size={16} /></button>}
    </li>
  );
}

/**
 * Ajouter ou modifier une partition : son classement (format, recueil, numéro,
 * emplacement) et, si elle est numérisée, son fichier PDF.
 */
export default function PartitionForm({ chantId, chantTitre, partition, recueils = [], chorale, onClose, onFait }) {
  const { user } = useAuth();
  // Chorales dont l'utilisateur classe les partitions (voix, instrumentale ou les deux)
  const gerees = sectionsPartitions(user);
  const [f, setF] = useState({
    chorale: partition?.chorale || (gerees.includes(chorale) ? chorale : gerees[0] || 'Voix'),
    titre: partition?.titre || '',
    format: partition?.format || LIBRE,
    recueil: partition?.recueil?._id || partition?.recueil || '',
    numero: partition?.numero || '',
    emplacement: partition?.emplacement || '',
    exemplaires: partition?.exemplaires ?? '',
    pupitre: partition?.pupitre || 'Tous',
    fichier: null,
    retirerFichier: false
  });
  const [progres, setProgres] = useState(null);
  const libre = f.format === LIBRE;
  const recueilsDuFormat = recueils.filter((r) => r.format === f.format && r.actif !== false && (r.chorale || 'Voix') === f.chorale);

  const envoyer = async (e) => {
    e.preventDefault();
    if (!partition && !f.fichier && !f.recueil && !f.numero && !f.emplacement) {
      return toast.error('Ajoutez le PDF ou indiquez où la partition est rangée');
    }
    const fd = new FormData();
    if (f.fichier) fd.append('file', f.fichier);
    ['chorale', 'titre', 'format', 'recueil', 'numero', 'emplacement', 'exemplaires', 'pupitre'].forEach((k) => fd.append(k, f[k] ?? ''));
    if (f.retirerFichier) fd.append('retirerFichier', 'true');
    setProgres(0);
    const suivi = (p) => setProgres(Math.round((p.loaded / (p.total || 1)) * 100));
    try {
      const { data } = partition
        ? await chantService.modifierPartition(chantId, partition._id, fd, suivi)
        : await chantService.ajouterPartition(chantId, fd, suivi);
      toast.success(partition ? 'Classement mis à jour' : 'Partition classée');
      onFait(data);
    } catch (err) { toast.error(err.response?.data?.message || 'Enregistrement impossible (PDF de 30 Mo maximum)'); }
    finally { setProgres(null); }
  };

  return (
    <Modal title={partition ? 'Modifier la partition' : 'Classer une partition'} onClose={onClose} size="max-w-2xl">
      <form onSubmit={envoyer} className="p-6 space-y-5">
        {chantTitre && <p className="text-sm text-cream-400">Cantique : <span className="text-cream-100 font-semibold">{chantTitre}</span></p>}
        {gerees.length > 1 && (
          <div>
            <label className="label">Partition de la</label>
            <div className="segmented">
              {gerees.map((c) => (
                <button type="button" key={c} onClick={() => setF({ ...f, chorale: c, recueil: '' })} className={`segment ${f.chorale === c ? 'segment-active' : ''}`}>{LIBELLE_CHORALE[c]}</button>
              ))}
            </div>
          </div>
        )}

        <div>
          <label className="label">Format</label>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
            {FORMATS.map((fmt) => (
              <button type="button" key={fmt} onClick={() => setF({ ...f, format: fmt, recueil: '' })}
                className={`text-left p-3 rounded-lg border transition-colors ${f.format === fmt ? 'bg-coral-500/10 border-coral-500/50' : 'border-navy-700 hover:border-navy-500'}`}>
                <p className={`text-sm font-semibold ${f.format === fmt ? 'text-coral-200' : 'text-cream-100'}`}>{fmt}</p>
                <p className="text-xs text-cream-400">{FORMATS_DETAIL[fmt]}</p>
              </button>
            ))}
          </div>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-[1fr_140px] gap-4">
          {libre ? (
            <div>
              <label className="label">Rangée où ?</label>
              <input className="input" value={f.emplacement} onChange={(e) => setF({ ...f, emplacement: e.target.value })} placeholder="Ex. Classeur bleu, chemise 12" />
            </div>
          ) : (
            <div>
              <label className="label">Recueil</label>
              <select className="input" value={f.recueil} onChange={(e) => setF({ ...f, recueil: e.target.value })}>
                <option value="">— {recueilsDuFormat.length ? 'Choisir' : 'Aucun recueil de ce format'} —</option>
                {recueilsDuFormat.map((r) => <option key={r._id} value={r._id}>{r.nom}</option>)}
              </select>
            </div>
          )}
          <div>
            <label className="label">{libre ? 'Numéro' : 'N° ou page'}</label>
            <input className="input" value={f.numero} onChange={(e) => setF({ ...f, numero: e.target.value })} placeholder="Ex. 45" />
          </div>
        </div>
        {!libre && (
          <div>
            <label className="label">Emplacement (facultatif)</label>
            <input className="input" value={f.emplacement} onChange={(e) => setF({ ...f, emplacement: e.target.value })} placeholder="Si différent de celui du recueil" />
          </div>
        )}

        <div className="grid grid-cols-1 sm:grid-cols-[1fr_140px] gap-4">
          <div>
            <label className="label">Intitulé</label>
            <input className="input" value={f.titre} onChange={(e) => setF({ ...f, titre: e.target.value })} placeholder="Ex. Partition complète" />
          </div>
          <div>
            <label className="label">Exemplaires</label>
            <input type="number" min="0" className="input" value={f.exemplaires} onChange={(e) => setF({ ...f, exemplaires: e.target.value })} placeholder="—" />
          </div>
        </div>

        <div>
          <label className="label">Pour</label>
          <div className="flex flex-wrap gap-2">
            {PUPITRES_PARTITION.map((p) => (
              <button type="button" key={p} onClick={() => setF({ ...f, pupitre: p })}
                className={`px-3 py-1.5 rounded-lg text-sm font-medium border transition-colors ${f.pupitre === p ? 'bg-coral-500/15 border-coral-500/50 text-coral-200' : 'border-navy-700 text-cream-300 hover:border-navy-500'}`}>
                {p === 'Tous' ? 'Toutes les voix' : p}
              </button>
            ))}
          </div>
        </div>

        <div>
          <label className="label">Version numérisée (facultatif)</label>
          {partition?.url && !f.fichier && (
            <div className="surface p-3 mb-2 flex items-center gap-3">
              <FileText size={16} className="text-rose-300" />
              <span className={`text-sm flex-1 truncate ${f.retirerFichier ? 'line-through text-cream-400' : 'text-cream-100'}`}>{partition.filename || 'Fichier PDF'}</span>
              <label className="text-xs text-cream-300 flex items-center gap-2 cursor-pointer">
                <input type="checkbox" checked={f.retirerFichier} onChange={(e) => setF({ ...f, retirerFichier: e.target.checked })} /> Retirer
              </label>
            </div>
          )}
          <FileDrop
            accept="application/pdf,.pdf" file={f.fichier}
            onFile={(fichier) => setF({ ...f, fichier, retirerFichier: false, titre: f.titre || fichier.name.replace(/\.pdf$/i, '') })}
            label={partition?.url ? 'Remplacer le PDF' : 'Joindre le PDF'} hint="30 Mo maximum. Une partition papier peut être classée sans PDF."
          />
        </div>

        <ProgressUpload value={progres} />
        <div className="flex gap-3">
          <button type="button" onClick={onClose} className="btn-secondary flex-1 justify-center">Annuler</button>
          <button type="submit" disabled={progres !== null} className="btn-primary flex-1 justify-center">
            {partition ? 'Enregistrer' : <><Upload size={16} /> Classer</>}
          </button>
        </div>
      </form>
    </Modal>
  );
}
