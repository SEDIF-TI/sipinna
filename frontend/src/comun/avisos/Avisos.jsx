import { createContext, useCallback, useContext, useEffect, useRef, useState } from 'react';
import { useNavigate } from 'react-router';
import { Badge, Box, Button, IconButton, Popover, Stack, Typography } from '@mui/material';
import CheckCircleOutlineRounded from '@mui/icons-material/CheckCircleOutlineRounded';
import ErrorOutlineRounded from '@mui/icons-material/ErrorOutlineRounded';
import InfoOutlined from '@mui/icons-material/InfoOutlined';
import CloseRounded from '@mui/icons-material/CloseRounded';
import NotificationsNoneRounded from '@mui/icons-material/NotificationsNoneRounded';

/**
 * Avisos tipo "gota": caen del encabezado, se abren con el texto y se van solos.
 *
 * Reglas:
 * - exito / info: se van solos. Duran según el largo del texto (3.5 s + 60 ms por letra, máx. 10 s)
 *   y se pausan mientras el mouse está encima.
 * - error: NO se van solos; llevan ✕, porque ahí el usuario tiene que hacer algo.
 * - Todos quedan en el historial de la campana, para que nada se pierda si la gota ya se fue.
 * Lo que describe un ESTADO (periodo abierto, sin secretaría…) no es aviso: se queda fijo en la pantalla.
 * - Cada cuenta tiene su propio historial (`dueno`): si en la misma pestaña sale el admin y entra
 *   un capturista, el capturista no ve los avisos del admin.
 *
 * @typedef {'exito' | 'info' | 'error'} TipoAviso
 * @typedef {{ texto: string, ruta: string }} AccionAviso
 * @typedef {{ id: string, texto: string, tipo: TipoAviso, accion?: AccionAviso, grupo?: string, hora: string }} Aviso
 */

const TIPOS = {
  exito: { Icono: CheckCircleOutlineRounded, color: 'success.main' },
  info: { Icono: InfoOutlined, color: 'info.main' },
  error: { Icono: ErrorOutlineRounded, color: 'error.main' },
};
const CLAVE_HISTORIAL = 'sipinna.avisos';
const claveDe = (dueno) => `${CLAVE_HISTORIAL}.${dueno ?? 'sin-sesion'}`;
const MAXIMO_HISTORIAL = 30;
const duracionDe = (texto) => Math.min(10000, 3500 + texto.length * 60);

// El historial sobrevive a una recarga de la página (sessionStorage), pero no a cerrar la pestaña.
const leerHistorial = (dueno) => {
  try {
    return JSON.parse(sessionStorage.getItem(claveDe(dueno))) ?? [];
  } catch {
    return [];
  }
};

const AvisosContext = createContext(null);
let contador = 0;

/** Úsalo con key={dueno}: al cambiar de cuenta se monta de nuevo, con el historial de esa cuenta. */
export function AvisosProvider({ dueno, children }) {
  const [historial, setHistorial] = useState(() => leerHistorial(dueno));
  const [noLeidos, setNoLeidos] = useState(0);
  const [cola, setCola] = useState([]);

  useEffect(() => {
    try {
      sessionStorage.setItem(claveDe(dueno), JSON.stringify(historial));
    } catch {
      // Sin almacenamiento (modo privado): el historial vive solo en memoria.
    }
  }, [dueno, historial]);

  /**
   * avisar('Borrador guardado') · avisar('No se pudo guardar', { tipo: 'error' })
   * `grupo`: un aviso nuevo del mismo grupo reemplaza a los que siguen en la fila (ej. 'periodo':
   * si se abre el periodo, ya no tiene caso mostrar el "No hay un periodo abierto" que esperaba turno).
   */
  const avisar = useCallback((texto, { tipo = 'exito', accion, grupo } = {}) => {
    const aviso = {
      // Único aunque se recargue la página (el historial guarda ids de antes).
      id: `${Date.now()}-${++contador}`,
      texto,
      tipo,
      accion,
      grupo,
      hora: new Date().toLocaleTimeString('es-MX', { hour: '2-digit', minute: '2-digit' }),
    };
    setHistorial((h) => [aviso, ...h].slice(0, MAXIMO_HISTORIAL));
    setNoLeidos((n) => n + 1);
    setCola((c) => [...(grupo ? c.filter((x) => x.grupo !== grupo) : c), aviso]);
  }, []);

  const quitarActual = useCallback(() => setCola((c) => c.slice(1)), []);

  const valor = { avisar, historial, noLeidos, marcarLeidos: () => setNoLeidos(0) };
  return (
    <AvisosContext.Provider value={valor}>
      {children}
      {/* Uno a la vez: si llegan dos seguidos, hacen fila. */}
      {cola[0] ? <Gota key={cola[0].id} aviso={cola[0]} onTerminar={quitarActual} /> : null}
    </AvisosContext.Provider>
  );
}

