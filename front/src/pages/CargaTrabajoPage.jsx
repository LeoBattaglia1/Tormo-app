import { useMemo, useState } from "react";
import { User, DollarSign, Calendar, CheckCircle2, Clock } from "lucide-react";
import { api } from "../services/api";
import ConfirmModal from "../components/ConfirmModal";
import ModuloHeader from "../components/ModuloHeader";

function getHoyISO() {
  const hoy = new Date();
  const y = hoy.getFullYear();
  const m = String(hoy.getMonth() + 1).padStart(2, "0");
  const d = String(hoy.getDate()).padStart(2, "0");
  return `${y}-${m}-${d}`;
}

function formatFechaCorta(fechaISO) {
  if (!fechaISO) return "";
  const [y, m, d] = fechaISO.split("-");
  return `${d}/${m}/${y}`;
}

function parsearMiles(valorFormateado) {
  const soloDigitos = String(valorFormateado || "").replace(/\D/g, "");
  return soloDigitos ? Number(soloDigitos) : 0;
}

function formatearConPuntos(valorInput) {
  const num = parsearMiles(valorInput);
  if (!valorInput || String(valorInput).replace(/\D/g, "") === "") return "";
  return new Intl.NumberFormat("es-AR", { maximumFractionDigits: 0 }).format(
    num,
  );
}

function formatARS(num) {
  return new Intl.NumberFormat("es-AR", {
    style: "currency",
    currency: "ARS",
    maximumFractionDigits: 0,
  }).format(Number(num) || 0);
}

