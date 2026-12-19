import mongoose from 'mongoose';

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

  if (bilan.length) console.log(`🔧 Mise à niveau des données :\n  - ${bilan.join('\n  - ')}`);
}
