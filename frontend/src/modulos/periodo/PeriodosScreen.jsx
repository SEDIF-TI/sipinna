import { useCallback, useEffect, useMemo, useState } from 'react';
import { Alert, Button, Checkbox, Collapse, FormControlLabel, Stack, TextField, Typography } from '@mui/material';
import AddRounded from '@mui/icons-material/AddRounded';
import CalendarMonthOutlined from '@mui/icons-material/CalendarMonthOutlined';
import HistoryRounded from '@mui/icons-material/HistoryRounded';
import ExpandMoreRounded from '@mui/icons-material/ExpandMoreRounded';
import ExpandLessRounded from '@mui/icons-material/ExpandLessRounded';
import { ApiError } from '../../comun/api/client';
import { isoADmy, isoALargoConDia } from '../../comun/fechas';
import Cargando from '../../comun/componentes/Cargando';
import Dialogo from '../../comun/componentes/Dialogo';
import Encabezado from '../../comun/componentes/Encabezado';
import EstadoVacio from '../../comun/componentes/EstadoVacio';
import { Pastilla } from '../../comun/componentes/Estatus';
import Opciones from '../../comun/componentes/Opciones';
import Tabla from '../../comun/componentes/Tabla';
import { useSesion } from '../auth/AuthContext';
import { periodosApi, prorrogasApi } from './api';
import { catalogoApi } from '../catalogo/api';
import { seguimientoApi } from '../proespinna/api';
import { seguimientoEspecialApi } from '../especial/api';
import { useAvisar } from '../../comun/avisos/Avisos';
import useAvisoDePantalla from '../../comun/avisos/useAvisoDePantalla';

const MESES = ['Enero a Marzo', 'Abril a Junio', 'Julio a Septiembre', 'Octubre a Diciembre'];

