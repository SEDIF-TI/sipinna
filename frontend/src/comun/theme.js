import { createTheme } from '@mui/material/styles';
import { esES } from '@mui/material/locale';
import '@fontsource/montserrat/400.css';
import '@fontsource/montserrat/500.css';
import '@fontsource/montserrat/600.css';
import '@fontsource/montserrat/700.css';

// Colores tomados de los logos institucionales:
//   guinda  → "PUEBLA Gobierno del Estado" y "Sistema Estatal DIF"
//   gris    → "Familias"
//   rosa    → círculo del isotipo SIPINNA
export const GUINDA = '#730A21';
export const GRIS = '#40403F';
export const ROSA = '#D9779A';
// Paleta común para las gráficas de pastel/dona (se reutiliza en los dos reportes).
export const COLORES_PIE = [GUINDA, ROSA, '#B04A6E', GRIS];

const tema = createTheme(
  {
    palette: {
      primary: { main: GUINDA, light: '#9B2B42', dark: '#4F0616', contrastText: '#FFFFFF' },
      secondary: { main: GRIS, contrastText: '#FFFFFF' },
      error: { main: '#B3261E' },
      success: { main: '#1E7B34' },
      warning: { main: '#92400E' },
      info: { main: '#1D4ED8' },
      background: { default: '#F6F5F3', paper: '#FFFFFF' },
      text: { primary: '#1F1F1E', secondary: '#5C5C5A' },
      divider: '#E4E2DE',
    },
    typography: {
      fontFamily: '"Montserrat", "Segoe UI", Roboto, Arial, sans-serif',
      h1: { fontSize: '1.75rem', fontWeight: 700 },
      h2: { fontSize: '1.375rem', fontWeight: 700 },
      h3: { fontSize: '1.125rem', fontWeight: 700 },
      h4: { fontSize: '1rem', fontWeight: 700 },
      subtitle1: { color: '#5C5C5A' },
      button: { textTransform: 'none', fontWeight: 600 },
      overline: { fontWeight: 600, letterSpacing: '0.06em' },
    },
    shape: { borderRadius: 10 },
    components: {
      MuiButton: {
        defaultProps: { disableElevation: true },
        styleOverrides: { root: { minHeight: 40, paddingInline: 18 }, sizeSmall: { minHeight: 32, paddingInline: 12 } },
      },
      // Tarjetas planas con borde: se ven más formales que con sombra.
      MuiCard: { defaultProps: { variant: 'outlined' } },
      MuiPaper: { styleOverrides: { outlined: { borderColor: '#E4E2DE' } } },
      MuiTextField: { defaultProps: { fullWidth: true } },
      MuiTableCell: {
        styleOverrides: {
          head: {
            fontSize: '0.75rem',
            fontWeight: 600,
            textTransform: 'uppercase',
            letterSpacing: '0.04em',
            color: '#5C5C5A',
            backgroundColor: '#FAF9F7',
          },
        },
      },
      MuiChip: { styleOverrides: { root: { fontWeight: 600 } } },
      // subtitle1 se dibujaba como <h6>: rompía el orden de encabezados para los lectores de pantalla.
      MuiTypography: { defaultProps: { variantMapping: { subtitle1: 'p', subtitle2: 'p' } } },
      // Botones de opción sin elegir: texto más oscuro (el gris de MUI no llega al contraste 4.5:1).
      MuiToggleButton: { styleOverrides: { root: { color: '#4A4A48' } } },
      MuiAlert: { styleOverrides: { root: { alignItems: 'center' } } },
      MuiDialogTitle: { styleOverrides: { root: { fontWeight: 700 } } },
    },
  },
  esES, // textos internos de MUI en español ("Filas por página", "Sin opciones"…)
);

export default tema;
