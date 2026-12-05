import { useEffect, useMemo, useState } from "react";
import { Plus, Trash2, CheckCircle2, FileDown } from "lucide-react";
import { jsPDF } from "jspdf";
import ModuloHeader from "../components/ModuloHeader";

function getHoyLocalISO() {
  const hoy = new Date();
  const y = hoy.getFullYear();
  const m = String(hoy.getMonth() + 1).padStart(2, "0");
  const d = String(hoy.getDate()).padStart(2, "0");
  return `${y}-${m}-${d}`;
}

function formatFechaCorta(fechaISO) {
  if (!fechaISO) return "";
  const [y, m, d] = fechaISO.slice(0, 10).split("-");
  return `${d}/${m}/${y}`;
}

function formatFechaArchivo(fechaISO) {
  if (!fechaISO) return "";
  const [y, m, d] = fechaISO.slice(0, 10).split("-");
  return `${d}-${m}-${y}`;
}

function parsearMiles(valor) {
  const soloDigitos = String(valor || "").replace(/\D/g, "");
  return soloDigitos ? Number(soloDigitos) : 0;
}

function formatearConPuntos(valor) {
  const soloDigitos = String(valor || "").replace(/\D/g, "");
  if (!soloDigitos) return "";
  return new Intl.NumberFormat("es-AR", { maximumFractionDigits: 0 }).format(
    Number(soloDigitos),
  );
}

function formatARS(num) {
  return new Intl.NumberFormat("es-AR", {
    style: "currency",
    currency: "ARS",
    maximumFractionDigits: 0,
  }).format(Number(num) || 0);
}

function construirTextoInstalacion(frigoriasTexto) {
  const frigos = formatearConPuntos(frigoriasTexto) || "___";
  return `Instalacion de Aire Acondicionado de ${frigos} Frigorias. Incluye materiales y mano de obra`;
}

function cargarImagenSinFondoOscuro(src) {
  return new Promise((resolve) => {
    const img = new Image();
    img.crossOrigin = "anonymous";
    img.onload = () => {
      try {
        const w = img.naturalWidth || img.width;
        const h = img.naturalHeight || img.height;
        const canvas = document.createElement("canvas");
        canvas.width = w;
        canvas.height = h;
        const ctx = canvas.getContext("2d");
        ctx.drawImage(img, 0, 0);

        const imageData = ctx.getImageData(0, 0, w, h);
        const data = imageData.data;

        // Muestreamos el tono de fondo en las esquinas
        const esquinas = [
          0,
          (w - 1) * 4,
          (h - 1) * w * 4,
          ((h - 1) * w + (w - 1)) * 4,
        ];
        let bgR = 38;
        let bgG = 38;
        let bgB = 42;
        let validCorners = 0;
        let sumR = 0;
        let sumG = 0;
        let sumB = 0;

        for (const idx of esquinas) {
          if (idx >= 0 && idx + 2 < data.length) {
            sumR += data[idx];
            sumG += data[idx + 1];
            sumB += data[idx + 2];
            validCorners++;
          }
        }
        if (validCorners > 0) {
          bgR = sumR / validCorners;
          bgG = sumG / validCorners;
          bgB = sumB / validCorners;
        }

        // Volvemos transparentes los píxeles oscuros/similares al fondo de la foto
        for (let i = 0; i < data.length; i += 4) {
          const r = data[i];
          const g = data[i + 1];
          const b = data[i + 2];
          const maxC = Math.max(r, g, b);
          const minC = Math.min(r, g, b);
          const saturacion = maxC - minC;

          const distFondo = Math.hypot(r - bgR, g - bgG, b - bgB);

          // Fondo oscuro neutro/grisáceo alrededor del copo y las letras
          if (distFondo < 34 && saturacion < 28 && maxC < 95) {
            data[i + 3] = 0;
          } else if (distFondo < 52 && saturacion < 24 && maxC < 115) {
            // Borde suavizado para evitar serrucho
            const factor = (distFondo - 34) / 18;
            data[i + 3] = Math.round(
              Math.max(0, Math.min(1, factor)) * data[i + 3],
            );
          }
        }

        ctx.putImageData(imageData, 0, 0);
        resolve({
          dataUrl: canvas.toDataURL("image/png"),
          width: w,
          height: h,
        });
      } catch {
        resolve(null);
      }
    };
    img.onerror = () => resolve(null);
    img.src = src;
  });
}

