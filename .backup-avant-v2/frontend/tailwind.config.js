/** Chorus App — thème sombre Bleu marine · Crème · Corail */
export default {
  // relative: true → chemins résolus depuis ce fichier, pas depuis le dossier de lancement
  content: { relative: true, files: ['./index.html', './src/**/*.{js,jsx}'] },
  theme: {
    extend: {
      colors: {
        // Bleu marine : fonds et surfaces (950 = le plus profond)
        navy: {
          950: '#060C18',
          900: '#0A1426',
          850: '#0E1A30',
          800: '#13223D',
          750: '#182B4A',
          700: '#1F3558',
          600: '#2B4670',
          500: '#3E5D8F',
          400: '#6A84AE',
          300: '#97AACA'
        },
        // Crème : textes (blanc cassé tirant vers le jaune pâle)
        cream: {
          50: '#FFFDF4',
          100: '#FBF5E3',
          200: '#F3EAD0',
          300: '#E2D6B4',
          400: '#C4B791',
          500: '#9C916F'
        },
        // Corail : accent principal / actions
        coral: {
          200: '#FFD3C7',
          300: '#FFB09C',
          400: '#FF8D74',
          500: '#F5714F',
          600: '#E0573A',
          700: '#B8432B'
        },
        // Couleurs d'état, adoucies pour fond sombre
        sage: { 300: '#A9DDBF', 400: '#7FC8A0', 500: '#5BAF84' },
        sky: { 300: '#A8CCF0', 400: '#7DB0E6' },
        gold: { 300: '#F3D88C', 400: '#E8C163' },
        rose: { 300: '#F7A4AC', 400: '#EF7A86', 500: '#E05666' }
      },
      fontFamily: {
        sans: ['Inter', '-apple-system', 'BlinkMacSystemFont', 'Segoe UI', 'sans-serif'],
        display: ['Fraunces', 'Georgia', 'serif']
      },
      boxShadow: {
        card: '0 1px 0 0 rgba(251,245,227,0.04) inset, 0 8px 24px -12px rgba(0,0,0,0.6)',
        glow: '0 8px 24px -8px rgba(245,113,79,0.55)'
      }
    }
  },
  plugins: []
};
