import { Chip } from '@mui/material';
import { ESTATUS, textoEstatusRevisor } from '../estatus';

/** Pastilla de color con el estatus de un registro. */
export function ChipEstatus({ estatus, revisor }) {
  const e = ESTATUS[estatus];
  return (
    <Chip
      size="small"
      label={revisor ? textoEstatusRevisor(estatus) : e.texto}
      sx={{ bgcolor: e.fondo, color: e.color }}
    />
  );
}

const TONOS = {
  verde: ['#E6F4EA', '#1E7B34'],
  gris: ['#EEEEF2', '#45455A'],
  ambar: ['#FEF3C7', '#92400E'],
  rojo: ['#FDE2E1', '#B3261E'],
  azul: ['#E0ECFF', '#1D4ED8'],
};

/** Pastilla genérica (Activo, Inactivo, Sin asignar…). */
export function Pastilla({ texto, tono = 'gris' }) {
  const [fondo, color] = TONOS[tono];
  return <Chip size="small" label={texto} sx={{ bgcolor: fondo, color }} />;
}