export function useAvisar() {
  const ctx = useContext(AvisosContext);
  if (!ctx) throw new Error('useAvisar debe usarse dentro de <AvisosProvider>');
  return ctx.avisar;
}

/** La gota: un círculo cae, se estira con el texto, espera y regresa por donde vino. */
function Gota({ aviso, onTerminar }) {
  const navigate = useNavigate();
  const [fase, setFase] = useState('arriba'); // arriba → cae → abierta → cerrando
  const restante = useRef(duracionDe(aviso.texto));
  const inicio = useRef(0);
  const reloj = useRef(null);
  const fijo = aviso.tipo === 'error';
  const { Icono, color } = TIPOS[aviso.tipo];

  const cerrar = useCallback(() => {
    clearTimeout(reloj.current);
    setFase('cerrando');
    setTimeout(onTerminar, 420);
  }, [onTerminar]);

  const correr = useCallback(() => {
    inicio.current = Date.now();
    clearTimeout(reloj.current);
    reloj.current = setTimeout(cerrar, restante.current);
  }, [cerrar]);

  useEffect(() => {
    const t1 = setTimeout(() => setFase('cae'), 20);
    const t2 = setTimeout(() => {
      setFase('abierta');
      if (!fijo) correr();
    }, 380);
    return () => {
      clearTimeout(t1);
      clearTimeout(t2);
      clearTimeout(reloj.current);
    };
  }, [fijo, correr]);

  const pausar = () => {
    if (fijo || fase !== 'abierta') return;
    clearTimeout(reloj.current);
    restante.current -= Date.now() - inicio.current;
  };
  const seguir = () => {
    if (!fijo && fase === 'abierta') correr();
  };

  const abierta = fase === 'abierta';
  const visible = fase === 'cae' || abierta;
  return (
    <Box
      role={fijo ? 'alert' : 'status'}
      aria-live={fijo ? 'assertive' : 'polite'}
      onMouseEnter={pausar}
      onMouseLeave={seguir}
      onFocus={pausar}
      onBlur={seguir}
      sx={{
        position: 'fixed',
        top: 76,
        left: '50%',
        zIndex: (t) => t.zIndex.snackbar,
        transform: `translate(-50%, ${visible ? 0 : -110}px)`,
        opacity: visible ? 1 : 0,
        // El ancho crece de círculo (48 px) a la pastilla con el texto.
        maxWidth: abierta ? 'min(560px, calc(100vw - 32px))' : 48,
        minHeight: 48,
        borderRadius: 24,
        overflow: 'hidden',
        display: 'flex',
        alignItems: 'center',
        gap: 1.25,
        pl: 1.5,
        pr: abierta ? (fijo || aviso.accion ? 0.75 : 2.25) : 1.5,
        py: 0.75,
        bgcolor: 'rgba(255,255,255,.94)',
        backdropFilter: 'blur(20px) saturate(180%)',
        boxShadow: '0 12px 32px rgba(64,64,63,.20), 0 0 0 1px rgba(0,0,0,.06)',
        transition:
          'transform 380ms cubic-bezier(.2,.8,.2,1), opacity 200ms ease, max-width 360ms cubic-bezier(.2,.8,.2,1), padding 360ms ease',
        '@media (prefers-reduced-motion: reduce)': {
          transition: 'opacity 200ms ease',
          transform: 'translate(-50%, 0)',
          maxWidth: 'min(560px, calc(100vw - 32px))',
        },
      }}
    >
      <Icono sx={{ color, fontSize: 24, flexShrink: 0 }} />
      <Typography
        variant="body2"
        sx={{
          fontWeight: 500,
          lineHeight: 1.45,
          opacity: abierta ? 1 : 0,
          transition: 'opacity 160ms ease 160ms',
          whiteSpace: abierta ? 'normal' : 'nowrap',
          minWidth: 0,
        }}
      >
        {aviso.texto}
      </Typography>
      {abierta && aviso.accion ? (
        <Button
          size="small"
          onClick={() => {
            navigate(aviso.accion.ruta);
            cerrar();
          }}
          sx={{ flexShrink: 0, fontWeight: 700 }}
        >
          {aviso.accion.texto}
        </Button>
      ) : null}
      {abierta && fijo ? (
        <IconButton size="small" onClick={cerrar} aria-label="Cerrar aviso" sx={{ flexShrink: 0 }}>
          <CloseRounded fontSize="small" />
        </IconButton>
      ) : null}
    </Box>
  );
}

