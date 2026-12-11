import { Grid, Stack, Typography } from '@mui/material';
import { BarChart } from '@mui/x-charts/BarChart';
import { PieChart } from '@mui/x-charts/PieChart';
import { MESES } from '../../comun/fechas';
import { GRIS, GUINDA, ROSA } from '../../comun/theme';
import { Indicador, Indicadores } from '../../comun/componentes/Indicador';
import { numero } from '../../comun/texto';
import { Avance, Grafica, Seccion, TablaAvanceSecretarias, TablaGrupos } from './graficas';

const corto = (m) => MESES[m - 1].slice(0, 3);

/** Cuerpo del reporte PROESPINNA: solo dibuja lo que manda /api/reportes/proespinna. */
export default function ReporteProespinna({ r }) {
  return (
    <>
      <Indicadores>
        <Indicador titulo="Atenciones a NNA" valor={r.resumen.nna} color="primary.main" />
        <Indicador titulo="Acciones registradas" valor={r.resumen.acciones} />
        <Indicador titulo="Actividades realizadas" valor={r.resumen.actividades} />
        <Indicador
          titulo="Secretarías que reportaron"
          valor={r.resumen.secretariasQueReportaron}
          nota={`de ${r.resumen.secretariasActivas} activas`}
        />
      </Indicadores>
      <Typography variant="body2" color="text.secondary">
        «Atenciones» no son personas únicas: una niña que participó en 3 actividades cuenta 3 veces, porque el formato
        no lleva padrón con nombres.
      </Typography>

      <Grid container spacing={2}>
        <Grid size={{ xs: 12, md: 6 }}>
          <Avance
            titulo="Acciones puntuales atendidas"
            valor={r.resumen.accionesPuntualesAtendidas}
            total={r.resumen.accionesPuntualesTotal}
          />
        </Grid>
        <Grid size={{ xs: 12, md: 6 }}>
          <Avance
            titulo="Municipios con acciones"
            valor={r.resumen.municipiosAtendidos}
            total={r.resumen.municipiosTotal}
          />
        </Grid>
      </Grid>

      <Grid container spacing={2}>
        <Grid size={{ xs: 12, lg: 7 }}>
          <Grafica titulo="Atenciones por sexo y edad">
            <BarChart
              height={300}
              dataset={r.poblacion}
              xAxis={[{ scaleType: 'band', dataKey: 'rango', valueFormatter: (v) => `${v} años` }]}
              series={[
                { dataKey: 'mujeres', label: 'Mujeres', color: ROSA, valueFormatter: numero },
                { dataKey: 'hombres', label: 'Hombres', color: GRIS, valueFormatter: numero },
              ]}
            />
          </Grafica>
        </Grid>
        <Grid size={{ xs: 12, lg: 5 }}>
          <Grafica titulo="Por cobertura">
            <Dona grupos={r.porCobertura} />
          </Grafica>
        </Grid>
      </Grid>

      <Grafica titulo="Acciones por mes">
        <BarChart
          height={280}
          dataset={r.porMes}
          xAxis={[{ scaleType: 'band', dataKey: 'mes', valueFormatter: corto }]}
          series={[{ dataKey: 'acciones', label: 'Acciones', color: GUINDA, valueFormatter: numero }]}
        />
      </Grafica>

      <Grafica titulo="Atenciones por objetivo prioritario">
        <BarChart
          height={60 + r.porObjetivo.length * 56}
          layout="horizontal"
          dataset={r.porObjetivo}
          yAxis={[{ scaleType: 'band', dataKey: 'nombre', width: 160 }]}
          series={[{ dataKey: 'nna', label: 'Atenciones a NNA', color: GUINDA, valueFormatter: numero }]}
        />
      </Grafica>

      <Seccion titulo="Avance de las acciones puntuales por objetivo">
        <Stack spacing={2}>
          {r.coberturaAcciones.map((c) => (
            <Avance key={c.clave} titulo={`${c.clave}. ${c.nombre}`} valor={c.atendidas} total={c.total} plano />
          ))}
        </Stack>
      </Seccion>

      <Seccion titulo="Entrega por secretaría">
        <TablaAvanceSecretarias filas={r.avanceSecretarias} />
      </Seccion>

      <Grid container spacing={2}>
        <Grid size={{ xs: 12, md: 6 }}>
          <Seccion titulo="Por estrategia">
            <TablaGrupos filas={r.porEstrategia} columna="Estrategia" />
          </Seccion>
        </Grid>
        <Grid size={{ xs: 12, md: 6 }}>
          <Seccion
            titulo="Municipios con más acciones"
            nota="Solo acciones municipales. Una acción en varios municipios cuenta en cada uno."
          >
            <TablaGrupos filas={r.municipios.slice(0, 10)} columna="Municipio" sinNna />
          </Seccion>
        </Grid>
      </Grid>

      {r.colaboracion.length || r.otrasAsociadas ? (
        <Seccion
          titulo="Dependencias que más colaboran"
          nota={
            r.otrasAsociadas
              ? `Además, ${numero(r.otrasAsociadas)} acciones mencionan colaboradores fuera del catálogo («Otros»).`
              : null
          }
        >
          <TablaGrupos filas={r.colaboracion} columna="Dependencia" sinNna secretarias />
        </Seccion>
      ) : null}
    </>
  );
}

/** Dona Estatal / Municipal (la usan los dos reportes). */
export function Dona({ grupos, unidad = 'acciones' }) {
  return (
    <PieChart
      height={300}
      series={[
        {
          data: grupos.map((g, i) => ({ id: i, value: g.acciones, label: g.nombre, color: i ? ROSA : GUINDA })),
          innerRadius: 60,
          paddingAngle: 2,
          cornerRadius: 4,
          valueFormatter: (v) => `${numero(v.value)} ${unidad}`,
        },
      ]}
    />
  );
}