// El administrador y el superadministrador abren y cierran trimestres de captura (permiso GESTIONAR_PERIODOS).
export default function PeriodosScreen() {
  const { token } = useSesion();
  const [periodos, setPeriodos] = useState([]);
  const [cargando, setCargando] = useState(true);
  const [error, setError] = useState(null);
  const avisar = useAvisar();
  const [creando, setCreando] = useState(false);
  // Periodo por abrir o cerrar: { periodo, abrir, pendientes } (pendientes = borradores sin enviar).
  const [confirmar, setConfirmar] = useState(null);
  const [cambiando, setCambiando] = useState(null);
  const [prorrogaDe, setProrrogaDe] = useState(null);

  const cargar = useCallback(
    () =>
      periodosApi
        .listar(token)
        .then((p) => {
          setPeriodos(p);
          setError(null);
        })
        .catch((e) => setError(e.message))
        .finally(() => setCargando(false)),
    [token],
  );

  useEffect(() => {
    cargar();
  }, [cargar]);

  const cambiarEstado = async (p, abierto) => {
    setCambiando(p.id);
    try {
      await periodosApi.estado(token, p.id, abierto);
      avisar(abierto ? `Se abrió ${p.etiqueta}.` : `Se cerró ${p.etiqueta}.`);
      await cargar();
    } catch (e) {
      setError(e.message);
    } finally {
      setConfirmar(null);
      setCambiando(null);
    }
  };

  const abiertos = periodos.filter((p) => p.abierto);

  // Antes de cerrar se cuentan los borradores que siguen sin enviar en ese periodo, para decidir con datos.
  const pedirConfirmacion = (periodo, abrir) => {
    setConfirmar({ periodo, abrir, pendientes: abrir ? 0 : null });
    if (abrir) return;
    Promise.all([
      seguimientoApi.resumen(token, { periodoId: periodo.id }),
      seguimientoEspecialApi.resumen(token, { periodoId: periodo.id }),
    ])
      .then(([a, b]) =>
        setConfirmar((c) => (c?.periodo.id === periodo.id ? { ...c, pendientes: a.borradores + b.borradores } : c)),
      )
      .catch(() => setConfirmar((c) => (c?.periodo.id === periodo.id ? { ...c, pendientes: undefined } : c)));
  };
  const otrosAbiertos = confirmar ? abiertos.filter((p) => p.id !== confirmar.periodo.id) : [];

  const columnas = [
    { titulo: 'Periodo', render: (p) => <b>{p.etiqueta}</b> },
    { titulo: 'Fechas', render: (p) => `${isoADmy(p.fechaInicio)} al ${isoADmy(p.fechaFin)}` },
    {
      titulo: 'Estado',
      render: (p) => <Pastilla texto={p.abierto ? 'Abierto' : 'Cerrado'} tono={p.abierto ? 'verde' : 'gris'} />,
    },
    {
      titulo: 'Acciones',
      alinear: 'right',
      render: (p) => (
        <Stack direction="row" spacing={1} sx={{ justifyContent: 'flex-end' }}>
          <Button size="small" onClick={() => setProrrogaDe(p)}>
            Prórroga
          </Button>
          {p.abierto ? (
          <Button size="small" variant="outlined" color="error" onClick={() => pedirConfirmacion(p, false)}>
            Cerrar
          </Button>
        ) : (
          <Button
            size="small"
            variant="outlined"
            color="success"
            loading={cambiando === p.id}
            onClick={() => pedirConfirmacion(p, true)}
          >
            Abrir
          </Button>
          )}
        </Stack>
      ),
    },
  ];

  // Avisos al entrar (antes eran letreros fijos). «Sin trimestre abierto» sale en cada visita.
  useAvisoDePantalla(
    !cargando && abiertos.length > 0 && `Abierto para captura: ${abiertos.map((p) => p.etiqueta).join(', ')}.`,
    {
      tipo: 'exito',
    },
  );
  useAvisoDePantalla(
    !cargando && !abiertos.length && 'No hay ningún trimestre abierto: nadie puede capturar en este momento.',
    {
      tipo: 'advertencia',
      importante: true,
    },
  );
  useAvisoDePantalla(error, { tipo: 'error', importante: true });

  return (
    <>
      <Encabezado
        titulo="Periodos de captura"
        subtitulo="Las secretarías solo pueden capturar y enviar en los trimestres abiertos."
        accion={
          <Button
            variant="contained"
            startIcon={<AddRounded />}
            onClick={() => {
              setCreando(true);
            }}
          >
            Nuevo periodo
          </Button>
        }
      />

      {cargando ? (
        <Cargando />
      ) : (
        <Tabla
          columnas={columnas}
          filas={periodos}
          clave={(p) => p.id}
          anchoMinimo={640}
          atenuar={(p) => !p.abierto}
          vacio={
            <EstadoVacio
              icono={<CalendarMonthOutlined fontSize="large" />}
              titulo="Aún no hay periodos"
              texto="Crea el primer trimestre con «Nuevo periodo» para que las secretarías puedan capturar."
            />
          }
        />
      )}

      {creando ? (
        <FormularioPeriodo
          onCerrar={() => setCreando(false)}
          onCreado={async (p) => {
            setCreando(false);
            avisar(`Se creó ${p.etiqueta}${p.abierto ? ' y quedó abierto' : ' (cerrado)'}.`);
            await cargar();
          }}
        />
      ) : null}

      {prorrogaDe ? (
        <DialogoProrroga periodo={prorrogaDe} onCerrar={() => setProrrogaDe(null)} onCambio={cargar} />
      ) : null}

      <Dialogo
        abierto={!!confirmar}
        titulo={confirmar ? `¿${confirmar.abrir ? 'Abrir' : 'Cerrar'} ${confirmar.periodo.etiqueta}?` : ''}
        ancho="xs"
        onCerrar={() => setConfirmar(null)}
        acciones={
          <>
            <Button onClick={() => setConfirmar(null)}>Cancelar</Button>
            <Button
              variant="contained"
              color={confirmar?.abrir ? 'success' : 'error'}
              loading={!!confirmar && cambiando === confirmar.periodo.id}
              onClick={() => cambiarEstado(confirmar.periodo, confirmar.abrir)}
            >
              {confirmar?.abrir ? 'Abrir periodo' : 'Cerrar periodo'}
            </Button>
          </>
        }
      >
        {confirmar?.abrir ? (
          <Stack spacing={1.5}>
            <Typography>Las secretarías podrán volver a crear, editar y enviar registros de este trimestre.</Typography>
            {otrosAbiertos.length ? (
              <Alert severity="warning">
                Ya está abierto {otrosAbiertos.map((p) => p.etiqueta).join(' y ')}. Quedarán abiertos los dos al mismo
                tiempo.
              </Alert>
            ) : null}
          </Stack>
        ) : confirmar ? (
          <Stack spacing={1.5}>
            <Typography>
              Las secretarías ya no podrán crear, editar ni enviar registros de este trimestre. Puedes volver a abrirlo
              cuando quieras.
            </Typography>
            {confirmar.pendientes === null ? (
              <Typography variant="body2" color="text.secondary">
                Revisando si quedan borradores…
              </Typography>
            ) : confirmar.pendientes > 0 ? (
              <Alert severity="warning">
                Quedan <b>{confirmar.pendientes}</b> {confirmar.pendientes === 1 ? 'borrador' : 'borradores'} sin enviar
                en este periodo. Si lo cierras, ya no podrán enviarse.
              </Alert>
            ) : confirmar.pendientes === 0 ? (
              <Alert severity="success">No quedan borradores pendientes en este periodo.</Alert>
            ) : null}
          </Stack>
        ) : null}
      </Dialogo>
    </>
  );
}

