import { Box, Card, CardContent, LinearProgress, Stack, Typography } from '@mui/material';
import Tabla, { DosLineas } from '../../comun/componentes/Tabla';
import { numero } from '../../comun/texto';

// Piezas que usan los reportes de los dos programas.

/** Tarjeta con título para una gráfica. */
export function Grafica({ titulo, children }) {
  return (
    <Card sx={{ height: '100%' }}>
      <CardContent>
        <Typography variant="h3" component="h2" sx={{ mb: 1 }}>
          {titulo}
        </Typography>
        {children}
      </CardContent>
    </Card>
  );
}

export function Seccion({ titulo, nota, children }) {
  return (
    <Box>
      <Typography variant="h3" component="h2" sx={{ mb: 1.5 }}>
        {titulo}
      </Typography>
      {children}
      {nota ? (
        <Typography variant="body2" color="text.secondary" sx={{ mt: 1 }}>
          {nota}
        </Typography>
      ) : null}
    </Box>
  );
}

/** "37 de 145 (26 %)" con barra de avance. */
export function Avance({ titulo, valor, total, plano }) {
  const pct = total ? Math.round((valor / total) * 100) : 0;
  const contenido = (
    <Stack spacing={1}>
      <Stack direction="row" sx={{ justifyContent: 'space-between', gap: 2 }}>
        <Typography variant="body2" sx={{ fontWeight: 600 }}>
          {titulo}
        </Typography>
        <Typography variant="body2" color="text.secondary" sx={{ whiteSpace: 'nowrap' }}>
          {numero(valor)} de {numero(total)} ({pct} %)
        </Typography>
      </Stack>
      <LinearProgress
        variant="determinate"
        value={pct}
        aria-label={`${titulo}: ${pct} %`}
        sx={{ height: 8, borderRadius: 4 }}
      />
    </Stack>
  );
  return plano ? (
    contenido
  ) : (
    <Card>
      <CardContent>{contenido}</CardContent>
    </Card>
  );
}

/** Tabla de "Grupo" (id, clave, nombre, acciones, nna) que manda el backend. */
// `secretarias`: la clave de una secretaría son sus siglas; se muestra el nombre completo y las siglas abajo.
export function TablaGrupos({ filas, columna, sinNna, secretarias, etiquetaAcciones = 'Acciones' }) {
  const columnas = [
    {
      titulo: columna,
      valor: (g) => g.nombre,
      render: (g) =>
        secretarias ? (
          <DosLineas principal={g.nombre} secundario={g.clave} />
        ) : g.clave ? (
          `${g.clave} ${g.nombre}`
        ) : (
          g.nombre
        ),
    },
    { titulo: etiquetaAcciones, alinear: 'right', render: (g) => numero(g.acciones) },
  ];
  if (!sinNna) columnas.push({ titulo: 'NNA', alinear: 'right', render: (g) => numero(g.nna) });
  return <Tabla columnas={columnas} filas={filas} clave={(g) => g.id ?? g.nombre} anchoMinimo={360} />;
}

/** Cuántos registros entregó cada secretaría, por estatus. */
export function TablaAvanceSecretarias({ filas }) {
  return (
    <Tabla
      anchoMinimo={640}
      filas={filas}
      clave={(s) => s.id}
      columnas={[
        {
          titulo: 'Secretaría',
          flex: 2,
          valor: (s) => s.nombre,
          render: (s) => <DosLineas principal={s.nombre} secundario={s.siglas} />,
        },
        { titulo: 'Aprobados', alinear: 'right', render: (s) => numero(s.aprobados) },
        { titulo: 'Por revisar', alinear: 'right', render: (s) => numero(s.porRevisar) },
        { titulo: 'Observados', alinear: 'right', render: (s) => numero(s.observados) },
        { titulo: 'Borradores', alinear: 'right', render: (s) => numero(s.borradores) },
      ]}
    />
  );
}