/** Campana del encabezado: cuenta los avisos no leídos y abre el historial. */
export function CampanaAvisos() {
  const { historial, noLeidos, marcarLeidos } = useContext(AvisosContext);
  const navigate = useNavigate();
  const [ancla, setAncla] = useState(null);

  return (
    <>
      <IconButton
        aria-label={noLeidos ? `Avisos, ${noLeidos} sin leer` : 'Avisos'}
        onClick={(e) => {
          setAncla(e.currentTarget);
          marcarLeidos();
        }}
        sx={{ flexShrink: 0 }}
      >
        <Badge badgeContent={noLeidos} color="error" max={9}>
          <NotificationsNoneRounded />
        </Badge>
      </IconButton>
      <Popover
        open={!!ancla}
        anchorEl={ancla}
        onClose={() => setAncla(null)}
        anchorOrigin={{ vertical: 'bottom', horizontal: 'right' }}
        transformOrigin={{ vertical: 'top', horizontal: 'right' }}
        slotProps={{
          paper: {
            sx: {
              mt: 1,
              width: 340,
              maxHeight: 420,
              borderRadius: '16px',
              p: 1,
              boxShadow: '0 16px 40px rgba(64,64,63,.18), 0 0 0 1px rgba(0,0,0,.06)',
            },
          },
        }}
      >
        <Typography sx={{ fontWeight: 700, px: 1.5, pt: 1, pb: 1 }}>Avisos recientes</Typography>
        {historial.length ? (
          historial.map((a) => {
            const { Icono, color } = TIPOS[a.tipo];
            return (
              <Stack
                key={a.id}
                direction="row"
                spacing={1.25}
                sx={{ p: 1.25, borderRadius: '10px', alignItems: 'flex-start' }}
              >
                <Icono sx={{ color, fontSize: 20, mt: 0.25 }} />
                <Box sx={{ flex: 1, minWidth: 0 }}>
                  <Typography variant="body2">{a.texto}</Typography>
                  <Stack direction="row" spacing={1} sx={{ alignItems: 'center' }}>
                    <Typography variant="caption" color="text.secondary">
                      {a.hora}
                    </Typography>
                    {a.accion ? (
                      <Button
                        size="small"
                        sx={{ minWidth: 0, p: 0, fontSize: 12 }}
                        onClick={() => {
                          setAncla(null);
                          navigate(a.accion.ruta);
                        }}
                      >
                        {a.accion.texto}
                      </Button>
                    ) : null}
                  </Stack>
                </Box>
              </Stack>
            );
          })
        ) : (
          <Typography variant="body2" color="text.secondary" sx={{ px: 1.5, pb: 1.5 }}>
            Todavía no hay avisos en esta sesión.
          </Typography>
        )}
      </Popover>
    </>
  );
}
