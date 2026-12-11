import { useEffect, useState } from 'react';
import { Button, Typography } from '@mui/material';
import Dialogo from '../comun/componentes/Dialogo';
import { useSesion } from '../modulos/auth/AuthContext';

const MINUTOS_ANTES = 5;

/**
 * Avisa 5 minutos antes de que venza la sesión (el token dura 60 min y el backend aún no permite renovarlo).
 * Así el capturista guarda su borrador a tiempo. Si aun así vence, la copia local del formulario se conserva
 * y, al volver a entrar, regresa a la misma pantalla con la opción de recuperar lo capturado.
 */
export default function AvisoSesion() {
  const { expiraEn } = useSesion();
  const [abierto, setAbierto] = useState(false);
  const [ahora, setAhora] = useState(() => Date.now());

  useEffect(() => {
    if (!expiraEn) return;
    const falta = expiraEn - MINUTOS_ANTES * 60_000 - Date.now();
    const t = setTimeout(
      () => {
        setAhora(Date.now());
        setAbierto(true);
      },
      Math.max(0, falta),
    );
    return () => clearTimeout(t);
  }, [expiraEn]);

  // Mientras el aviso está abierto, la cuenta regresiva se actualiza cada segundo.
  useEffect(() => {
    if (!abierto) return;
    const t = setInterval(() => setAhora(Date.now()), 1000);
    return () => clearInterval(t);
  }, [abierto]);

  const restante = Math.max(0, Math.round(((expiraEn ?? 0) - ahora) / 1000));
  const mm = Math.floor(restante / 60);
  const ss = String(restante % 60).padStart(2, '0');

  return (
    <Dialogo
      abierto={abierto && restante > 0}
      titulo={`Tu sesión termina en ${mm}:${ss}`}
      ancho="xs"
      onCerrar={() => setAbierto(false)}
      acciones={
        <Button variant="contained" onClick={() => setAbierto(false)}>
          Entendido
        </Button>
      }
    >
      <Typography>
        Por seguridad, la sesión dura una hora. Si estás capturando, guarda tu borrador ahora (Ctrl+S). Si se cierra
        antes, lo que escribiste queda guardado en este equipo y al volver a entrar podrás recuperarlo.
      </Typography>
    </Dialogo>
  );
}
