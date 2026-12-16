import { useEffect, useMemo, useState } from 'react';
import { Link as RouterLink } from 'react-router';
import { Button, Stack, TextField, Typography } from '@mui/material';
import SearchOffRounded from '@mui/icons-material/SearchOffRounded';
import { todasLasPaginas } from '../../../comun/api/pagina';
import { ESTATUS } from '../../../comun/estatus';
import { nombreMes } from '../../../comun/fechas';
import Cargando from '../../../comun/componentes/Cargando';
import Encabezado from '../../../comun/componentes/Encabezado';
import EstadoVacio from '../../../comun/componentes/EstadoVacio';
import { ChipEstatus } from '../../../comun/componentes/Estatus';
import PestanasPrograma from '../../../comun/componentes/PestanasPrograma';
import Selector from '../../../comun/componentes/Selector';
import FiltrosEnFila from '../../../comun/componentes/FiltrosEnFila';
import Tabla, { DosLineas } from '../../../comun/componentes/Tabla';
import { useSesion } from '../../auth/AuthContext';
import { proespinnaApi, seguimientoApi } from '../api';
import { filtrar, opciones, opcionesDe, SIN_FILTROS } from './filtros';
import useAvisoDePantalla from '../../../comun/avisos/useAvisoDePantalla';

// Módulo "consulta" (permiso CONSULTAR), solo lectura. Quien da seguimiento ve lo
// enviado por todas las secretarías; el capturista, los registros de la suya.
export default function ConsultaScreen() {
  const { token, usuario, modulos } = useSesion();
  const veTodo = modulos.includes('seguimiento');
  const puedeVer = veTodo || !!usuario.secretaria;
  const [registros, setRegistros] = useState(null);
  const [error, setError] = useState(null);
  const [filtros, setFiltros] = useState(SIN_FILTROS);

  // Aquí se trae todo y se filtra en el navegador: así los filtros responden al instante.
  useEffect(() => {
    if (!puedeVer) return;
    let cancelado = false;
    todasLasPaginas((page, size) =>
      veTodo ? seguimientoApi.bandeja(token, { page, size }) : proespinnaApi.misRegistros(token, { page, size }),
    )
      .then((r) => !cancelado && setRegistros(r))
      .catch((e) => !cancelado && setError(e.message));
    return () => {
      cancelado = true;
    };
  }, [puedeVer, veTodo, token]);

  const listas = useMemo(() => {
    const r = registros ?? [];
    return {
      secretaria: opciones(r, opcionesDe.secretaria),
      periodo: opciones(r, opcionesDe.periodo),
      objetivo: opciones(r, opcionesDe.objetivo),
      estrategia: opciones(r, opcionesDe.estrategia),
      municipio: opciones(r, opcionesDe.municipio),
      estatus: opciones(r, (x) => [{ valor: x.estatus, texto: ESTATUS[x.estatus].texto }]),
    };
  }, [registros]);

  const visibles = filtrar(registros ?? [], filtros);
  const cambiar = (campo) => (v) => setFiltros((f) => ({ ...f, [campo]: v }));
  const hayFiltros = Object.values(filtros).some((v) => v.trim());

  const columnas = [
    {
      titulo: 'Programa o actividad',
      flex: 2.2,
      valor: (r) => r.nombreActividad,
      render: (r) => <DosLineas principal={r.nombreActividad} secundario={r.secretaria.nombre} />,
    },
    { titulo: 'Capturó', ancho: 130, valor: (r) => r.creadoPor, render: (r) => r.creadoPor },
    { titulo: 'Estrategia', ancho: 110, valor: (r) => r.estrategia.clave, render: (r) => r.estrategia.clave },
    {
      titulo: 'Periodo',
      valor: (r) => `${r.periodo.etiqueta} ${String(r.mesReportado ?? 0).padStart(2, '0')}`,
      render: (r) => <DosLineas principal={r.periodo.etiqueta} secundario={nombreMes(r.mesReportado)} />,
    },
    {
      titulo: 'Cobertura',
      render: (r) => (r.cobertura === 'ESTATAL' ? 'Estatal' : r.municipios.map((m) => m.nombre).join(', ')),
    },
    {
      titulo: 'NNA',
      alinear: 'right',
      ancho: 80,
      valor: (r) => r.totalNna,
      render: (r) => r.totalNna.toLocaleString('es-MX'),
    },
    { titulo: 'Estatus', ancho: 130, valor: (r) => r.estatus, render: (r) => <ChipEstatus estatus={r.estatus} /> },
    {
      titulo: 'Acción',
      alinear: 'right',
      ancho: 100,
      render: (r) => (
        <Button size="small" variant="outlined" component={RouterLink} to={`/consulta/${r.id}`}>
          Ver
        </Button>
      ),
    },
  ];

  useAvisoDePantalla(
    !puedeVer && 'Tu cuenta no tiene una secretaría asignada, por eso no hay registros que consultar.',
    {
      importante: true,
    },
  );
  useAvisoDePantalla(error, { tipo: 'error', importante: true });

  return (
    <>
      <Encabezado
        titulo="Consulta de información"
        subtitulo={
          veTodo
            ? 'Registros enviados por todas las secretarías.'
            : `Tu histórico: todos los registros de ${usuario.secretaria ?? 'tu secretaría'}, de todos los periodos.`
        }
      />
      <PestanasPrograma base="/consulta" actual="proespinna" />
      {puedeVer && !registros && !error ? <Cargando /> : null}

      {registros ? (
        <>
          <TextField
            label="Buscar"
            placeholder="Nombre, acción, descripción, dependencias asociadas o quién capturó"
            value={filtros.texto}
            onChange={(e) => cambiar('texto')(e.target.value)}
          />
          <FiltrosEnFila>
            {veTodo ? (
              <Selector
                etiqueta="Secretaría"
                todos="Todas"
                opciones={listas.secretaria}
                valor={filtros.secretaria}
                onCambiar={cambiar('secretaria')}
              />
            ) : null}
            <Selector
              etiqueta="Periodo"
              todos="Todos"
              opciones={listas.periodo}
              valor={filtros.periodo}
              onCambiar={cambiar('periodo')}
            />
            <Selector
              etiqueta="Objetivo"
              todos="Todos"
              opciones={listas.objetivo}
              valor={filtros.objetivo}
              onCambiar={cambiar('objetivo')}
            />
            <Selector
              etiqueta="Estrategia"
              todos="Todas"
              opciones={listas.estrategia}
              valor={filtros.estrategia}
              onCambiar={cambiar('estrategia')}
            />
            <Selector
              etiqueta="Municipio"
              todos="Todos"
              opciones={listas.municipio}
              valor={filtros.municipio}
              onCambiar={cambiar('municipio')}
            />
            <Selector
              etiqueta="Estatus"
              todos="Todos"
              opciones={listas.estatus}
              valor={filtros.estatus}
              onCambiar={cambiar('estatus')}
            />
          </FiltrosEnFila>
          {hayFiltros ? (
            <Button size="small" onClick={() => setFiltros(SIN_FILTROS)} sx={{ alignSelf: 'flex-start' }}>
              Limpiar filtros
            </Button>
          ) : null}
          <Tabla
            columnas={columnas}
            filas={visibles}
            clave={(r) => r.id}
            estatus={(r) => r.estatus}
            anchoMinimo={1040}
            vacio={
              <EstadoVacio
                icono={<SearchOffRounded fontSize="large" />}
                titulo={registros.length ? 'Sin resultados' : 'Todavía no hay registros'}
                texto={
                  registros.length ? 'Ningún registro coincide con la búsqueda.' : 'Aquí aparecerán cuando se capturen.'
                }
              />
            }
          />
          {filtros.municipio ? (
            <Typography variant="body2" color="text.secondary">
              Incluye las acciones de cobertura estatal, porque también alcanzan a ese municipio.
            </Typography>
          ) : null}
        </>
      ) : null}
    </>
  );
}
