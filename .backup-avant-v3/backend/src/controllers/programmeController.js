import Programme from '../models/Programme.js';
import PDFDocument from 'pdfkit';

export const getAll = async (req, res) => {
  const programmes = await Programme.find().sort({ date: -1 });
  res.json(programmes);
};

export const getOne = async (req, res) => {
  const p = await Programme.findById(req.params.id).populate('items.chantId', 'titre tonalite paroles');
  if (!p) return res.status(404).json({ message: 'Programme introuvable' });
  res.json(p);
};

export const create = async (req, res) => {
  const p = await Programme.create({ ...req.body, creePar: req.user.id });
  res.status(201).json(p);
};

export const update = async (req, res) => {
  const p = await Programme.findByIdAndUpdate(req.params.id, req.body, { new: true });
  res.json(p);
};

export const remove = async (req, res) => {
  await Programme.findByIdAndDelete(req.params.id);
  res.json({ message: 'Programme supprimé' });
};

// Générer PDF
export const exportPDF = async (req, res) => {
  try {
    const p = await Programme.findById(req.params.id).populate('items.chantId');
    if (!p) return res.status(404).json({ message: 'Programme introuvable' });

    const doc = new PDFDocument({ size: 'A4', margin: 50 });
    res.setHeader('Content-Type', 'application/pdf');
    res.setHeader('Content-Disposition', `attachment; filename="programme-${p.date.toISOString().slice(0, 10)}.pdf"`);
    doc.pipe(res);

    // Header
    doc.rect(0, 0, doc.page.width, 120).fill('#7c3aed');
    doc.fillColor('white').fontSize(28).font('Helvetica-Bold').text('🎵 Chorus App', 50, 40);
    doc.fontSize(12).font('Helvetica').text('Programme de culte', 50, 80);

    // Infos
    doc.fillColor('#1f2937').fontSize(22).font('Helvetica-Bold').text(p.titre, 50, 150);
    doc.fontSize(12).font('Helvetica').fillColor('#6b7280');
    const dateStr = new Date(p.date).toLocaleDateString('fr-FR', { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' });
    doc.text(dateStr, 50, 180);
    if (p.heureDebut) doc.text(`De ${p.heureDebut}${p.heureFin ? ' à ' + p.heureFin : ''}`, 50, 198);

    let y = 230;
    if (p.theme) {
      doc.fillColor('#7c3aed').font('Helvetica-Bold').fontSize(11).text('THÈME', 50, y);
      doc.fillColor('#1f2937').font('Helvetica').fontSize(13).text(p.theme, 50, y + 16);
      y += 50;
    }
    if (p.verset) {
      doc.fillColor('#7c3aed').font('Helvetica-Bold').fontSize(11).text('VERSET', 50, y);
      doc.fillColor('#1f2937').font('Helvetica-Oblique').fontSize(11).text(`"${p.verset}"`, 50, y + 16, { width: 500 });
      y += 60;
    }
    if (p.predicateur || p.conducteur) {
      doc.fillColor('#7c3aed').font('Helvetica-Bold').fontSize(11).text('INTERVENANTS', 50, y);
      y += 16;
      doc.fillColor('#1f2937').font('Helvetica').fontSize(11);
      if (p.predicateur) doc.text(`Prédicateur: ${p.predicateur}`, 50, y);
      y += 16;
      if (p.conducteur) doc.text(`Conducteur: ${p.conducteur}`, 50, y);
      y += 30;
    }

    // Items
    doc.fillColor('#7c3aed').font('Helvetica-Bold').fontSize(11).text('DÉROULEMENT', 50, y);
    y += 20;
    doc.moveTo(50, y).lineTo(545, y).strokeColor('#e5e7eb').lineWidth(1).stroke();
    y += 15;

    const items = (p.items || []).sort((a, b) => (a.ordre || 0) - (b.ordre || 0));
    items.forEach((item, idx) => {
      if (y > 750) { doc.addPage(); y = 50; }
      const chant = item.chantId;
      doc.fillColor('#7c3aed').font('Helvetica-Bold').fontSize(11).text(`${idx + 1}.`, 50, y);
      doc.fillColor('#1f2937').font('Helvetica-Bold').fontSize(12).text(item.titre || chant?.titre || item.type, 70, y);
      let subY = y + 18;
      if (item.description) {
        doc.fillColor('#6b7280').font('Helvetica').fontSize(10).text(item.description, 70, subY, { width: 470 });
        subY += 16;
      }
      if (item.responsable) {
        doc.fillColor('#9ca3af').font('Helvetica-Oblique').fontSize(9).text(`Par ${item.responsable}`, 70, subY);
        subY += 16;
      }
      if (item.duree) {
        doc.fillColor('#9ca3af').font('Helvetica').fontSize(9).text(`⏱ ${item.duree} min`, 480, y);
      }
      y = subY + 10;
    });

    doc.end();
  } catch (err) {
    console.error(err);
    res.status(500).json({ message: err.message });
  }
};