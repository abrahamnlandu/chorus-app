import mongoose from 'mongoose';
import { ANCIENS_FORMATS } from '../models/Recueil.js';

/**
 * Mises à niveau des données existantes, exécutées au démarrage.
 * Chaque étape est idempotente : la relancer ne change rien.
 */
export async function migrer() {
  const db = mongoose.connection.db;
  const bilan = [];

  // 1. Choristes : « section » (une seule chorale) → « sections » (une ou deux)
  const choristes = db.collection('choristes');
  for (const s of ['Voix', 'Instrumentale']) {
    const r = await choristes.updateMany(
      { sections: { $exists: false }, section: s },
      { $set: { sections: [s] }, $unset: { section: '' } }
    );
    if (r.modifiedCount) bilan.push(`${r.modifiedCount} choriste(s) ${s.toLowerCase()} migré(s)`);
  }
  const sansSection = await choristes.updateMany({ sections: { $exists: false } }, { $set: { sections: ['Voix'] } });
  if (sansSection.modifiedCount) bilan.push(`${sansSection.modifiedCount} choriste(s) rattaché(s) à la chorale voix`);
  // Les dirigeants appartiennent d'office aux deux chorales
  const dirigeants = await choristes.updateMany(
    { fonction: { $in: ['Dirigeant', 'Dirigeant responsable'] }, sections: { $not: { $all: ['Voix', 'Instrumentale'] } } },
    { $set: { sections: ['Voix', 'Instrumentale'] } }
  );
  if (dirigeants.modifiedCount) bilan.push(`${dirigeants.modifiedCount} dirigeant(s) inscrit(s) dans les deux chorales`);

  // 2. Comptes « chef » → « dirigeant »
  const chefs = await db.collection('users').updateMany({ role: 'chef' }, { $set: { role: 'dirigeant' } });
  if (chefs.modifiedCount) bilan.push(`${chefs.modifiedCount} compte(s) « chef » renommé(s) en « dirigeant »`);

  // 3. Planning : nouveaux statuts (affectation par le dirigeant responsable)
  const seances = db.collection('seances');
  const renommages = [
    [{ statut: 'À pourvoir' }, 'À affecter'],
    [{ statut: 'Remplaçant recherché' }, 'Remplaçant à désigner']
  ];
  for (const [filtre, statut] of renommages) {
    const r = await seances.updateMany(filtre, { $set: { statut } });
    if (r.modifiedCount) bilan.push(`${r.modifiedCount} séance(s) passée(s) au statut « ${statut} »`);
  }

  // 4. Partitions déjà déposées : classées « Partition libre » par défaut
  const r = await db.collection('chants').updateMany(
    { 'partitions.0': { $exists: true }, 'partitions.format': { $exists: false } },
    { $set: { 'partitions.$[p].format': 'Partition libre' } },
    { arrayFilters: [{ 'p.format': { $exists: false } }] }
  );
  if (r.modifiedCount) bilan.push(`${r.modifiedCount} cantique(s) : partitions classées « Partition libre »`);

  // 5. Soumissions existantes : visibles par tous les dirigeants
  await db.collection('soumissions').updateMany({ destinataire: { $exists: false } }, { $set: { destinataire: { mode: 'tous' } } });

  // Étapes à n'exécuter qu'une fois : on note leur passage
  const faites = db.collection('chorus_migrations');
  const uneFois = async (nom, etape) => {
    if (await faites.findOne({ _id: nom })) return;
    await etape();
    await faites.insertOne({ _id: nom, le: new Date() });
  };

  // 6. Planning par chorale : les séances existantes sont celles de la chorale voix
  await uneFois('seances-chorale-voix', async () => {
    const r = await seances.updateMany({ section: 'Toute la chorale' }, { $set: { section: 'Voix' } });
    if (r.modifiedCount) bilan.push(`${r.modifiedCount} séance(s) rattachée(s) au planning de la chorale voix`);
  });

  // 7. Listes de présence : un dirigeant → plusieurs dirigeants
  const presences = db.collection('presences');
  for (const p of await presences.find({ $or: [{ dirigeant: { $exists: true } }, { dirigeantExterne: { $exists: true } }] }).toArray()) {
    await presences.updateOne({ _id: p._id }, {
      $set: { dirigeants: p.dirigeant ? [p.dirigeant] : [], dirigeantsExternes: p.dirigeantExterne ? [p.dirigeantExterne] : [] },
      $unset: { dirigeant: '', dirigeantExterne: '' }
    });
    bilan.push('liste de présence : dirigeant converti');
  }

  // 8. Cantiques chantés : liste simple → morceaux, chacun avec son dirigeant
  for (const s of await seances.find({ 'compteRendu.chants': { $exists: true } }).toArray()) {
    const cr = s.compteRendu;
    const morceaux = [
      ...(cr.chants || []).map((chant) => ({ chant, dirigeant: cr.dirigeant || undefined, dirigeantExterne: cr.dirigeantExterne || undefined })),
      ...(cr.autresChants || []).map((titre) => ({ titre, dirigeant: cr.dirigeant || undefined, dirigeantExterne: cr.dirigeantExterne || undefined }))
    ];
    await seances.updateOne({ _id: s._id }, {
      $set: {
        'compteRendu.morceaux': morceaux,
        'compteRendu.dirigeants': cr.dirigeant ? [cr.dirigeant] : [],
        'compteRendu.dirigeantsExternes': cr.dirigeantExterne ? [cr.dirigeantExterne] : []
      },
      $unset: { 'compteRendu.chants': '', 'compteRendu.autresChants': '', 'compteRendu.dirigeant': '', 'compteRendu.dirigeantExterne': '' }
    });
    bilan.push('cantiques chantés : liste convertie');
  }

  // 9. Discussions : l'ancienne discussion commune devient la discussion générale
  const canal = await db.collection('messages').updateMany({ canal: 'chorale' }, { $set: { canal: 'general' } });
  if (canal.modifiedCount) bilan.push(`${canal.modifiedCount} message(s) placé(s) dans la discussion générale`);

  // 10. Gestionnaires des partitions : chorale voix par défaut
  await db.collection('users').updateMany({ role: 'partitions', 'chorales.0': { $exists: false } }, { $set: { chorales: ['Voix'] } });

  // 11. Formats de partitions : Recueil Hymne, Recueil agrafé, Farde étui, Partition libre
  await uneFois('formats-partitions-v2', async () => {
    for (const [ancien, nouveau] of Object.entries(ANCIENS_FORMATS)) {
      const r1 = await db.collection('recueils').updateMany({ format: ancien }, { $set: { format: nouveau } });
      const r2 = await db.collection('chants').updateMany({ 'partitions.format': ancien }, { $set: { 'partitions.$[p].format': nouveau } }, { arrayFilters: [{ 'p.format': ancien }] });
      const r3 = await db.collection('demandepartitions').updateMany({ format: ancien }, { $set: { format: nouveau } });
      const n = r1.modifiedCount + r2.modifiedCount + r3.modifiedCount;
      if (n) bilan.push(`format « ${ancien} » → « ${nouveau} » (${n})`);
    }
  });

  // 12. Instruments de la chorale : guitare rythmique et guitare basse → guitare
  await uneFois('instruments-v2', async () => {
    const r = await db.collection('choristes').updateMany({ instrument: { $in: ['Guitare rythmique', 'Guitare basse', 'Guitare solo'] } }, { $set: { instrument: 'Guitare' } });
    if (r.modifiedCount) bilan.push(`${r.modifiedCount} instrumentiste(s) : instrument « Guitare »`);
  });

  // 13. Horaires de la chorale voix : séances à venir créées avec les anciens horaires types
  await uneFois('horaires-voix-v2', async () => {
    const debut = new Date(); debut.setUTCHours(0, 0, 0, 0);
    const horaires = [
      ['Répétition du mardi', [''], '15:30 – 17:30'],
      ['Culte du mercredi', ['', '15:00'], '15:45 – 16:00'],
      ['Culte du jeudi', [''], '15:45 – 16:00'],
      ['Culte du dimanche', [''], '08:20 – 08:45'],
      ['Répétition après le culte', ['', 'Après le culte'], '13:00 – 15:00']
    ];
    let n = 0;
    for (const [titre, anciennes, heure] of horaires) {
      const r = await seances.updateMany(
        { section: 'Voix', titre, heure: { $in: [...anciennes, null] }, date: { $gte: debut } },
        { $set: { heure, ...(titre === 'Répétition après le culte' && { titre: 'Répétition du dimanche' }) } }
      );
      n += r.modifiedCount;
    }
    if (n) bilan.push(`${n} séance(s) à venir : horaires de la chorale voix mis à jour`);
  });

  if (bilan.length) console.log(`🔧 Mise à niveau des données :\n  - ${bilan.join('\n  - ')}`);
}