function FormularioPeriodo({ onCerrar, onCreado }) {
  const { token } = useSesion();
  const hoy = new Date();
  const [anio, setAnio] = useState(String(hoy.getFullYear()));
  const [trimestre, setTrimestre] = useState(Math.floor(hoy.getMonth() / 3) + 1);
  const [abierto, setAbierto] = useState('si');
  const [fechaInicio, setFechaInicio] = useState('');
  const [fechaFin, setFechaFin] = useState('');
  const [errores, setErrores] = useState({});
  const [errorGeneral, setErrorGeneral] = useState(null);
  const [guardando, setGuardando] = useState(false);

  // El trimestre define los 3 meses; el calendario solo deja elegir dentro de ese rango.
  const rango = useMemo(() => {
    const a = parseInt(anio, 10);
    if (!Number.isInteger(a) || a < 2020 || a > 2100) return null;
    const pad = (n) => String(n).padStart(2, '0');
    const mes0 = (trimestre - 1) * 3;
    const fin = new Date(a, mes0 + 3, 0);
    return { min: `${a}-${pad(mes0 + 1)}-01`, max: `${a}-${pad(fin.getMonth() + 1)}-${pad(fin.getDate())}` };
  }, [anio, trimestre]);

  // Al cambiar de trimestre o año, el rango vuelve a cubrir el trimestre completo.
  useEffect(() => {
    if (rango) {
      setFechaInicio(rango.min);
      setFechaFin(rango.max);
    }
  }, [rango]);

  const guardar = async () => {
    const a = parseInt(anio, 10);
    if (!Number.isInteger(a) || a < 2020 || a > 2100) {
      setErrores({ anio: 'Escribe un año entre 2020 y 2100.' });
      return;
    }
    setErrores({});
    setErrorGeneral(null);
    setGuardando(true);
    try {
      onCreado(await periodosApi.crear(token, { anio: a, trimestre, fechaInicio, fechaFin, abierto: abierto === 'si' }));
    } catch (e) {
      if (e instanceof ApiError && e.detalles) setErrores(e.detalles);
      else setErrorGeneral(e.message);
      setGuardando(false);
    }
  };

  return (
    <Dialogo
      abierto
      titulo="Nuevo periodo"
      onCerrar={onCerrar}
      acciones={
        <>
          <Button onClick={onCerrar}>Cancelar</Button>
          <Button variant="contained" loading={guardando} onClick={guardar}>
            Crear periodo
          </Button>
        </>
      }
    >
      <TextField
        label="Año"
        required
        value={anio}
        onChange={(e) => setAnio(e.target.value.replace(/\D/g, ''))}
        error={!!errores.anio}
        helperText={errores.anio}
        slotProps={{ htmlInput: { inputMode: 'numeric', maxLength: 4 } }}
        sx={{ maxWidth: 160 }}
      />
      <Stack spacing={1.5}>
        <Opciones
          etiqueta="Trimestre *"
          valor={trimestre}
          onCambiar={setTrimestre}
          error={errores.trimestre}
          opciones={[1, 2, 3, 4].map((t) => ({ valor: t, texto: `Trimestre ${t}` }))}
        />
        <Typography sx={{ fontSize: 13, fontWeight: 600, color: 'text.primary' }}>
          De {MESES[trimestre - 1]}.
        </Typography>
      </Stack>

      <Stack spacing={2}>
        <Typography variant="body2" color="text.secondary">
          Elige el rango exacto de captura dentro del trimestre.
        </Typography>
        <Stack direction="row" sx={{ flexWrap: 'wrap', gap: 2 }}>
          <TextField
            label="Inicio del periodo"
            type="date"
            value={fechaInicio}
            onChange={(e) => setFechaInicio(e.target.value)}
            error={!!errores.fechaInicio}
            helperText={errores.fechaInicio}
            slotProps={{ htmlInput: { min: rango?.min, max: rango?.max }, inputLabel: { shrink: true } }}
            sx={{ maxWidth: 200 }}
          />
          <TextField
            label="Fin del periodo"
            type="date"
            value={fechaFin}
            onChange={(e) => setFechaFin(e.target.value)}
            error={!!errores.fechaFin}
            helperText={errores.fechaFin}
            slotProps={{ htmlInput: { min: fechaInicio || rango?.min, max: rango?.max }, inputLabel: { shrink: true } }}
            sx={{ maxWidth: 200 }}
          />
        </Stack>
      </Stack>
      <Opciones
        etiqueta="¿Abrirlo para captura?"
        valor={abierto}
        onCambiar={setAbierto}
        opciones={[
          { valor: 'si', texto: 'Sí, abrirlo ya' },
          { valor: 'no', texto: 'No, dejarlo cerrado' },
        ]}
      />
      {errorGeneral ? <Alert severity="error">{errorGeneral}</Alert> : null}
    </Dialogo>
  );
}

