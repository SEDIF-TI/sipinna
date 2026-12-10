import { useEffect, useState } from 'react';
import { Link as RouterLink } from 'react-router';
import { Alert, Button, Card, CardActions, CardHeader, Chip, Divider, Stack } from '@mui/material';
import FactCheckOutlined from '@mui/icons-material/FactCheckOutlined';
import DoneAllRounded from '@mui/icons-material/DoneAllRounded';
import { formatearFecha } from '../../comun/fechas';
import Cargando from '../../comun/componentes/Cargando';
import Encabezado from '../../comun/componentes/Encabezado';
import EstadoVacio from '../../comun/componentes/EstadoVacio';
import { Indicador, Indicadores } from '../../comun/componentes/Indicador';
import { useSesion } from '../auth/AuthContext';
import { seguimientoEspecialApi } from '../especial/api';
import { seguimientoApi } from '../proespinna/api';
import ListaRegistros from './ListaRegistros';

const PROGRAMAS = [
  {
    clave: 'proespinna',
    nombre: 'PROESPINNA',
    api: seguimientoApi,
    ruta: (id) => `/seguimiento/${id}`,
    bandeja: '/seguimiento',
  },
  {
    clave: 'especial',
    nombre: 'Especial NNA',
    api: seguimientoEspecialApi,
    ruta: (id) => `/seguimiento/especial/${id}`,
    bandeja: '/seguimiento/especial',
  },
];

/** Por programa: el resumen de estatus y los 5 más recientes por revisar. */
const resumenDe = async (token, p) => {
  const [resumen, bandeja] = await Promise.all([
    p.api.resumen(token),
    p.api.bandeja(token, { estatus: 'ENVIADO', size: 5 }),
  ]);
  return {
    resumen,
    porRevisar: bandeja.content.map((r) => ({ ...r, programa: p })),
    total: bandeja.page.totalElements,
  };
};

export default function InicioAdminScreen() {
  const { usuario, modulos, token } = useSesion();
  const puedeRevisar = modulos.includes('seguimiento');
  const [datos, setDatos] = useState(null);
  const [error, setError] = useState(null);

  useEffect(() => {
    if (!puedeRevisar) return;
    let cancelado = false;
    Promise.all(PROGRAMAS.map((p) => resumenDe(token, p)))
      .then((d) => !cancelado && setDatos(d))
      .catch((e) => !cancelado && setError(e.message));
    return () => {
      cancelado = true;
    };
  }, [puedeRevisar, token]);

  const ambos = (campo) => (datos ? datos[0].resumen[campo] + datos[1].resumen[campo] : undefined);
  const nota = (campo) =>
    datos ? `PROESPINNA ${datos[0].resumen[campo]} · Especial ${datos[1].resumen[campo]}` : undefined;
  const porRevisar = datos
    ? [...datos[0].porRevisar, ...datos[1].porRevisar]
        .sort((a, b) => (b.fechaEnvio ?? '').localeCompare(a.fechaEnvio ?? ''))
        .slice(0, 5)
    : null;
  const totalPorRevisar = datos ? datos[0].total + datos[1].total : 0;
  // ¿Alguna secretaría ha enviado algo alguna vez? (total incluye los borradores)
  const nadaEnviado = !datos || ambos('total') - ambos('borradores') === 0;

  return (
    <>
      <Encabezado
        titulo={`Hola, ${usuario.username}`}
        subtitulo="Esto es lo que enviaron las secretarías en los dos programas."
        accion={
          puedeRevisar ? (
            <Button variant="contained" startIcon={<FactCheckOutlined />} component={RouterLink} to="/seguimiento">
              Ir a seguimiento
            </Button>
          ) : null
        }
      />
      {error ? <Alert severity="error">{error}</Alert> : null}

      <Indicadores>
        <Indicador titulo="Por revisar" valor={ambos('porRevisar')} color="info.main" nota={nota('porRevisar')} />
        <Indicador
          titulo="Con observaciones"
          valor={ambos('observados')}
          color="error.main"
          nota={nota('observados')}
        />
        <Indicador titulo="Aprobados" valor={ambos('aprobados')} color="success.main" nota={nota('aprobados')} />
        <Indicador titulo="Borradores en captura" valor={ambos('borradores')} nota={nota('borradores')} />
      </Indicadores>

      <Card>
        <CardHeader
          title={`Formularios por revisar${datos ? ` (${totalPorRevisar})` : ''}`}
          slotProps={{ title: { variant: 'h3' } }}
        />
        <Divider />
        {puedeRevisar && !datos && !error ? (
          <Cargando />
        ) : porRevisar?.length ? (
          <>
            <ListaRegistros
              registros={porRevisar}
              ruta={(r) => r.programa.ruta(r.id)}
              secundario={(r) =>
                `${r.secretaria.nombre} · ${r.periodo.etiqueta} · ${r.totalNna} NNA · enviado ${formatearFecha(r.fechaEnvio)}`
              }
              derecha={(r) => (
                <Stack direction="row" spacing={1} sx={{ alignItems: 'center' }}>
                  <Chip size="small" variant="outlined" label={r.programa.nombre} />
                  <Button size="small" variant="outlined" tabIndex={-1}>
                    Revisar
                  </Button>
                </Stack>
              )}
              clave={(r) => `${r.programa.clave}-${r.id}`}
            />
            {totalPorRevisar > porRevisar.length ? (
              <>
                <Divider />
                <CardActions sx={{ justifyContent: 'center' }}>
                  {PROGRAMAS.map((p, i) => (
                    <Button key={p.clave} component={RouterLink} to={p.bandeja}>
                      Ver {datos[i].total} de {p.nombre}
                    </Button>
                  ))}
                </CardActions>
              </>
            ) : null}
          </>
        ) : (
          <EstadoVacio
            icono={<DoneAllRounded fontSize="large" />}
            titulo="No hay nada por revisar"
            texto={
              nadaEnviado
                ? 'Cuando las secretarías envíen sus capturas, aparecerán aquí para que las revises.'
                : 'Ya revisaste todo lo que enviaron las secretarías.'
            }
          />
        )}
      </Card>
    </>
  );
}
