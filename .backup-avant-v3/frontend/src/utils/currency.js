// Monnaies utilisées par la chorale (RD Congo)
export const DEVISES = {
  CDF: { code: 'CDF', label: 'Franc congolais', symbole: 'FC', decimales: 0, montantDefaut: 5000 },
  USD: { code: 'USD', label: 'Dollar américain', symbole: '$', decimales: 2, montantDefaut: 2 }
};

export const DEVISE_DEFAUT = 'CDF';

/** formatMontant(5000, 'CDF') → "5 000 FC" ; formatMontant(2, 'USD') → "2,00 $" */
export function formatMontant(montant, devise = DEVISE_DEFAUT) {
  const d = DEVISES[devise] || DEVISES[DEVISE_DEFAUT];
  const n = Number(montant || 0).toLocaleString('fr-FR', {
    minimumFractionDigits: d.decimales,
    maximumFractionDigits: d.decimales
  });
  return `${n} ${d.symbole}`;
}