function sanitizarParteNombre(texto) {
  return String(texto || "")
    .trim()
    .replace(/[\\/:*?"<>|]+/g, "")
    .replace(/\s+/g, " ");
}

export default function PresupuestoPage({ onSalir }) {
  const fechaHoy = getHoyLocalISO();

  const [cliente, setCliente] = useState("");
  const [frigoriasTexto, setFrigoriasTexto] = useState("");
  const [importeBaseTexto, setImporteBaseTexto] = useState("");
  const [linea1EditadaManual, setLinea1EditadaManual] = useState(false);

  const [filas, setFilas] = useState(() => [
    {
      id: "item-1",
      descripcion: construirTextoInstalacion(""),
      importeTexto: "",
    },
  ]);

  const [feedback, setFeedback] = useState(null);
  const [generandoPdf, setGenerandoPdf] = useState(false);

  useEffect(() => {
    setFilas((prev) => {
      if (prev.length === 0) return prev;
      const primera = prev[0];
      const nuevaDesc = linea1EditadaManual
        ? primera.descripcion
        : construirTextoInstalacion(frigoriasTexto);
      const nuevoImp = importeBaseTexto;

      if (
        primera.descripcion === nuevaDesc &&
        primera.importeTexto === nuevoImp
      ) {
        return prev;
      }

      const copia = [...prev];
      copia[0] = {
        ...primera,
        descripcion: nuevaDesc,
        importeTexto: nuevoImp,
      };
      return copia;
    });
  }, [frigoriasTexto, importeBaseTexto, linea1EditadaManual]);

  function handleChangeDescripcion(id, index, valor) {
    if (index === 0) {
      setLinea1EditadaManual(true);
    }
    setFilas((prev) =>
      prev.map((f) => (f.id === id ? { ...f, descripcion: valor } : f)),
    );
  }

  function handleChangeImporte(id, index, valor) {
    const formateado = formatearConPuntos(valor);
    if (index === 0) {
      setImporteBaseTexto(formateado);
    }
    setFilas((prev) =>
      prev.map((f) => (f.id === id ? { ...f, importeTexto: formateado } : f)),
    );
  }

  function agregarLinea() {
    setFilas((prev) => [
      ...prev,
      {
        id: `item-${Date.now()}-${prev.length + 1}`,
        descripcion: "",
        importeTexto: "",
      },
    ]);
  }

  function eliminarLinea(id, index) {
    if (index === 0) return;
    setFilas((prev) => prev.filter((f) => f.id !== id));
  }

  const totalGeneral = useMemo(
    () => filas.reduce((acc, f) => acc + parsearMiles(f.importeTexto), 0),
    [filas],
  );

  async function handleCrearPresupuesto(e) {
    e.preventDefault();
    setFeedback(null);

    if (!cliente.trim()) {
      setFeedback({ tipo: "err", texto: "Completá el nombre del cliente." });
      return;
    }

    if (filas.some((f) => !f.descripcion.trim())) {
      setFeedback({
        tipo: "err",
        texto: "Completá la descripción de todas las filas.",
      });
      return;
    }

    if (totalGeneral <= 0) {
      setFeedback({ tipo: "err", texto: "Ingresá un importe mayor a 0." });
      return;
    }

    setGenerandoPdf(true);
    try {
      const doc = new jsPDF({ unit: "mm", format: "a4" });
      const pageWidth = doc.internal.pageSize.getWidth();
      const margin = 15;
      const contentWidth = pageWidth - margin * 2;

      // 1. Encabezado con letra más grande y logo sin fondo
      const headerTop = 10;
      const logoInfo = await cargarImagenSinFondoOscuro("/logoPDF.jpeg");
      const logoH = 28;
      const ratio = logoInfo ? logoInfo.width / (logoInfo.height || 1) : 1;
      const logoW = logoInfo ? Math.min(logoH * ratio, 42) : 0;

      const textX = logoInfo ? margin + 4.5 + logoW + 5.5 : margin + 5.5;
      const infoWidth = pageWidth - margin - 4.5 - textX;

      const lineasDatos = [
        "Av Dindart N° 275, Ayacucho, Buenos Aires (CP 7150)",
        "CUIT: 20 - 33800060 - 0",
        "Matricula C.A.C.A.A.V (Camara Argentina de Calefacion, Aire acondicionado y ventilacion) N° Matricula: 00-26446-000-2019",
        "Telefono: (0249) 15 4 024415",
      ];

      const sizeDatos = 8.5;
      const altoLineaDatos = 3.8;

      doc.setFont("helvetica", "normal");
      doc.setFontSize(sizeDatos);
      const bloquesDatos = lineasDatos.map((l) =>
        doc.splitTextToSize(l, infoWidth),
      );
      const altoTextoDatos = bloquesDatos.reduce(
        (acc, b) => acc + b.length * altoLineaDatos,
        0,
      );
      const bannerH = Math.max(logoH + 8, altoTextoDatos + 16);

      doc.setFillColor(24, 24, 27);
      doc.roundedRect(margin, headerTop, contentWidth, bannerH, 3, 3, "F");

      doc.setFillColor(14, 165, 233);
      doc.rect(margin, headerTop + bannerH - 1.2, contentWidth, 1.2, "F");

      if (logoInfo) {
        const logoY = headerTop + (bannerH - logoH) / 2;
        doc.addImage(
          logoInfo.dataUrl,
          "PNG",
          margin + 4.5,
          logoY,
          logoW,
          logoH,
        );
      }

      doc.setFont("helvetica", "bold");
      doc.setFontSize(13.5);
      doc.setTextColor(255, 255, 255);
      doc.text("JUAN ISAIAS TORMO", textX, headerTop + 8.5);

      doc.setFont("helvetica", "normal");
      doc.setFontSize(sizeDatos);
      doc.setTextColor(203, 213, 225);

      let infoY = headerTop + 13.5;
      for (const wrapped of bloquesDatos) {
        doc.text(wrapped, textX, infoY);
        infoY += wrapped.length * altoLineaDatos;
      }

      // 2. Bloque Presupuesto + Cliente con más separación respecto al encabezado
      let y = headerTop + bannerH + 16;
      doc.setFont("helvetica", "bold");
      doc.setFontSize(17);
      doc.setTextColor(3, 105, 161);
      doc.text("Presupuesto", margin, y);

      doc.setFontSize(10);
      doc.setFont("helvetica", "bold");
      doc.setTextColor(51, 65, 85);
      doc.text(`Fecha: ${formatFechaCorta(fechaHoy)}`, pageWidth - margin, y, {
        align: "right",
      });

      y += 7;
      doc.setFillColor(240, 249, 255);
      doc.setDrawColor(186, 230, 253);
      doc.roundedRect(margin, y - 4.5, contentWidth, 9, 2, 2, "FD");

      doc.setFont("helvetica", "bold");
      doc.setFontSize(10.5);
      doc.setTextColor(12, 74, 110);
      doc.text(`Cliente: ${cliente.trim()}`, margin + 3.5, y + 1.5);

      y += 11;

      // 3. Tabla en tonos azules del logo
      const colDescW = contentWidth * 0.74;
      const colImpW = contentWidth - colDescW;
      const headerH = 8.5;

      doc.setFillColor(3, 105, 161);
      doc.rect(margin, y, colDescW, headerH, "F");
      doc.rect(margin + colDescW, y, colImpW, headerH, "F");

      doc.setFont("helvetica", "bold");
      doc.setFontSize(9.5);
      doc.setTextColor(255, 255, 255);
      doc.text("Descripción", margin + 3, y + 5.6);
      doc.text("Importe", pageWidth - margin - 3, y + 5.6, { align: "right" });

      y += headerH;

      doc.setFont("helvetica", "normal");
      doc.setFontSize(9.5);
      doc.setTextColor(30, 41, 59);

      for (const fila of filas) {
        const descLines = doc.splitTextToSize(
          fila.descripcion.trim(),
          colDescW - 6,
        );
        const rowH = Math.max(descLines.length * 4.6 + 4, 9.5);

        if (y + rowH > 265) {
          doc.addPage();
          y = 20;
        }

        doc.setDrawColor(186, 230, 253);
        doc.rect(margin, y, colDescW, rowH);
        doc.rect(margin + colDescW, y, colImpW, rowH);

        doc.text(descLines, margin + 3, y + 5.4);
        doc.text(
          formatARS(parsearMiles(fila.importeTexto)),
          pageWidth - margin - 3,
          y + 5.4,
          {
            align: "right",
          },
        );

        y += rowH;
      }

      // 4. Fila TOTAL resaltada en celeste suave + borde azul
      const totalH = 9.5;
      if (y + totalH > 265) {
        doc.addPage();
        y = 20;
      }

      doc.setFillColor(224, 242, 254);
      doc.setDrawColor(3, 105, 161);
      doc.rect(margin, y, colDescW, totalH, "FD");
      doc.rect(margin + colDescW, y, colImpW, totalH, "FD");

      doc.setFont("helvetica", "bold");
      doc.setFontSize(10.5);
      doc.setTextColor(12, 74, 110);
      doc.text("TOTAL", margin + 3, y + 6.3);
      doc.text(formatARS(totalGeneral), pageWidth - margin - 3, y + 6.3, {
        align: "right",
      });

      y += totalH + 10;

      doc.setFont("helvetica", "normal");
      doc.setFontSize(9.5);
      doc.setTextColor(71, 85, 105);
      doc.text(
        "El presente presupuesto tiene una validez de 7 días desde la fecha.",
        margin,
        y,
      );

      y += 6;
      doc.setFont("helvetica", "bold");
      doc.setTextColor(3, 105, 161);
      doc.text("Gracias por su confianza", margin, y);

      const nombreLimpio = sanitizarParteNombre(cliente);
      const fechaLimpia = formatFechaArchivo(fechaHoy);
      const nombreArchivo = `Presupuesto ${nombreLimpio} ${fechaLimpia}.pdf`;

      doc.save(nombreArchivo);
      setFeedback({ tipo: "ok", texto: "Guardado con exito" });
    } catch {
      setFeedback({ tipo: "err", texto: "No se pudo generar el PDF." });
    } finally {
      setGenerandoPdf(false);
    }
  }

  return (
    <div className="min-h-dvh -mx-3.5 px-3.5 pb-4 bg-gradient-to-b from-sky-100/70 via-slate-50 to-slate-100 space-y-3">
      <ModuloHeader
        titulo="Presupuesto"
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

      <form onSubmit={handleCrearPresupuesto} className="space-y-3">
        {/* Datos de carga: Cliente, Frigorías e Importe */}
        <div className="bg-white/95 border border-slate-200/90 rounded-2xl p-3 space-y-2.5 shadow-xs">
          <div>
            <label
              htmlFor="presu-cliente"
              className="block text-xs font-bold text-slate-700 mb-1"
            >
              Cliente
            </label>
            <input
              id="presu-cliente"
              type="text"
              value={cliente}
              onChange={(e) => setCliente(e.target.value)}
              className="w-full bg-slate-100/80 border border-slate-300 focus:border-sky-500 focus:bg-white rounded-xl py-2 px-3 text-sm text-slate-900 outline-none transition"
            />
          </div>

          <div className="grid grid-cols-2 gap-2.5">
            <div>
              <label
                htmlFor="presu-frigorias"
                className="block text-xs font-bold text-slate-700 mb-1"
              >
                Frigorías
              </label>
              <input
                id="presu-frigorias"
                type="text"
                inputMode="numeric"
                value={frigoriasTexto}
                onChange={(e) => {
                  setLinea1EditadaManual(false);
                  setFrigoriasTexto(formatearConPuntos(e.target.value));
                }}
                className="w-full bg-slate-100/80 border border-slate-300 focus:border-sky-500 focus:bg-white rounded-xl py-2 px-3 text-sm font-bold text-slate-900 outline-none transition"
              />
            </div>

            <div>
              <label
                htmlFor="presu-importe"
                className="block text-xs font-bold text-slate-700 mb-1"
              >
                Importe
              </label>
              <input
                id="presu-importe"
                type="text"
                inputMode="numeric"
                value={importeBaseTexto}
                onChange={(e) =>
                  setImporteBaseTexto(formatearConPuntos(e.target.value))
                }
                className="w-full bg-slate-100/80 border border-slate-300 focus:border-emerald-500 focus:bg-white rounded-xl py-2 px-3 text-sm font-bold text-emerald-700 outline-none transition"
              />
            </div>
          </div>
        </div>

        {/* Ítems apilados: Descripción arriba (ancha) e Importe abajo (horizontal) */}
        <div className="bg-white/95 border border-slate-200/90 rounded-2xl p-3 space-y-2.5 shadow-xs">
          <div className="space-y-2.5">
            {filas.map((fila, idx) => (
              <div
                key={fila.id}
                className="bg-slate-50/90 border border-slate-200/90 rounded-xl p-2.5 space-y-2"
              >
                <div>
                  <label className="block text-[11px] font-extrabold text-sky-700 uppercase tracking-wider mb-1">
                    Descripción {filas.length > 1 ? `#${idx + 1}` : ""}
                  </label>
                  <textarea
                    rows={3}
                    aria-label={`Descripción fila ${idx + 1}`}
                    value={fila.descripcion}
                    onChange={(e) =>
                      handleChangeDescripcion(fila.id, idx, e.target.value)
                    }
                    className="w-full bg-white border border-slate-300 focus:border-sky-500 rounded-xl p-2.5 text-xs leading-relaxed text-slate-900 outline-none resize-none transition"
                  />
                </div>

                <div className="flex items-center justify-between gap-3">
                  <label
                    htmlFor={`importe-${fila.id}`}
                    className="text-xs font-bold text-slate-700 shrink-0"
                  >
                    Importe
                  </label>
                  <input
                    id={`importe-${fila.id}`}
                    type="text"
                    inputMode="numeric"
                    aria-label={`Importe fila ${idx + 1}`}
                    value={fila.importeTexto}
                    onChange={(e) =>
                      handleChangeImporte(fila.id, idx, e.target.value)
                    }
                    className="w-40 bg-white border border-slate-300 focus:border-emerald-500 rounded-xl py-2 px-3 text-sm font-bold text-emerald-700 text-right outline-none transition"
                  />
                </div>

                {idx > 0 && (
                  <div className="flex justify-end pt-0.5">
                    <button
                      type="button"
                      onClick={() => eliminarLinea(fila.id, idx)}
                      className="inline-flex items-center gap-1 text-[11px] font-semibold text-rose-600 hover:text-rose-500 cursor-pointer"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                      <span>Quitar línea</span>
                    </button>
                  </div>
                )}
              </div>
            ))}
          </div>

          <button
            type="button"
            onClick={agregarLinea}
            className="w-full py-2.5 px-3 rounded-xl bg-sky-50/80 hover:bg-sky-100/80 border border-dashed border-sky-400 text-xs font-bold text-sky-700 flex items-center justify-center gap-1.5 transition cursor-pointer"
          >
            <Plus className="w-4 h-4" />
            <span>Agregar línea</span>
          </button>

          <div className="pt-2.5 border-t border-slate-200 flex items-center justify-between">
            <span className="text-sm font-extrabold text-slate-900">TOTAL</span>
            <span className="text-base font-black text-emerald-700">
              {formatARS(totalGeneral)}
            </span>
          </div>
        </div>

        <button
          type="submit"
          disabled={generandoPdf}
          className="w-full py-3.5 px-5 rounded-2xl bg-gradient-to-r from-sky-600 via-cyan-600 to-blue-600 hover:brightness-110 active:scale-[0.98] transition text-white font-extrabold text-sm shadow-md shadow-sky-600/20 flex items-center justify-center gap-2 disabled:opacity-50 cursor-pointer"
        >
          <FileDown className="w-4 h-4" />
          <span>{generandoPdf ? "Creando PDF..." : "Crear presupuesto"}</span>
        </button>
      </form>
    </div>
  );
}
