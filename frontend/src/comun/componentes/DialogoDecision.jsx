import { useState } from 'react';
import { Alert, Button, Chip, Stack, TextField, Typography } from '@mui/material';
import { ApiError } from '../api/client';
import Dialogo from './Dialogo';

// Observaciones que se repiten mucho: un clic las agrega al comentario (se pueden editar después).
const FRASES = [
  'Falta desglosar la población por municipio.',
  'Las fechas no coinciden con el mes reportado.',
  'La descripción no explica qué se hizo ni con quién.',
  'Revisa el total de NNA beneficiados.',
  'La acción puntual no corresponde a la actividad.',
];

/** Confirmar "Aprobar" o "Regresar con observaciones" (el comentario es obligatorio al observar). */
export default function DialogoDecision({ tipo, nombre, onCerrar, onConfirmar }) {
  const [comentario, setComentario] = useState('');
  const [errorCampo, setErrorCampo] = useState(null);
  const [errorGeneral, setErrorGeneral] = useState(null);
  const [enviando, setEnviando] = useState(false);
  const observar = tipo === 'observar';

  const confirmar = async () => {
    if (observar && !comentario.trim()) {
      setErrorCampo('Escribe qué debe corregir la secretaría.');
      return;
    }
    setErrorCampo(null);
    setErrorGeneral(null);
    setEnviando(true);
    try {
      await onConfirmar(comentario.trim());
    } catch (e) {
      if (e instanceof ApiError && e.detalles?.comentario) setErrorCampo(e.detalles.comentario);
      else setErrorGeneral(e.message);
      setEnviando(false);
    }
  };

  return (
    <Dialogo
      abierto
      titulo={observar ? 'Regresar con observaciones' : '¿Aprobar este registro?'}
      onCerrar={onCerrar}
      acciones={
        <>
          <Button onClick={onCerrar}>Cancelar</Button>
          <Button variant="contained" color={observar ? 'error' : 'success'} loading={enviando} onClick={confirmar}>
            {observar ? 'Regresar a la secretaría' : 'Aprobar'}
          </Button>
        </>
      }
    >
      <Typography>
        {observar
          ? `«${nombre}» regresará a la secretaría para que lo corrija. Verán tu comentario al abrirlo.`
          : `«${nombre}» quedará aprobado y la secretaría ya no podrá modificarlo.`}
      </Typography>
      <TextField
        label={observar ? 'Qué debe corregir' : 'Comentario (opcional)'}
        required={observar}
        multiline
        minRows={4}
        autoFocus
        placeholder={
          observar ? 'ej. Falta desglosar la población por municipio.' : 'Opcional: una nota para el historial.'
        }
        value={comentario}
        onChange={(e) => setComentario(e.target.value)}
        error={!!errorCampo}
        helperText={errorCampo ?? `${comentario.length} / 2000`}
        slotProps={{ htmlInput: { maxLength: 2000 } }}
      />
      {observar ? (
        <Stack direction="row" sx={{ flexWrap: 'wrap', gap: 1 }} aria-label="Frases frecuentes">
          {FRASES.map((f) => (
            <Chip
              key={f}
              label={f}
              size="small"
              variant="outlined"
              disabled={comentario.includes(f)}
              onClick={() => setComentario((c) => (c.trim() ? `${c.trim()} ${f}` : f))}
            />
          ))}
        </Stack>
      ) : null}
      {errorGeneral ? <Alert severity="error">{errorGeneral}</Alert> : null}
    </Dialogo>
  );
}
