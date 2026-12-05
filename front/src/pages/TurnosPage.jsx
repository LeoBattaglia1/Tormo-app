import { useEffect, useMemo, useState } from "react";
import {
  User,
  MapPin,
  Clock,
  ChevronLeft,
  ChevronRight,
  CheckCircle2,
  X,
} from "lucide-react";
import { api } from "../services/api";
import ModuloHeader from "../components/ModuloHeader";
import ConfirmModal from "../components/ConfirmModal";

const DIAS_SEMANA = ["Lun", "Mar", "Mié", "Jue", "Vie", "Sáb", "Dom"];
const MESES_LARGO = [
  "Enero",
  "Febrero",
  "Marzo",
  "Abril",
  "Mayo",
  "Junio",
  "Julio",
  "Agosto",
  "Septiembre",
  "Octubre",
  "Noviembre",
  "Diciembre",
];

function getHoyISO() {
  const hoy = new Date();
  const y = hoy.getFullYear();
  const m = String(hoy.getMonth() + 1).padStart(2, "0");
  const d = String(hoy.getDate()).padStart(2, "0");
  return `${y}-${m}-${d}`;
}

function buildFechaISO(anio, mesIdx, dia) {
  const m = String(mesIdx + 1).padStart(2, "0");
  const d = String(dia).padStart(2, "0");
  return `${anio}-${m}-${d}`;
}

function formatFechaCorta(fechaISO) {
  if (!fechaISO) return "";
  const [y, m, d] = fechaISO.slice(0, 10).split("-");
  return `${d}/${m}/${y}`;
}

function compararTurnos(a, b) {
  const cmpFecha = String(a.fecha || "").localeCompare(String(b.fecha || ""));
  if (cmpFecha !== 0) return cmpFecha;
  return String(a.hora || "").localeCompare(String(b.hora || ""));
}

