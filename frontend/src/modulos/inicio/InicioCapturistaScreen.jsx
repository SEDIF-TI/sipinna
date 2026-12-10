import { useEffect, useState } from 'react';
import { Link as RouterLink } from 'react-router';
import { Alert, AlertTitle, Button, Card, CardHeader, Chip, Divider, Stack } from '@mui/material';
import AddRounded from '@mui/icons-material/AddRounded';
import EditNoteOutlined from '@mui/icons-material/EditNoteOutlined';
import { formatearFecha } from '../../comun/fechas';
import Cargando from '../../comun/componentes/Cargando';
import Encabezado from '../../comun/componentes/Encabezado';
import EstadoVacio from '../../comun/componentes/EstadoVacio';
import { ChipEstatus } from '../../comun/componentes/Estatus';
import { Indicador, Indicadores } from '../../comun/componentes/Indicador';
import { useSesion } from '../auth/AuthContext';
import { catalogoApi } from '../catalogo/api';
import { especialApi } from '../especial/api';
import { proespinnaApi } from '../proespinna/api';
import ListaRegistros from './ListaRegistros';

const CONTADOS = ['BORRADOR', 'ENVIADO', 'EN_REVISION', 'OBSERVADO', 'APROBADO'];

// Lo mismo se pide a los dos programas; solo cambia la API y la ruta de cada registro.
const PROGRAMAS = [
  { clave: 'proespinna', nombre: 'PROESPINNA', api: proespinnaApi, ruta: (id) => `/captura/${id}` },
  { clave: 'especial', nombre: 'Especial NNA', api: especialApi, ruta: (id) => `/captura/especial/${id}` },
];

/** Por programa: los 5 más recientes y el total de cada estatus (size=1 → solo interesa totalElements). */
const resumenDe = async (token, p) => {
  const total = (estatus) =>
    p.api.misRegistros(token, { estatus, size: 1 }).then((pg) => [estatus, pg.page.totalElements]);
  const [recientes, conteos] = await Promise.all([
    p.api.misRegistros(token, { size: 5 }),
    Promise.all(CONTADOS.map(total)),
  ]);
  return { recientes: recientes.content.map((r) => ({ ...r, programa: p })), conteos: Object.fromEntries(conteos) };
};

const fechaDe = (r) => r.fechaActualizacion ?? r.fechaCreacion;

export default function InicioCapturistaScreen() {
  const { usuario, modulos, token } = useSesion();
  const puedeCapturar = modulos.includes('captura') && !!usuario.secretaria;
  const [datos, setDatos] = useState(null); // [{ recientes, conteos }, { recientes, conteos }]
  const [hayPeriodo, setHayPeriodo] = useState(false);
  const [error, setError] = useState(null);

  useEffect(() => {
    if (!puedeCapturar) return;
    let cancelado = false;
    Promise.all([...PROGRAMAS.map((p) => resumenDe(token, p)), catalogoApi.periodosAbiertos(token)])
      .then(([pro, esp, periodos]) => {
        if (cancelado) return;
        setDatos([pro, esp]);
        setHayPeriodo(periodos.length > 0);
      })
      .catch((e) => !cancelado && setError(e.message));
    return () => {
      cancelado = true;
    };
  }, [puedeCapturar, token]);

  /** Suma de varios estatus en un programa (i = 0 PROESPINNA, 1 Especial). */
  const de = (i, ...estatus) => (datos ? estatus.reduce((t, e) => t + (datos[i].conteos[e] ?? 0), 0) : undefined);
  const ambos = (...estatus) => (datos ? de(0, ...estatus) + de(1, ...estatus) : undefined);
  const nota = (...estatus) => (datos ? `PROESPINNA ${de(0, ...estatus)} · Especial ${de(1, ...estatus)}` : undefined);
  const observados = ambos('OBSERVADO') ?? 0;
  // Los 5 más recientes de los dos programas juntos.
  const recientes = datos
    ? [...datos[0].recientes, ...datos[1].recientes].sort((a, b) => fechaDe(b).localeCompare(fechaDe(a))).slice(0, 5)
    : null;

  return (
    <>
      <Encabezado
        titulo={`Hola, ${usuario.username}`}
        subtitulo={usuario.secretaria ?? 'Sin secretaría asignada'}
        accion={
          puedeCapturar && hayPeriodo ? (
            <Stack direction="row" spacing={1}>
              <Button variant="contained" startIcon={<AddRounded />} component={RouterLink} to="/captura/nuevo">
                PROESPINNA
              </Button>
              <Button variant="outlined" startIcon={<AddRounded />} component={RouterLink} to="/captura/especial/nuevo">
                Programa Especial
              </Button>
            </Stack>
          ) : null
        }
      />

      {!usuario.secretaria ? (
        <Alert severity="warning">
          Tu cuenta no tiene una secretaría asignada. Pide al administrador que te asigne una para poder capturar.
        </Alert>
      ) : null}
      {observados > 0 ? (
        <Alert severity="error">
          <AlertTitle>
            Tienes {observados} {observados === 1 ? 'registro' : 'registros'} con observaciones
          </AlertTitle>
          El administrador pidió correcciones. Revísalos y vuelve a enviarlos:{' '}
          {de(0, 'OBSERVADO') ? (
            <Button size="small" color="inherit" component={RouterLink} to="/captura?estatus=OBSERVADO">
              PROESPINNA ({de(0, 'OBSERVADO')})
            </Button>
          ) : null}
          {de(1, 'OBSERVADO') ? (
            <Button size="small" color="inherit" component={RouterLink} to="/captura/especial">
              Programa Especial ({de(1, 'OBSERVADO')})
            </Button>
          ) : null}
        </Alert>
      ) : null}
      {error ? <Alert severity="error">{error}</Alert> : null}

      <Indicadores>
        <Indicador titulo="Borradores" valor={ambos('BORRADOR')} nota={nota('BORRADOR')} />
        <Indicador
          titulo="Enviados"
          valor={ambos('ENVIADO', 'EN_REVISION')}
          color="info.main"
          nota={nota('ENVIADO', 'EN_REVISION')}
        />
        <Indicador titulo="Con observaciones" valor={ambos('OBSERVADO')} color="error.main" nota={nota('OBSERVADO')} />
        <Indicador titulo="Aprobados" valor={ambos('APROBADO')} color="success.main" nota={nota('APROBADO')} />
      </Indicadores>

      <Card>
        <CardHeader title="Mis capturas recientes" slotProps={{ title: { variant: 'h3' } }} />
        <Divider />
        {puedeCapturar && !recientes && !error ? (
          <Cargando />
        ) : recientes?.length ? (
          <ListaRegistros
            registros={recientes}
            ruta={(r) => r.programa.ruta(r.id)}
            secundario={(r) => `${r.periodo.etiqueta} · ${formatearFecha(fechaDe(r))}`}
            derecha={(r) => (
              <Stack direction="row" spacing={1}>
                <Chip size="small" variant="outlined" label={r.programa.nombre} />
                <ChipEstatus estatus={r.estatus} />
              </Stack>
            )}
            clave={(r) => `${r.programa.clave}-${r.id}`}
          />
        ) : (
          <EstadoVacio
            icono={<EditNoteOutlined fontSize="large" />}
            titulo="Aún no tienes capturas"
            texto={
              hayPeriodo
                ? 'Usa los botones de arriba para registrar la información de tu secretaría.'
                : 'Podrás capturar cuando la Secretaría Ejecutiva abra un periodo.'
            }
          />
        )}
      </Card>
    </>
  );
}
