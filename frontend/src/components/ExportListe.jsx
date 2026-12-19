import { useMemo, useState } from 'react';
import { Printer, FileText, ArrowLeft } from 'lucide-react';
import Modal from './Modal';
import { PanneauTexte } from './PartageTexte';
import { imprimer, texteListe } from '../utils/impression';

/**
 * Fenêtre « Imprimer / exporter » d'une liste de personnes.
 *
 * @param {object} props
 *  - titre : titre proposé pour le document
 *  - elements : personnes à lister
 *  - nom : (p) => nom affiché ; tri : (p) => clé de tri alphabétique (par défaut le nom)
 *  - champs : [{ cle, label, valeur: (p) => texte, defaut }] — informations au choix
 *  - filtres : [{ cle, label, appliquer: (liste) => liste }] — « Qui » (optionnel)
 *  - groupements : [{ cle, label, grouper: (liste) => [[titre, liste]] }] (optionnel)
 */
export default function ExportListe({ titre: titreInitial, elements, nom, tri = nom, champs, filtres = [], groupements = [], onClose }) {
  const [titre, setTitre] = useState(titreInitial);
  const [filtre, setFiltre] = useState(filtres[0]?.cle || '');
  const [groupement, setGroupement] = useState(groupements[0]?.cle || 'aucun');
  const [choisis, setChoisis] = useState(() => champs.filter((c) => c.defaut).map((c) => c.cle));
  const [numeroter, setNumeroter] = useState(true);
  const [emargement, setEmargement] = useState(false);
  const [texte, setTexte] = useState(null);

  const filtreActif = filtres.find((f) => f.cle === filtre);
  const selection = useMemo(() => {
    const l = filtreActif ? filtreActif.appliquer(elements) : elements;
    return [...l].sort((a, b) => tri(a).localeCompare(tri(b), 'fr'));
  }, [elements, filtreActif, tri]);

  const groupes = useMemo(() => {
    const g = groupements.find((x) => x.cle === groupement);
    return g ? g.grouper(selection).filter(([, l]) => l.length) : [[null, selection]];
  }, [groupements, groupement, selection]);

  const colonnes = champs.filter((c) => choisis.includes(c.cle));
  const sousTitre = [filtreActif?.label, `${selection.length} personne${selection.length > 1 ? 's' : ''}`].filter(Boolean).join(' · ');
  const basculer = (cle) => setChoisis((l) => (l.includes(cle) ? l.filter((x) => x !== cle) : [...l, cle]));

  const lancerImpression = () => {
    imprimer({
      titre,
      sousTitre,
      numeroter,
      colonnes: [{ label: 'Nom' }, ...colonnes.map((c) => ({ label: c.label })), ...(emargement ? [{ label: 'Signature', classe: 'sign' }] : [])],
      blocs: groupes.map(([g, l]) => ({
        titre: g,
        detail: g ? `${l.length}` : null,
        lignes: l.map((p) => [nom(p), ...colonnes.map((c) => c.valeur(p) || '—'), ...(emargement ? [''] : [])])
      })),
      paysage: colonnes.length > 4
    });
  };

  const preparerTexte = () => {
    setTexte(texteListe({
      titre,
      sousTitre,
      numeroter,
      groupes: groupes.map(([g, l]) => [g, l.map((p) => [nom(p), ...colonnes.map((c) => c.valeur(p)).filter(Boolean)].join(' — '))])
    }));
  };

  return (
    <Modal title="Imprimer ou exporter" onClose={onClose} size="max-w-2xl">
      {texte === null ? (
        <div className="p-6 space-y-5">
          <div>
            <label className="label">Titre du document</label>
            <input className="input" value={titre} onChange={(e) => setTitre(e.target.value)} />
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            {filtres.length > 0 && (
              <div>
                <label className="label">Qui</label>
                <select className="input" value={filtre} onChange={(e) => setFiltre(e.target.value)}>
                  {filtres.map((f) => <option key={f.cle} value={f.cle}>{f.label}</option>)}
                </select>
              </div>
            )}
            {groupements.length > 0 && (
              <div>
                <label className="label">Présentation</label>
                <select className="input" value={groupement} onChange={(e) => setGroupement(e.target.value)}>
                  {groupements.map((g) => <option key={g.cle} value={g.cle}>{g.label}</option>)}
                  <option value="aucun">Liste alphabétique</option>
                </select>
              </div>
            )}
          </div>

          <div>
            <label className="label">Informations à inclure</label>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
              {champs.map((c) => (
                <label key={c.cle} className={`flex items-center gap-2.5 p-2.5 rounded-lg border cursor-pointer text-sm transition-colors ${choisis.includes(c.cle) ? 'bg-coral-500/10 border-coral-500/40 text-cream-50' : 'border-navy-700 text-cream-300 hover:border-navy-500'}`}>
                  <input type="checkbox" checked={choisis.includes(c.cle)} onChange={() => basculer(c.cle)} />
                  {c.label}
                </label>
              ))}
            </div>
            <p className="hint">Le nom figure toujours. Sans information cochée, on obtient une simple liste de noms.</p>
          </div>

          <div className="flex flex-wrap gap-x-6 gap-y-2 text-sm text-cream-200">
            <label className="flex items-center gap-2 cursor-pointer"><input type="checkbox" checked={numeroter} onChange={(e) => setNumeroter(e.target.checked)} /> Numéroter</label>
            <label className="flex items-center gap-2 cursor-pointer"><input type="checkbox" checked={emargement} onChange={(e) => setEmargement(e.target.checked)} /> Colonne « Signature » (impression)</label>
          </div>

          <div className="surface p-3 text-sm text-cream-300">
            <strong className="text-cream-50">{selection.length}</strong> personne{selection.length > 1 ? 's' : ''}
            {groupes[0]?.[0] && <> · {groupes.map(([g, l]) => `${g} ${l.length}`).join(' · ')}</>}
          </div>

          <div className="flex flex-col sm:flex-row gap-3">
            <button type="button" onClick={preparerTexte} disabled={!selection.length} className="btn-secondary flex-1 justify-center"><FileText size={16} /> Exporter en texte</button>
            <button type="button" onClick={lancerImpression} disabled={!selection.length} className="btn-primary flex-1 justify-center"><Printer size={16} /> Imprimer / PDF</button>
          </div>
          <p className="hint text-center">Pour un PDF, choisissez « Enregistrer au format PDF » comme imprimante.</p>
        </div>
      ) : (
        <div className="p-6 space-y-4">
          <button type="button" onClick={() => setTexte(null)} className="back-link"><ArrowLeft size={16} /> Options</button>
          <PanneauTexte titre={titre} texteInitial={texte} />
        </div>
      )}
    </Modal>
  );
}