export default function TurnosPage({ onSalir }) {
  const hoyISO = getHoyISO();
  const [anioInicial, mesInicial] = hoyISO.split("-").map(Number);

  const [cliente, setCliente] = useState("");
  const [hora, setHora] = useState("");
  const [direccion, setDireccion] = useState("");
  const [anioVista, setAnioVista] = useState(anioInicial);
  const [mesVista, setMesVista] = useState(mesInicial - 1);
  const [fechaSeleccionada, setFechaSeleccionada] = useState(hoyISO);

  const [turnos, setTurnos] = useState([]);
  const [feedback, setFeedback] = useState(null);

  const [confirmCrearOpen, setConfirmCrearOpen] = useState(false);
  const [guardando, setGuardando] = useState(false);

  // Modal al tocar un día con turno en el almanaque
  const [fechaModalDia, setFechaModalDia] = useState(null);

  const [turnoAEliminar, setTurnoAEliminar] = useState(null);
  const [eliminando, setEliminando] = useState(false);

  async function sincronizarYLimpiarVencidos(listaCruda) {
    const hoy = getHoyISO();
    const validos = (Array.isArray(listaCruda) ? listaCruda : [])
      .filter((t) => t && t.fecha && t.fecha >= hoy)
      .sort(compararTurnos);

    const vencidos = (Array.isArray(listaCruda) ? listaCruda : []).filter(
      (t) => t && t.fecha && t.fecha < hoy,
    );

    if (vencidos.length > 0) {
      await Promise.allSettled(vencidos.map((v) => api.deleteTurno(v.id)));
    }

    return validos;
  }

  async function cargarTurnos() {
    try {
      const data = await api.getTurnos();
      const vigentes = await sincronizarYLimpiarVencidos(data);
      setTurnos(vigentes);
    } catch (err) {
      setFeedback({
        tipo: "err",
        texto: err.message || "Error al cargar turnos.",
      });
    }
  }

  useEffect(() => {
    cargarTurnos();
  }, []);

  const celdasCalendario = useMemo(() => {
    const primerDiaMes = new Date(anioVista, mesVista, 1);
    const totalDiasMes = new Date(anioVista, mesVista + 1, 0).getDate();
    const offsetLunes = (primerDiaMes.getDay() + 6) % 7;

    const celdas = [];
    for (let i = 0; i < offsetLunes; i++) {
      celdas.push({ vacio: true, key: `empty-${i}` });
    }
    for (let dia = 1; dia <= totalDiasMes; dia++) {
      const iso = buildFechaISO(anioVista, mesVista, dia);
      celdas.push({
        vacio: false,
        dia,
        iso,
        key: iso,
      });
    }
    return celdas;
  }, [anioVista, mesVista]);

  const turnosPorFecha = useMemo(() => {
    const mapa = new Map();
    for (const t of turnos) {
      if (!t?.fecha) continue;
      if (!mapa.has(t.fecha)) mapa.set(t.fecha, []);
      mapa.get(t.fecha).push(t);
    }
    for (const lista of mapa.values()) {
      lista.sort(compararTurnos);
    }
    return mapa;
  }, [turnos]);

  const turnosDelDiaModal = useMemo(() => {
    if (!fechaModalDia) return [];
    return turnosPorFecha.get(fechaModalDia) || [];
  }, [fechaModalDia, turnosPorFecha]);

  function mesAnterior() {
    if (mesVista === 0) {
      setMesVista(11);
      setAnioVista((a) => a - 1);
    } else {
      setMesVista((m) => m - 1);
    }
  }

  function mesSiguiente() {
    if (mesVista === 11) {
      setMesVista(0);
      setAnioVista((a) => a + 1);
    } else {
      setMesVista((m) => m + 1);
    }
  }

  function handleClickDia(celda) {
    setFechaSeleccionada(celda.iso);
    if (turnosPorFecha.has(celda.iso)) {
      setFechaModalDia(celda.iso);
    }
  }

  function handleSolicitarGuardarTurno(e) {
    e.preventDefault();
    setFeedback(null);

    if (!cliente.trim()) {
      setFeedback({ tipo: "err", texto: "Completá el cliente." });
      return;
    }
    if (!fechaSeleccionada) {
      setFeedback({ tipo: "err", texto: "Seleccioná un día en el almanaque." });
      return;
    }
    if (fechaSeleccionada < getHoyISO()) {
      setFeedback({ tipo: "err", texto: "Elegí hoy o una fecha futura." });
      return;
    }

    setConfirmCrearOpen(true);
  }

  async function handleConfirmarGuardarTurno() {
    setGuardando(true);
    try {
      await api.createTurno({
        cliente: cliente.trim(),
        fecha: fechaSeleccionada,
        hora: hora.trim(),
        direccion: direccion.trim(),
      });

      setConfirmCrearOpen(false);
      setCliente("");
      setHora("");
      setDireccion("");
      setFeedback({ tipo: "ok", texto: "Guardado con exito" });
      await cargarTurnos();
    } catch (err) {
      setConfirmCrearOpen(false);
      setFeedback({
        tipo: "err",
        texto: err.message || "Error al guardar el turno.",
      });
    } finally {
      setGuardando(false);
    }
  }

  async function handleConfirmarEliminarTurno() {
    if (!turnoAEliminar) return;
    setEliminando(true);
    try {
      await api.deleteTurno(turnoAEliminar.id);
      setTurnoAEliminar(null);
      setFeedback({ tipo: "ok", texto: "Guardado con exito" });
      await cargarTurnos();
    } catch (err) {
      setTurnoAEliminar(null);
      setFeedback({
        tipo: "err",
        texto: err.message || "Error al eliminar el turno.",
      });
    } finally {
      setEliminando(false);
    }
  }

  return (
    <div className="space-y-3 overflow-x-hidden">
      <ModuloHeader
        titulo="Turnos"
        onSalir={onSalir}
        colorTitulo="text-violet-700"
      />

      {feedback && (
        <div
          className={`rounded-2xl px-3.5 py-2.5 text-xs font-semibold border flex items-center gap-2 ${
            feedback.tipo === "ok"
              ? "bg-emerald-50 border-emerald-300 text-emerald-800"
              : "bg-rose-50 border-rose-300 text-rose-800"
          }`}
        >
          <CheckCircle2 className="w-4 h-4 shrink-0" />
          <span>{feedback.texto}</span>
        </div>
      )}

      <form
        onSubmit={handleSolicitarGuardarTurno}
        className="space-y-3 min-w-0"
      >
        {/* Cliente */}
        <div className="bg-white/95 border border-slate-200/90 focus-within:border-violet-500 transition rounded-2xl p-3 shadow-xs min-w-0 overflow-hidden">
          <label
            htmlFor="turno-cliente"
            className="block text-xs font-bold text-slate-700 mb-1"
          >
            Cliente
          </label>
          <div className="relative w-full min-w-0">
            <User className="w-4 h-4 text-violet-600 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
            <input
              id="turno-cliente"
              type="text"
              value={cliente}
              onChange={(e) => setCliente(e.target.value)}
              className="block w-full max-w-full min-w-0 box-border bg-slate-100/80 border border-slate-300 focus:border-violet-500 focus:bg-white rounded-xl py-2.5 pl-9 pr-3 text-sm text-slate-900 outline-none transition"
            />
          </div>
        </div>

        {/* Horario y Dirección */}
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 min-w-0">
          <div className="bg-white/95 border border-slate-200/90 focus-within:border-violet-500 transition rounded-2xl p-3 shadow-xs min-w-0 overflow-hidden">
            <label
              htmlFor="turno-hora"
              className="block text-xs font-bold text-slate-700 mb-1"
            >
              Horario
            </label>
            <div className="relative w-full min-w-0 overflow-hidden">
              <Clock className="w-4 h-4 text-violet-600 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none z-10" />
              <input
                id="turno-hora"
                type="time"
                value={hora}
                onChange={(e) => setHora(e.target.value)}
                className="block w-full max-w-full min-w-0 box-border bg-slate-100/80 border border-slate-300 focus:border-violet-500 focus:bg-white rounded-xl py-2.5 pl-9 pr-2.5 text-sm font-semibold text-slate-900 outline-none appearance-none transition"
              />
            </div>
          </div>

          <div className="bg-white/95 border border-slate-200/90 focus-within:border-sky-500 transition rounded-2xl p-3 shadow-xs min-w-0 overflow-hidden">
            <label
              htmlFor="turno-direccion"
              className="block text-xs font-bold text-slate-700 mb-1"
            >
              Dirección
            </label>
            <div className="relative w-full min-w-0">
              <MapPin className="w-4 h-4 text-sky-600 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
              <input
                id="turno-direccion"
                type="text"
                value={direccion}
                onChange={(e) => setDireccion(e.target.value)}
                className="block w-full max-w-full min-w-0 box-border bg-slate-100/80 border border-slate-300 focus:border-sky-500 focus:bg-white rounded-xl py-2.5 pl-9 pr-3 text-sm text-slate-900 outline-none transition"
              />
            </div>
          </div>
        </div>

        {/* Almanaque: admite varios turnos el mismo día; tocar un día con turno abre su modal */}
        <div className="bg-white/95 border border-slate-200/90 rounded-2xl p-3 space-y-2.5 shadow-xs">
          <div className="flex items-center justify-between">
            <button
              type="button"
              onClick={mesAnterior}
              className="p-2 rounded-xl bg-slate-100 hover:bg-slate-200 border border-slate-300/80 text-slate-700 cursor-pointer"
              aria-label="Mes anterior"
            >
              <ChevronLeft className="w-4 h-4" />
            </button>

            <span className="text-sm font-extrabold text-slate-900">
              {MESES_LARGO[mesVista]} {anioVista}
            </span>

            <button
              type="button"
              onClick={mesSiguiente}
              className="p-2 rounded-xl bg-slate-100 hover:bg-slate-200 border border-slate-300/80 text-slate-700 cursor-pointer"
              aria-label="Mes siguiente"
            >
              <ChevronRight className="w-4 h-4" />
            </button>
          </div>

          <div className="grid grid-cols-7 gap-1 text-center">
            {DIAS_SEMANA.map((d) => (
              <span
                key={d}
                className="text-[11px] font-bold text-slate-500 py-1"
              >
                {d}
              </span>
            ))}
          </div>

          <div className="grid grid-cols-7 gap-1">
            {celdasCalendario.map((celda) => {
              if (celda.vacio) {
                return <div key={celda.key} className="h-10 rounded-xl" />;
              }

              const seleccionada = celda.iso === fechaSeleccionada;
              const esHoy = celda.iso === hoyISO;
              const turnosDia = turnosPorFecha.get(celda.iso) || [];
              const tieneTurno = turnosDia.length > 0;
              const esPasado = celda.iso < hoyISO;

              return (
                <button
                  key={celda.key}
                  type="button"
                  disabled={esPasado}
                  onClick={() => handleClickDia(celda)}
                  title={
                    tieneTurno
                      ? `${turnosDia.length} turno(s) el ${formatFechaCorta(celda.iso)}`
                      : formatFechaCorta(celda.iso)
                  }
                  className={`relative h-10 rounded-xl flex flex-col items-center justify-center text-xs font-bold transition border ${
                    esPasado
                      ? "bg-slate-100/60 border-transparent text-slate-400 cursor-not-allowed"
                      : seleccionada
                        ? "bg-gradient-to-br from-violet-600 to-fuchsia-600 border-violet-600 text-white shadow-sm cursor-pointer"
                        : esHoy
                          ? "bg-violet-50 border-violet-400 text-violet-700 hover:bg-violet-100 cursor-pointer"
                          : "bg-slate-100/80 border-slate-200 text-slate-800 hover:border-violet-400 cursor-pointer"
                  }`}
                >
                  <span>{celda.dia}</span>
                  {tieneTurno && !esPasado && (
                    <div className="flex items-center gap-0.5 mt-0.5">
                      <span
                        className={`w-1.5 h-1.5 rounded-full ${
                          seleccionada ? "bg-white" : "bg-emerald-500"
                        }`}
                      />
                      {turnosDia.length > 1 && (
                        <span
                          className={`text-[9px] font-black leading-none ${
                            seleccionada ? "text-white" : "text-emerald-700"
                          }`}
                        >
                          {turnosDia.length}
                        </span>
                      )}
                    </div>
                  )}
                </button>
              );
            })}
          </div>

          <p className="text-[11px] font-medium text-slate-500 text-center">
            Podés agendar varios turnos el mismo día. Tocá un día con punto
            verde para verlos.
          </p>
        </div>

        {/* Botón Guardar Turno */}
        <button
          type="submit"
          className="w-full py-3.5 px-5 rounded-2xl bg-gradient-to-r from-violet-600 via-purple-600 to-fuchsia-600 hover:brightness-110 active:scale-[0.98] transition text-white font-extrabold text-sm shadow-md shadow-violet-600/20 cursor-pointer"
        >
          Guardar Turno
        </button>
      </form>

      {/* Confirmación antes de guardar el turno */}
      <ConfirmModal
        open={confirmCrearOpen}
        title="¿Confirmar turno?"
        confirmText="Confirmar"
        cancelText="Cancelar"
        loading={guardando}
        onCancel={() => !guardando && setConfirmCrearOpen(false)}
        onConfirm={handleConfirmarGuardarTurno}
        details={[
          {
            label: "Fecha",
            value: formatFechaCorta(fechaSeleccionada),
            className: "text-violet-700",
          },
          ...(hora.trim()
            ? [
                {
                  label: "Horario",
                  value: hora.trim(),
                  className: "text-violet-700",
                },
              ]
            : []),
          { label: "Cliente", value: cliente.trim() },
          { label: "Dirección", value: direccion.trim() || "—" },
        ]}
      />

      {/* Modal de turnos del día tocado en el almanaque */}
      {fechaModalDia && !turnoAEliminar && (
        <div className="fixed inset-0 z-40 bg-slate-900/50 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="w-full max-w-sm bg-white border border-slate-200 rounded-3xl p-5 text-slate-900 shadow-2xl max-h-[82vh] flex flex-col">
            <div className="flex items-center justify-between gap-2 pb-3 border-b border-slate-200">
              <div>
                <h2 className="text-base font-extrabold text-violet-700">
                  Turnos del {formatFechaCorta(fechaModalDia)}
                </h2>
              </div>
              <button
                type="button"
                onClick={() => setFechaModalDia(null)}
                className="p-2 rounded-xl text-slate-400 hover:text-slate-700 hover:bg-slate-100 cursor-pointer"
                aria-label="Cerrar"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="mt-3 space-y-2 overflow-y-auto pr-0.5 flex-1">
              {turnosDelDiaModal.length === 0 ? (
                <p className="text-xs text-slate-500 text-center py-6">
                  Sin turnos para este día.
                </p>
              ) : (
                turnosDelDiaModal.map((t) => (
                  <div
                    key={t.id}
                    className="bg-slate-100/80 border border-slate-200 rounded-2xl p-3.5 flex items-center justify-between gap-2.5"
                  >
                    <div className="min-w-0 space-y-0.5">
                      <div className="flex items-center gap-2">
                        {t.hora && (
                          <span className="text-xs font-extrabold px-2 py-0.5 rounded-lg bg-violet-100 text-violet-800 shrink-0">
                            {t.hora} hs
                          </span>
                        )}
                        <p className="text-sm font-extrabold text-slate-900 truncate">
                          {t.cliente}
                        </p>
                      </div>
                      {t.direccion && (
                        <p className="text-xs font-medium text-slate-600 truncate">
                          {t.direccion}
                        </p>
                      )}
                    </div>

                    <button
                      type="button"
                      onClick={() => setTurnoAEliminar(t)}
                      className="p-2 rounded-xl bg-rose-50 hover:bg-rose-100 border border-rose-200 text-rose-600 transition shrink-0 cursor-pointer"
                      aria-label={`Borrar turno de ${t.cliente}`}
                    >
                      <X className="w-4 h-4" />
                    </button>
                  </div>
                ))
              )}
            </div>
          </div>
        </div>
      )}

      {/* Confirmación para borrar un turno */}
      <ConfirmModal
        open={Boolean(turnoAEliminar)}
        title="¿Eliminar turno?"
        confirmText="Eliminar"
        cancelText="Cancelar"
        loading={eliminando}
        onCancel={() => !eliminando && setTurnoAEliminar(null)}
        onConfirm={handleConfirmarEliminarTurno}
        details={
          turnoAEliminar
            ? [
                {
                  label: "Fecha",
                  value: formatFechaCorta(turnoAEliminar.fecha),
                  className: "text-violet-700",
                },
                ...(turnoAEliminar.hora
                  ? [
                      {
                        label: "Horario",
                        value: `${turnoAEliminar.hora} hs`,
                        className: "text-violet-700",
                      },
                    ]
                  : []),
                { label: "Cliente", value: turnoAEliminar.cliente },
                ...(turnoAEliminar.direccion
                  ? [{ label: "Dirección", value: turnoAEliminar.direccion }]
                  : []),
              ]
            : []
        }
      />
    </div>
  );
}