export default function CargaTrabajoPage({ onSalir }) {
  const [fecha, setFecha] = useState(() => getHoyISO());
  const [cliente, setCliente] = useState("");
  const [costoTexto, setCostoTexto] = useState("");
  const [pagoTexto, setPagoTexto] = useState("");

  const [modalOpen, setModalOpen] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [feedback, setFeedback] = useState(null);

  const costoNum = parsearMiles(costoTexto);
  const pagoNum = parsearMiles(pagoTexto);

  const estadoCalculo = useMemo(() => {
    if (costoNum <= 0) {
      return { valido: false, errorMsg: "", saldo: 0, esSaldado: false };
    }
    if (pagoNum > costoNum) {
      return {
        valido: false,
        errorMsg: "El pago supera el costo del trabajo.",
        saldo: 0,
        esSaldado: false,
      };
    }
    const saldo = costoNum - pagoNum;
    return {
      valido: true,
      errorMsg: "",
      saldo,
      esSaldado: saldo === 0,
    };
  }, [costoNum, pagoNum]);

  function handleAbrirConfirmacion(e) {
    e.preventDefault();
    setFeedback(null);

    if (!fecha) {
      setFeedback({ tipo: "err", texto: "Completá la fecha." });
      return;
    }
    if (!cliente.trim()) {
      setFeedback({ tipo: "err", texto: "Completá el cliente." });
      return;
    }
    if (!estadoCalculo.valido) {
      setFeedback({
        tipo: "err",
        texto: estadoCalculo.errorMsg || "Ingresá el costo del trabajo.",
      });
      return;
    }

    setModalOpen(true);
  }

  async function handleConfirmarPost() {
    setSubmitting(true);
    setFeedback(null);
    try {
      await api.createTrabajo({
        cliente: cliente.trim(),
        fecha,
        precioTrabajo: costoNum,
        pagoRealizado: pagoNum,
      });

      setModalOpen(false);
      setFecha(getHoyISO());
      setCliente("");
      setCostoTexto("");
      setPagoTexto("");

      setFeedback({
        tipo: "ok",
        texto: "Guardado con exito",
      });
    } catch (err) {
      setModalOpen(false);
      setFeedback({
        tipo: "err",
        texto: err.message || "Error al guardar.",
      });
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <div className="space-y-3 overflow-x-hidden">
      <ModuloHeader
        titulo="Cargar Trabajo"
        onSalir={onSalir}
        colorTitulo="text-sky-700"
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

      <form onSubmit={handleAbrirConfirmacion} className="space-y-2.5 min-w-0">
        {/* 1. Fecha primero */}
        <div className="bg-white border border-slate-200/90 focus-within:border-sky-500 transition rounded-2xl p-2.5 shadow-[0_2px_10px_rgba(15,23,42,0.04)] min-w-0 overflow-hidden">
          <label
            htmlFor="fecha"
            className="block text-xs font-semibold text-slate-600 mb-1"
          >
            Fecha
          </label>
          <div className="relative w-full min-w-0 overflow-hidden">
            <Calendar className="w-4 h-4 text-sky-600 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none z-10" />
            <input
              id="fecha"
              type="date"
              value={fecha}
              onChange={(e) => setFecha(e.target.value)}
              className="block w-full max-w-full min-w-0 box-border bg-slate-50 border border-slate-200 focus:border-sky-500 focus:bg-white rounded-xl py-2 pl-9 pr-2.5 text-sm font-semibold text-slate-900 outline-none appearance-none transition"
            />
          </div>
        </div>

        {/* 2. Cliente segundo */}
        <div className="bg-white border border-slate-200/90 focus-within:border-sky-500 transition rounded-2xl p-2.5 shadow-[0_2px_10px_rgba(15,23,42,0.04)] min-w-0 overflow-hidden">
          <label
            htmlFor="cliente"
            className="block text-xs font-semibold text-slate-600 mb-1"
          >
            Cliente
          </label>
          <div className="relative w-full max-w-full min-w-0">
            <User className="w-4 h-4 text-sky-600 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
            <input
              id="cliente"
              type="text"
              value={cliente}
              onChange={(e) => setCliente(e.target.value)}
              placeholder="Nombre o apellido"
              className="block w-full max-w-full min-w-0 box-border bg-slate-50 border border-slate-200 focus:border-sky-500 focus:bg-white rounded-xl py-2 pl-9 pr-3 text-sm text-slate-900 placeholder:text-slate-400 outline-none transition"
            />
          </div>
        </div>

        {/* 3. Costo del trabajo */}
        <div className="bg-white border border-slate-200/90 focus-within:border-emerald-500 transition rounded-2xl p-2.5 shadow-[0_2px_10px_rgba(15,23,42,0.04)] min-w-0 overflow-hidden">
          <label
            htmlFor="costo"
            className="block text-xs font-semibold text-slate-600 mb-1"
          >
            Costo del trabajo
          </label>
          <div className="relative w-full max-w-full min-w-0">
            <DollarSign className="w-4 h-4 text-emerald-600 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
            <input
              id="costo"
              type="text"
              inputMode="numeric"
              value={costoTexto}
              onChange={(e) =>
                setCostoTexto(formatearConPuntos(e.target.value))
              }
              placeholder="0"
              className="block w-full max-w-full min-w-0 box-border bg-slate-50 border border-slate-200 focus:border-emerald-500 focus:bg-white rounded-xl py-2 pl-9 pr-3 text-sm font-bold text-slate-900 placeholder:text-slate-400 outline-none transition"
            />
          </div>
        </div>

        {/* 4. Pago realizado por el cliente */}
        <div className="bg-white border border-slate-200/90 focus-within:border-amber-500 transition rounded-2xl p-2.5 shadow-[0_2px_10px_rgba(15,23,42,0.04)] min-w-0 overflow-hidden">
          <label
            htmlFor="pago"
            className="block text-xs font-semibold text-slate-600 mb-1"
          >
            Pago realizado por el cliente
          </label>
          <div className="relative w-full max-w-full min-w-0">
            <DollarSign className="w-4 h-4 text-amber-600 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
            <input
              id="pago"
              type="text"
              inputMode="numeric"
              value={pagoTexto}
              onChange={(e) => setPagoTexto(formatearConPuntos(e.target.value))}
              placeholder="0"
              className="block w-full max-w-full min-w-0 box-border bg-slate-50 border border-slate-200 focus:border-amber-500 focus:bg-white rounded-xl py-2 pl-9 pr-3 text-sm font-bold text-slate-900 placeholder:text-slate-400 outline-none transition"
            />
          </div>
        </div>

        {costoNum > 0 && estadoCalculo.valido && (
          <div
            className={`rounded-2xl px-3.5 py-2.5 border flex items-center gap-2 text-xs font-semibold ${
              estadoCalculo.esSaldado
                ? "bg-emerald-50 border-emerald-300 text-emerald-800"
                : "bg-amber-50 border-amber-300 text-amber-800"
            }`}
          >
            {estadoCalculo.esSaldado ? (
              <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0" />
            ) : (
              <Clock className="w-4 h-4 text-amber-600 shrink-0" />
            )}
            <span>
              {estadoCalculo.esSaldado
                ? "Saldado"
                : `Pendiente: ${formatARS(estadoCalculo.saldo)}`}
            </span>
          </div>
        )}

        <button
          type="submit"
          className="mt-2 w-full py-3.5 px-5 rounded-2xl bg-gradient-to-r from-emerald-500 via-teal-500 to-sky-500 hover:brightness-110 active:scale-[0.98] transition text-white font-extrabold text-sm shadow-md shadow-sky-500/20 cursor-pointer"
        >
          Guardar Trabajo
        </button>
      </form>

      <ConfirmModal
        open={modalOpen}
        title="¿Confirmar carga?"
        confirmText="Confirmar"
        cancelText="Cancelar"
        loading={submitting}
        onCancel={() => !submitting && setModalOpen(false)}
        onConfirm={handleConfirmarPost}
        details={[
          {
            label: "Fecha",
            value: formatFechaCorta(fecha),
            className: "text-sky-700",
          },
          { label: "Cliente", value: cliente.trim() },
          {
            label: "Costo",
            value: formatARS(costoNum),
            className: "text-emerald-700",
          },
          {
            label: "Pago",
            value: formatARS(pagoNum),
            className: "text-amber-700",
          },
          {
            label: "Estado",
            value: estadoCalculo.esSaldado
              ? "Saldado"
              : `Pendiente: ${formatARS(estadoCalculo.saldo)}`,
            className: estadoCalculo.esSaldado
              ? "text-emerald-700"
              : "text-amber-700",
          },
        ]}
      />
    </div>
  );
}
