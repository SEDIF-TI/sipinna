import { useEffect, useMemo, useState } from 'react';
import { Link as RouterLink } from 'react-router';
import { Button, Stack, TextField, Typography } from '@mui/material';
import SearchOffRounded from '@mui/icons-material/SearchOffRounded';
import { todasLasPaginas } from '../../../comun/api/pagina';
import { ESTATUS } from '../../../comun/estatus';
import { nombreMes } from '../../../comun/fechas';
import { normalizar } from '../../../comun/texto';
import Cargando from '../../../comun/componentes/Cargando';
import Encabezado from '../../../comun/componentes/Encabezado';
import EstadoVacio from '../../../comun/componentes/EstadoVacio';
import { ChipEstatus } from '../../../comun/componentes/Estatus';
import PestanasPrograma from '../../../comun/componentes/PestanasPrograma';
import Selector from '../../../comun/componentes/Selector';
import FiltrosEnFila from '../../../comun/componentes/FiltrosEnFila';
import Tabla, { DosLineas } from '../../../comun/componentes/Tabla';
import { useSesion } from '../../auth/AuthContext';
import { especialApi, seguimientoEspecialApi } from '../api';
import useAvisoDePantalla from '../../../comun/avisos/useAvisoDePantalla';

const SIN_FILTROS = { texto: '', secretaria: '', periodo: '', estrategia: '', municipio: '', estatus: '' };

/** Opciones únicas (valor/texto) a partir de los registros, ordenadas. */
function opciones(registros, de) {
  const m = new Map();
  registros.forEach((r) => de(r).forEach(([valor, texto]) => m.set(String(valor), texto)));
  return [...m]
    .map(([valor, texto]) => ({ valor, texto }))
    .sort((a, b) => a.texto.localeCompare(b.texto, 'es', { numeric: true }));
}

// Igual que la Consulta de PROESPINNA: se trae todo y se filtra en el navegador.
export default function ConsultaEspecialScreen() {
  const { token, usuario, modulos } = useSesion();
  const veTodo = modulos.includes('seguimiento');
  const puedeVer = veTodo || !!usuario.secretaria;
  const [registros, setRegistros] = useState(null);
  const [error, setError] = useState(null);
  const [f, setF] = useState(SIN_FILTROS);

  useEffect(() => {
    if (!puedeVer) return;
    let cancelado = false;
    todasLasPaginas((page, size) =>
      veTodo ? seguimientoEspecialApi.bandeja(token, { page, size }) : especialApi.misRegistros(token, { page, size }),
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
      secretaria: opciones(r, (x) => [[x.secretaria.id, x.secretaria.nombre]]),
      periodo: opciones(r, (x) => [[x.periodo.id, x.periodo.etiqueta]]),
      estrategia: opciones(r, (x) => [[x.estrategia.id, `${x.estrategia.clave}. ${x.estrategia.nombre}`]]),
      municipio: opciones(r, (x) => x.municipios.map((m) => [m.id, m.nombre])),
      estatus: opciones(r, (x) => [[x.estatus, ESTATUS[x.estatus].texto]]),
    };
  }, [registros]);

  const q = normalizar(f.texto.trim());
  const visibles = (registros ?? []).filter(
    (r) =>
      (!f.secretaria || String(r.secretaria.id) === f.secretaria) &&
      (!f.periodo || String(r.periodo.id) === f.periodo) &&
      (!f.estrategia || String(r.estrategia.id) === f.estrategia) &&
      (!f.estatus || r.estatus === f.estatus) &&
      // Una acción estatal también alcanza al municipio que se busca.
      (!f.municipio || r.cobertura === 'ESTATAL' || r.municipios.some((m) => String(m.id) === f.municipio)) &&
      (!q ||
        [
          r.nombreActividad,
          r.descripcion,
          r.lineaAccion,
          r.poblacionObjetivo,
          r.dependenciaAsociada ?? '',
          r.creadoPor,
        ].some((t) => normalizar(t).includes(q))),
  );
  const cambiar = (campo) => (v) => setF((x) => ({ ...x, [campo]: v }));
  const hayFiltros = Object.values(f).some((v) => v.trim());

  const columnas = [
    {
      titulo: 'Programa o actividad',
      flex: 2.2,
      valor: (r) => r.nombreActividad,
      render: (r) => <DosLineas principal={r.nombreActividad} secundario={r.secretaria.nombre} />,
    },
    { titulo: 'Capturó', ancho: 130, valor: (r) => r.creadoPor, render: (r) => r.creadoPor },
    {
      titulo: 'Línea',
      ancho: 100,
      valor: (r) => r.lineaAccion.split(' ')[0],
      render: (r) => r.lineaAccion.split(' ')[0],
    },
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
        <Button size="small" variant="outlined" component={RouterLink} to={`/consulta/especial/${r.id}`}>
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
      <PestanasPrograma base="/consulta" actual="especial" />
      {puedeVer && !registros && !error ? <Cargando /> : null}

      {registros ? (
        <>
          <TextField
            label="Buscar"
            placeholder="Nombre, descripción, línea de acción, población objetivo o quién capturó"
            value={f.texto}
            onChange={(e) => cambiar('texto')(e.target.value)}
          />
          <FiltrosEnFila>
            {veTodo ? (
              <Selector
                etiqueta="Secretaría"
                todos="Todas"
                opciones={listas.secretaria}
                valor={f.secretaria}
                onCambiar={cambiar('secretaria')}
              />
            ) : null}
            <Selector
              etiqueta="Periodo"
              todos="Todos"
              opciones={listas.periodo}
              valor={f.periodo}
              onCambiar={cambiar('periodo')}
            />
            <Selector
              etiqueta="Estrategia"
              todos="Todas"
              opciones={listas.estrategia}
              valor={f.estrategia}
              onCambiar={cambiar('estrategia')}
            />
            <Selector
              etiqueta="Municipio"
              todos="Todos"
              opciones={listas.municipio}
              valor={f.municipio}
              onCambiar={cambiar('municipio')}
            />
            <Selector
              etiqueta="Estatus"
              todos="Todos"
              opciones={listas.estatus}
              valor={f.estatus}
              onCambiar={cambiar('estatus')}
            />
          </FiltrosEnFila>
          {hayFiltros ? (
            <Button size="small" onClick={() => setF(SIN_FILTROS)} sx={{ alignSelf: 'flex-start' }}>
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
        </>
      ) : null}
    </>
  );
}
