import { Grid, Stack, Typography } from '@mui/material';
import { BarChart } from '@mui/x-charts/BarChart';
import { PieChart } from '@mui/x-charts/PieChart';
import { MESES } from '../../comun/fechas';
import { GRIS, GUINDA, ROSA } from '../../comun/theme';
import { Indicador, Indicadores } from '../../comun/componentes/Indicador';
import { numero } from '../../comun/texto';
import { Avance, Grafica, Seccion, TablaAvanceSecretarias, TablaGrupos } from './graficas';
import { Dona } from './ReporteProespinna';

const corto = (m) => MESES[m - 1].slice(0, 3);
const COLORES_GRUPO = [ROSA, '#B04A6E', GRIS, '#7A7A78'];

/** Cuerpo del reporte del Programa Especial: solo dibuja lo que manda /api/reportes/especial. */
export default function ReporteEspecial({ r }) {
  const s = r.resumen;
  return (
    <>
      <Indicadores>
        <Indicador titulo="NNA beneficiados" valor={s.nna} color="primary.main" />
        <Indicador titulo="Población atendida" valor={s.poblacionAtendida} nota="Puede incluir adultos" />
        <Indicador titulo="Registros" valor={s.registros} />
        <Indicador
          titulo="Secretarías que reportaron"
          valor={s.secretariasQueReportaron}
          nota={`de ${s.secretariasActivas} activas`}
        />
      </Indicadores>
      <Typography variant="body2" color="text.secondary">
        Población potencial reportada: {numero(s.poblacionPotencial)}
        {s.registrosSinPotencial
          ? ` (${numero(s.registrosSinPotencial)} registros la marcaron como «No disponible»)`
          : ''}
        . Los NNA son atenciones, no personas únicas.
      </Typography>

      <Grid container spacing={2}>
        <Grid size={{ xs: 12, md: 6 }}>
          <Avance titulo="Líneas de acción atendidas" valor={s.lineasAtendidas} total={s.lineasTotal} />
        </Grid>
        <Grid size={{ xs: 12, md: 6 }}>
          <Avance titulo="Municipios con acciones" valor={s.municipiosAtendidos} total={s.municipiosTotal} />
        </Grid>
      </Grid>

      <Grafica titulo="NNA por edad y sexo">
        <BarChart
          height={300}
          dataset={r.porEdad}
          xAxis={[{ scaleType: 'band', dataKey: 'edad' }]}
          series={[
            { dataKey: 'mujeres', label: 'Mujeres', color: ROSA, valueFormatter: numero },
            { dataKey: 'hombres', label: 'Hombres', color: GRIS, valueFormatter: numero },
          ]}
        />
      </Grafica>

      <Grid container spacing={2}>
        <Grid size={{ xs: 12, md: 6 }}>
          <Grafica titulo="Por grupo de edad (formato oficial)">
            <PieChart
              height={300}
              series={[
                {
                  data: r.porGrupoEdad.map((g, i) => ({
                    id: g.clave,
                    value: g.nna,
                    label: g.nombre,
                    color: COLORES_GRUPO[i % 4],
                  })),
                  innerRadius: 60,
                  paddingAngle: 2,
                  cornerRadius: 4,
                  valueFormatter: (v) => `${numero(v.value)} NNA`,
                },
              ]}
            />
          </Grafica>
        </Grid>
        <Grid size={{ xs: 12, md: 6 }}>
          <Grafica titulo="Por cobertura">
            <Dona grupos={r.porCobertura} unidad="registros" />
          </Grafica>
        </Grid>
      </Grid>

      <Grafica titulo="Registros por mes">
        <BarChart
          height={280}
          dataset={r.porMes}
          xAxis={[{ scaleType: 'band', dataKey: 'mes', valueFormatter: corto }]}
          series={[{ dataKey: 'acciones', label: 'Registros', color: GUINDA, valueFormatter: numero }]}
        />
      </Grafica>

      <Seccion titulo="Avance de las líneas de acción por estrategia">
        <Stack spacing={2}>
          {r.coberturaLineas.map((c) => (
            <Avance key={c.clave} titulo={`${c.clave}. ${c.nombre}`} valor={c.atendidas} total={c.total} plano />
          ))}
        </Stack>
      </Seccion>

      <Grid container spacing={2}>
        <Grid size={{ xs: 12, md: 6 }}>
          <Seccion titulo="Por estrategia">
            <TablaGrupos filas={r.porEstrategia} columna="Estrategia" etiquetaAcciones="Registros" />
          </Seccion>
        </Grid>
        <Grid size={{ xs: 12, md: 6 }}>
          <Seccion titulo="Líneas de acción más atendidas">
            <TablaGrupos
              filas={r.lineasMasAtendidas.slice(0, 10)}
              columna="Línea de acción"
              etiquetaAcciones="Registros"
            />
          </Seccion>
        </Grid>
      </Grid>

      <Seccion titulo="Entrega por secretaría">
        <TablaAvanceSecretarias filas={r.avanceSecretarias} />
      </Seccion>

      <Grid container spacing={2}>
        <Grid size={{ xs: 12, md: 6 }}>
          <Seccion titulo="Municipios con más registros" nota="Solo registros municipales.">
            <TablaGrupos filas={r.municipios.slice(0, 10)} columna="Municipio" sinNna etiquetaAcciones="Registros" />
          </Seccion>
        </Grid>
        <Grid size={{ xs: 12, md: 6 }}>
          {r.colaboracion.length ? (
            <Seccion titulo="Instancias que más colaboran">
              <TablaGrupos filas={r.colaboracion} columna="Instancia" sinNna secretarias etiquetaAcciones="Registros" />
            </Seccion>
          ) : null}
        </Grid>
      </Grid>
    </>
  );
}
