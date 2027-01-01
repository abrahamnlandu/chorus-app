/**
 * Impression et export des listes (choristes, dirigeants, présences).
 *
 * L'impression produit un document blanc et sobre, indépendant du thème sombre de l'application,
 * dans un cadre invisible : la fenêtre d'impression du navigateur s'ouvre et l'on choisit
 * « Enregistrer au format PDF » ou une imprimante.
 */
import { nomComplet, sectionsDe, estVoix, estInstrumentiste, groupesAppel, estApprenant, estMembre, apprentissageDe, libelleApprenant } from '../theme';

const echapper = (v) => String(v ?? '')
  .replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');

export const dateLongue = (d) => new Date(d).toLocaleDateString('fr-FR', { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' });

/* ------------------------------------------------------------------ */
/* Regroupements                                                       */
/* ------------------------------------------------------------------ */

/**
 * Membres rangés par voix (Soprano, Alto, Ténor, Basse), puis les instrumentistes par instrument
 * (Violonistes, Flûtistes…). En liste complète, un membre des deux chorales figure à sa voix.
 */
export const grouperParVoix = (choristes, section = 'Toute la chorale') => groupesAppel(choristes, section);

export const filtrerSection = (choristes, section) =>
  !section || section === 'Toute la chorale' ? choristes : choristes.filter((c) => sectionsDe(c).includes(section));

/* ------------------------------------------------------------------ */
/* Impression                                                          */
/* ------------------------------------------------------------------ */

const STYLE = `
  @page { size: A4 PORTRAIT; margin: 14mm 12mm 16mm; }
  * { box-sizing: border-box; }
  body { font-family: "Segoe UI", Roboto, Helvetica, Arial, sans-serif; color: #111827; font-size: 10.5pt; margin: 0; }
  header { border-bottom: 2px solid #1e293b; padding-bottom: 8px; margin-bottom: 14px; display: flex; justify-content: space-between; align-items: flex-end; gap: 16px; }
  .marque { font-size: 8.5pt; letter-spacing: .12em; text-transform: uppercase; color: #64748b; margin: 0 0 2px; }
  h1 { font-size: 17pt; margin: 0; color: #0f172a; }
  .sous { margin: 3px 0 0; color: #334155; }
  .imprime { font-size: 8pt; color: #64748b; text-align: right; white-space: nowrap; }
  .infos { display: flex; flex-wrap: wrap; gap: 6px 22px; margin: 0 0 12px; font-size: 9.5pt; }
  .infos b { color: #0f172a; }
  .resume { display: flex; gap: 8px; margin: 0 0 14px; flex-wrap: wrap; }
  .resume span { border: 1px solid #cbd5e1; border-radius: 4px; padding: 3px 8px; font-size: 9pt; }
  h2 { font-size: 11.5pt; margin: 16px 0 6px; padding: 4px 8px; background: #f1f5f9; border-left: 3px solid #e2725b; display: flex; justify-content: space-between; break-after: avoid; }
  h2 small { font-weight: normal; color: #475569; }
  table { width: 100%; border-collapse: collapse; }
  thead { display: table-header-group; }
  th { text-align: left; font-size: 8.5pt; text-transform: uppercase; letter-spacing: .04em; color: #475569; border-bottom: 1px solid #94a3b8; padding: 4px 6px; }
  td { border-bottom: 1px solid #e2e8f0; padding: 5px 6px; vertical-align: top; }
  tr { break-inside: avoid; }
  td.n { width: 26px; color: #64748b; text-align: right; }
  td.c, th.c { text-align: center; }
  .case { display: inline-block; width: 12px; height: 12px; border: 1.2px solid #334155; border-radius: 2px; }
  .coche { font-weight: 700; }
  td.sign { width: 110px; }
  .note { margin-top: 14px; padding: 8px 10px; border: 1px solid #e2e8f0; border-radius: 4px; white-space: pre-line; }
  .signatures { display: flex; justify-content: space-between; margin-top: 28px; gap: 40px; break-inside: avoid; }
  .signatures div { flex: 1; border-top: 1px solid #64748b; padding-top: 4px; font-size: 9pt; color: #475569; }
  footer { margin-top: 16px; font-size: 8pt; color: #94a3b8; text-align: center; }
`;

/**
 * @param {object} doc
 *  - titre, sousTitre, infos: [[libellé, valeur]], resume: [texte]
 *  - colonnes: [{ label, classe }] ; blocs: [{ titre, detail, lignes: [[cellule…]] }]
 *    une cellule est un texte, ou { html } pour du contenu déjà formaté
 *  - note, signatures: [libellé], paysage: bool, numeroter: bool (défaut true)
 */
export function imprimer(doc) {
  const numeroter = doc.numeroter !== false;
  const cellule = (v, col) => `<td class="${col?.classe || ''}">${v && typeof v === 'object' ? v.html : echapper(v)}</td>`;
  const entete = `<tr>${numeroter ? '<th></th>' : ''}${doc.colonnes.map((c) => `<th class="${c.classe || ''}">${echapper(c.label)}</th>`).join('')}</tr>`;
  let n = 0;
  const blocs = doc.blocs.map((b) => {
    if (doc.numerotationParBloc) n = 0;
    const lignes = b.lignes.map((l) => `<tr>${numeroter ? `<td class="n">${++n}</td>` : ''}${l.map((v, i) => cellule(v, doc.colonnes[i])).join('')}</tr>`).join('');
    return `${b.titre ? `<h2>${echapper(b.titre)}${b.detail ? `<small>${echapper(b.detail)}</small>` : ''}</h2>` : ''}
      <table><thead>${entete}</thead><tbody>${lignes || `<tr><td colspan="${doc.colonnes.length + 1}">Aucun</td></tr>`}</tbody></table>`;
  }).join('');

  const html = `<!DOCTYPE html><html lang="fr"><head><meta charset="utf-8"><title>${echapper(doc.titre)}</title>
    <style>${STYLE.replace('PORTRAIT', doc.paysage ? 'landscape' : 'portrait')}</style></head><body>
    <header>
      <div><p class="marque">${echapper(doc.marque || 'Chorale')}</p><h1>${echapper(doc.titre)}</h1>${doc.sousTitre ? `<p class="sous">${echapper(doc.sousTitre)}</p>` : ''}</div>
      <div class="imprime">Imprimé le ${new Date().toLocaleDateString('fr-FR')}<br>${new Date().toLocaleTimeString('fr-FR', { hour: '2-digit', minute: '2-digit' })}</div>
    </header>
    ${doc.infos?.length ? `<div class="infos">${doc.infos.filter(([, v]) => v).map(([k, v]) => `<span>${echapper(k)} : <b>${echapper(v)}</b></span>`).join('')}</div>` : ''}
    ${doc.resume?.length ? `<div class="resume">${doc.resume.map((r) => `<span>${echapper(r)}</span>`).join('')}</div>` : ''}
    ${blocs}
    ${doc.note ? `<div class="note">${echapper(doc.note)}</div>` : ''}
    ${doc.signatures?.length ? `<div class="signatures">${doc.signatures.map((s) => `<div>${echapper(s)}</div>`).join('')}</div>` : ''}
    <footer>Chorus · ${echapper(doc.titre)}</footer>
  </body></html>`;

  const cadre = document.createElement('iframe');
  cadre.setAttribute('aria-hidden', 'true');
  Object.assign(cadre.style, { position: 'fixed', right: '0', bottom: '0', width: '0', height: '0', border: '0' });
  document.body.appendChild(cadre);
  const fenetre = cadre.contentWindow;
  fenetre.document.open();
  fenetre.document.write(html);
  fenetre.document.close();
  const lancer = () => {
    fenetre.focus();
    fenetre.print();
    setTimeout(() => cadre.remove(), 1000);
  };
  // Laisse le temps au document de se mettre en page
  setTimeout(lancer, 250);
}

export const CASE = { html: '<span class="case"></span>' };
export const COCHE = { html: '<span class="coche">✔</span>' };

/* ------------------------------------------------------------------ */
/* Liste de présence                                                   */
/* ------------------------------------------------------------------ */

const libelleSection = { 'Toute la chorale': 'Toute la chorale', Voix: 'Chorale voix', Instrumentale: 'Chorale instrumentale' };

/**
 * Feuille de présence groupée par voix (ou par instrument), numérotée de bout en bout.
 * Sans « statuts » : feuille vierge à remplir pendant la séance (cases à cocher).
 * Avec « statuts » ({ idChoriste: 'present' | 'retard' | 'excuse' | 'absent' }) : liste remplie.
 */
export function imprimerFeuillePresence({ date, type, titre, section = 'Toute la chorale', dirigeant, choristes, statuts, observations, enregistrePar }) {
  const membres = filtrerSection(choristes, section);
  const groupes = grouperParVoix(membres, section);
  const rempli = !!statuts;
  const colonnes = [
    { label: 'Nom' },
    ...['Présent', 'Retard', 'Excusé', 'Absent'].map((label) => ({ label, classe: 'c' })),
    ...(rempli ? [] : [{ label: 'Observation', classe: 'sign' }])
  ];
  const ordre = ['present', 'retard', 'excuse', 'absent'];
  const compte = { present: 0, retard: 0, excuse: 0, absent: 0 };
  const blocs = groupes.map(([g, liste]) => {
    const lignes = liste.map((c) => {
      const st = statuts?.[c._id];
      if (st) compte[st]++;
      return [nomComplet(c), ...ordre.map((o) => (rempli ? (st === o ? COCHE : '') : CASE)), ...(rempli ? [] : [''])];
    });
    const presentsGroupe = rempli ? liste.filter((c) => ['present', 'retard'].includes(statuts[c._id])).length : null;
    return { titre: g, detail: rempli ? `${presentsGroupe} / ${liste.length} présents` : `${liste.length} membre${liste.length > 1 ? 's' : ''}`, lignes };
  });
  const pointes = compte.present + compte.retard + compte.absent;
  imprimer({
    titre: titre || `Liste de présence — ${type}`,
    sousTitre: `${dateLongue(date)} · ${libelleSection[section] || section}`,
    infos: [['Séance', type], ['Dirigée par', dirigeant || (rempli ? 'Non précisé' : '……………………………')], ['Pointage', enregistrePar]],
    resume: rempli
      ? [`Présents : ${compte.present + compte.retard}`, `dont en retard : ${compte.retard}`, `Excusés : ${compte.excuse}`, `Absents : ${compte.absent}`,
        `Assiduité : ${pointes ? Math.round(((compte.present + compte.retard) / pointes) * 100) : 0} % (hors excusés)`]
      : [`${membres.length} membres attendus`],
    colonnes,
    blocs,
    note: rempli ? (observations ? `Observations : ${observations}` : '') : 'Observations :\n\n\n',
    signatures: rempli ? [] : ['Le pointeur', 'Le dirigeant de la séance']
  });
}

/* ------------------------------------------------------------------ */
/* Export texte (WhatsApp, email)                                       */
/* ------------------------------------------------------------------ */

/**
 * Texte prêt à envoyer. Les titres sont en *gras* (mise en forme WhatsApp).
 * @param {{ titre, sousTitre?, groupes: [[titre, [ligne…]]], numeroter? }} d
 */
export function texteListe({ titre, sousTitre, groupes, numeroter = true }) {
  const parties = [`*${titre}*`];
  if (sousTitre) parties.push(sousTitre);
  groupes.forEach(([g, lignes, sousGroupes]) => {
    // Sous-groupes (voix ou instruments) : numérotation continue d'un groupe à l'autre
    if (sousGroupes) {
      const total = sousGroupes.reduce((n, [, l]) => n + l.length, 0);
      if (!total) return;
      let n = 0;
      const bloc = sousGroupes.filter(([, l]) => l.length)
        .map(([sg, l]) => `_${sg}_\n${l.map((x) => (numeroter ? `${++n}. ${x}` : `• ${x}`)).join('\n')}`).join('\n');
      parties.push(`*${g}* (${total})\n${bloc}`);
      return;
    }
    if (!lignes.length) return;
    const bloc = lignes.map((l, i) => (numeroter ? `${i + 1}. ${l}` : `• ${l}`)).join('\n');
    parties.push(g ? `*${g}* (${lignes.length})\n${bloc}` : bloc);
  });
  return parties.join('\n\n');
}

/* ------------------------------------------------------------------ */
/* Réglages d'export des choristes                                      */
/* ------------------------------------------------------------------ */

const dateCourte = (d) => (d ? new Date(d).toLocaleDateString('fr-FR') : '');

export const triChoriste = (c) => `${c.prenom || ''} ${c.nom || ''}`;

export const CHAMPS_CHORISTES = [
  { cle: 'pupitre', label: 'Pupitre', valeur: (c) => (estVoix(c) ? c.pupitre : ''), defaut: true },
  { cle: 'instrument', label: 'Instrument', valeur: (c) => (estInstrumentiste(c) ? c.instrument : '') },
  { cle: 'chorales', label: 'Chorale(s)', valeur: (c) => sectionsDe(c).map((s) => (s === 'Voix' ? 'Voix' : 'Instrumentale')).join(' + ') },
  { cle: 'categorie', label: 'Catégorie', valeur: (c) => (apprentissageDe(c).length ? apprentissageDe(c).map(libelleApprenant).join(' + ') : 'Membre') },
  { cle: 'telephone', label: 'Téléphone', valeur: (c) => c.telephone, defaut: true },
  { cle: 'email', label: 'Email', valeur: (c) => c.email },
  { cle: 'fonction', label: 'Fonction', valeur: (c) => (c.fonction && c.fonction !== 'Choriste' ? c.fonction : '') },
  { cle: 'etatCivil', label: 'État civil', valeur: (c) => c.etatCivil },
  { cle: 'adresse', label: 'Adresse', valeur: (c) => c.adresse },
  { cle: 'naissance', label: 'Date de naissance', valeur: (c) => dateCourte(c.dateNaissance) },
  { cle: 'adhesion', label: "Date d'adhésion", valeur: (c) => dateCourte(c.dateAdhesion) }
];

export const GROUPES_CHORISTES = [
  { cle: 'voix', label: 'Par voix, puis instrumentistes par instrument', grouper: (l) => grouperParVoix(l) },
  {
    cle: 'chorale', label: 'Par chorale',
    grouper: (l) => [['Chorale voix', l.filter((c) => estMembre(c, 'Voix'))], ['Chorale instrumentale', l.filter((c) => estMembre(c, 'Instrumentale'))],
      ['Apprenants · voix', l.filter((c) => estApprenant(c, 'Voix'))], ['Apprenants · instrumentale', l.filter((c) => estApprenant(c, 'Instrumentale'))]]
  },
  {
    cle: 'categorie', label: 'Membres et apprenants',
    grouper: (l) => [['Membres', l.filter((c) => !estApprenant(c))], ['Apprenants', l.filter((c) => estApprenant(c))]]
  },
  { cle: 'genre', label: 'Frères et sœurs', grouper: (l) => [['Frères', l.filter((c) => c.genre !== 'Sœur')], ['Sœurs', l.filter((c) => c.genre === 'Sœur')]] }
];

/* ------------------------------------------------------------------ */
/* Liste de présence enregistrée                                       */
/* ------------------------------------------------------------------ */

/** Statuts { idChoriste: statut } et liste des choristes d'une liste de présence enregistrée */
export function lirePresence(p) {
  const statuts = {};
  const tous = new Map();
  const marquer = (l, st) => (l || []).forEach((c) => { statuts[c._id] = st; tous.set(c._id, c); });
  marquer(p.choristesPresents, 'present');
  marquer(p.choristesRetard, 'retard');
  marquer(p.choristesExcuses, 'excuse');
  marquer(p.choristesAbsents, 'absent');
  return { statuts, choristes: [...tous.values()] };
}

/** Dirigeant(s) qui ont conduit la séance, invités compris */
export const dirigeantsDe = (p) => [
  ...(p.dirigeants || []).map((d) => d?.nom).filter(Boolean),
  ...(p.dirigeantsExternes || []).map((n) => `${n} (invité)`)
];
export const dirigeantDe = (p) => dirigeantsDe(p).join(', ');

/**
 * Texte d'une liste de présence : présents groupés par voix (ou par instrument),
 * numérotés de bout en bout, sans la voix à côté du nom ; puis excusés et absents.
 */
export function textePresence(p) {
  const { statuts, choristes } = lirePresence(p);
  const groupesDe = (filtre) => grouperParVoix(choristes.filter(filtre), p.section)
    .map(([g, l]) => [g, l.map((c) => (statuts[c._id] === 'retard' ? `${nomComplet(c)} (en retard)` : nomComplet(c)))]);
  const presents = choristes.filter((c) => ['present', 'retard'].includes(statuts[c._id])).length;
  const excuses = choristes.filter((c) => statuts[c._id] === 'excuse').length;
  const absents = choristes.filter((c) => statuts[c._id] === 'absent').length;
  const entete = [dateLongue(p.date), dirigeantDe(p) && `Dirigée par ${dirigeantDe(p)}`].filter(Boolean).join(' · ');
  return texteListe({
    titre: `Présences — ${p.titre || p.type}`,
    sousTitre: `${entete}\nPrésents : ${presents} · Excusés : ${excuses} · Absents : ${absents} · Assiduité : ${presents + absents ? Math.round((presents / (presents + absents)) * 100) : 0} %`,
    groupes: [
      ['Présents', null, groupesDe((c) => ['present', 'retard'].includes(statuts[c._id]))],
      ['Excusés', null, groupesDe((c) => statuts[c._id] === 'excuse')],
      ['Absents', null, groupesDe((c) => statuts[c._id] === 'absent')]
    ]
  });
}
