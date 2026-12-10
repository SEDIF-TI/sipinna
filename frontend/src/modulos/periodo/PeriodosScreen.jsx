import { useCallback, useEffect, useState } from 'react';
import { Alert, Button, TextField, Typography } from '@mui/material';
import AddRounded from '@mui/icons-material/AddRounded';
import CalendarMonthOutlined from '@mui/icons-material/CalendarMonthOutlined';
import { ApiError } from '../../comun/api/client';
import { isoADmy } from '../../comun/fechas';
import Cargando from '../../comun/componentes/Cargando';
import Dialogo from '../../comun/componentes/Dialogo';
import Encabezado from '../../comun/componentes/Encabezado';
import EstadoVacio from '../../comun/componentes/EstadoVacio';
import { Pastilla } from '../../comun/componentes/Estatus';
import Opciones from '../../comun/componentes/Opciones';
import Tabla from '../../comun/componentes/Tabla';
import { useSesion } from '../auth/AuthContext';
import { periodosApi } from './api';

const MESES = ['enero a marzo', 'abril a junio', 'julio a septiembre', 'octubre a diciembre'];

// Solo la Secretaría Ejecutiva (superadmin) abre y cierra trimestres de captura.
export default function PeriodosScreen() {
  const { token } = useSesion();
  const [periodos, setPeriodos] = useState([]);
  const [cargando, setCargando] = useState(true);
  const [error, setError] = useState(null);
  const [exito, setExito] = useState(null);
  const [creando, setCreando] = useState(false);
  const [cerrar, setCerrar] = useState(null);
  const [cambiando, setCambiando] = useState(null);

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
    setExito(null);
    try {
      await periodosApi.estado(token, p.id, abierto);
      setExito(abierto ? `Se abrió ${p.etiqueta}.` : `Se cerró ${p.etiqueta}.`);
      await cargar();
    } catch (e) {
      setError(e.message);
    } finally {
      setCerrar(null);
      setCambiando(null);
    }
  };

  const abiertos = periodos.filter((p) => p.abierto);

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
      render: (p) =>
        p.abierto ? (
          <Button size="small" variant="outlined" color="error" onClick={() => setCerrar(p)}>
            Cerrar
          </Button>
        ) : (
          <Button
            size="small"
            variant="outlined"
            color="success"
            loading={cambiando === p.id}
            onClick={() => cambiarEstado(p, true)}
          >
            Abrir
          </Button>
        ),
    },
  ];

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
              setExito(null);
              setCreando(true);
            }}
          >
            Nuevo periodo
          </Button>
        }
      />

      {!cargando ? (
        abiertos.length ? (
          <Alert severity="success">Abierto para captura: {abiertos.map((p) => p.etiqueta).join(', ')}.</Alert>
        ) : (
          <Alert severity="warning">No hay ningún trimestre abierto: nadie puede capturar en este momento.</Alert>
        )
      ) : null}
      {exito ? <Alert severity="success">{exito}</Alert> : null}
      {error ? <Alert severity="error">{error}</Alert> : null}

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
            setExito(`Se creó ${p.etiqueta}${p.abierto ? ' y quedó abierto' : ' (cerrado)'}.`);
            await cargar();
          }}
        />
      ) : null}

      <Dialogo
        abierto={!!cerrar}
        titulo={cerrar ? `¿Cerrar ${cerrar.etiqueta}?` : ''}
        ancho="xs"
        onCerrar={() => setCerrar(null)}
        acciones={
          <>
            <Button onClick={() => setCerrar(null)}>Cancelar</Button>
            <Button
              variant="contained"
              color="error"
              loading={!!cerrar && cambiando === cerrar.id}
              onClick={() => cambiarEstado(cerrar, false)}
            >
              Cerrar periodo
            </Button>
          </>
        }
      >
        <Typography>
          Las secretarías ya no podrán crear, editar ni enviar registros de este trimestre. Puedes volver a abrirlo
          cuando quieras.
        </Typography>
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
  const [errores, setErrores] = useState({});
  const [errorGeneral, setErrorGeneral] = useState(null);
  const [guardando, setGuardando] = useState(false);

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
      onCreado(await periodosApi.crear(token, { anio: a, trimestre, abierto: abierto === 'si' }));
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
      <Opciones
        etiqueta="Trimestre *"
        valor={trimestre}
        onCambiar={setTrimestre}
        error={errores.trimestre}
        ayuda={`De ${MESES[trimestre - 1]}.`}
        opciones={[1, 2, 3, 4].map((t) => ({ valor: t, texto: `Trimestre ${t}` }))}
      />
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