function DialogoProrroga({ periodo, onCerrar, onCambio }) {
  const { token } = useSesion();
  const avisar = useAvisar();
  const [prorrogas, setProrrogas] = useState([]);
  const [secretarias, setSecretarias] = useState([]);
  const [cargando, setCargando] = useState(true);
  const [paraTodas, setParaTodas] = useState(true);
  const [elegidas, setElegidas] = useState([]);
  const [fechaLimite, setFechaLimite] = useState('');
  const [error, setError] = useState(null);
  const [guardando, setGuardando] = useState(false);
  const [verHistorial, setVerHistorial] = useState(false);

  const cargar = useCallback(() => {
    setCargando(true);
    Promise.all([prorrogasApi.listar(token, periodo.id), catalogoApi.secretarias(token)])
      .then(([pr, sec]) => {
        setProrrogas(pr);
        setSecretarias(sec);
        setError(null);
      })
      .catch((e) => setError(e.message))
      .finally(() => setCargando(false));
  }, [token, periodo.id]);

  useEffect(() => {
    cargar();
  }, [cargar]);

  const alternar = (id) => setElegidas((xs) => (xs.includes(id) ? xs.filter((x) => x !== id) : [...xs, id]));

  const agregar = async () => {
    if (!fechaLimite) {
      setError('Elige una fecha límite.');
      return;
    }
    if (fechaLimite < minLimite) {
      setError('La fecha límite debe ser igual o posterior al cierre del trimestre.');
      return;
    }
    if (!paraTodas && elegidas.length === 0) {
      setError('Elige al menos una secretaría o marca «Todas».');
      return;
    }
    setError(null);
    setGuardando(true);
    try {
      await prorrogasApi.crear(token, periodo.id, { fechaLimite, paraTodas, secretariaIds: paraTodas ? [] : elegidas });
      avisar('Prórroga agregada.');
      setElegidas([]);
      setFechaLimite('');
      await cargar();
      onCambio?.();
    } catch (e) {
      setError(e.message);
    } finally {
      setGuardando(false);
    }
  };

  const hoy = new Date().toISOString().slice(0, 10);
  // La prórroga extiende el trimestre: no puede vencer antes de que el trimestre cierre.
  const minLimite = periodo.fechaFin && periodo.fechaFin > hoy ? periodo.fechaFin : hoy;

  return (
    <Dialogo
      abierto
      titulo={`Prórroga — ${periodo.etiqueta}`}
      onCerrar={onCerrar}
      acciones={
        <Button variant="contained" loading={guardando} onClick={agregar}>
          Agregar prórroga
        </Button>
      }
    >
      <Typography variant="body2" color="text.secondary">
        Deja que una secretaría (o todas) siga capturando este trimestre aunque esté cerrado, hasta la fecha que elijas.
      </Typography>

      <Stack spacing={2}>
        <Opciones
          etiqueta="¿A quién aplica?"
          valor={paraTodas ? 'todas' : 'elegir'}
          onCambiar={(v) => setParaTodas(v === 'todas')}
          opciones={[
            { valor: 'todas', texto: 'Todas las secretarías' },
            { valor: 'elegir', texto: 'Elegir secretarías' },
          ]}
        />
        {!paraTodas ? (
          <Stack
            sx={{ maxHeight: 220, overflowY: 'auto', border: '1px solid', borderColor: 'divider', borderRadius: 1, px: 1 }}
          >
            {secretarias.map((sec) => (
              <FormControlLabel
                key={sec.id}
                control={<Checkbox size="small" checked={elegidas.includes(sec.id)} onChange={() => alternar(sec.id)} />}
                label={sec.nombre}
              />
            ))}
          </Stack>
        ) : null}
        <TextField
          label="Fecha límite"
          type="date"
          value={fechaLimite}
          onChange={(e) => setFechaLimite(e.target.value)}
          slotProps={{ htmlInput: { min: minLimite }, inputLabel: { shrink: true } }}
          sx={{ maxWidth: 200 }}
        />
        {error ? <Alert severity="error">{error}</Alert> : null}
      </Stack>

      <Stack spacing={1}>
        <Button
          variant="text"
          size="small"
          startIcon={<HistoryRounded />}
          endIcon={verHistorial ? <ExpandLessRounded /> : <ExpandMoreRounded />}
          onClick={() => setVerHistorial((v) => !v)}
          sx={{ alignSelf: 'flex-start' }}
        >
          {verHistorial ? 'Ocultar historial' : `Ver historial de prórrogas (${prorrogas.length})`}
        </Button>
        <Collapse in={verHistorial}>
          {cargando ? (
            <Cargando />
          ) : prorrogas.length ? (
            <Stack spacing={1}>
              {prorrogas.map((p) => (
                <Stack key={p.id} direction="row" sx={{ alignItems: 'center', gap: 1, flexWrap: 'wrap' }}>
                  <Typography variant="body2">{p.secretaria}</Typography>
                  <Typography variant="body2" color="text.secondary">
                    · hasta {isoALargoConDia(p.fechaLimite)}
                  </Typography>
                  <Pastilla texto={p.vigente ? 'Vigente' : 'Vencida'} tono={p.vigente ? 'verde' : 'gris'} />
                </Stack>
              ))}
            </Stack>
          ) : (
            <Typography variant="body2" color="text.secondary">
              Este periodo no tiene prórrogas.
            </Typography>
          )}
        </Collapse>
      </Stack>
    </Dialogo>
  );
}
