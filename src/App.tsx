import React, { useEffect, useMemo, useState } from "react";
import {
  Activity, Bike, Flame, Footprints, HeartPulse, Moon, Sun, Waves,
  Dumbbell, CalendarDays, ListOrdered, BarChart3, Target, Trophy, X, Sliders, Check,
} from "lucide-react";
import {
  BarChart, Bar, XAxis, YAxis, Tooltip, ResponsiveContainer, Cell, CartesianGrid,
} from "recharts";

const ACENTO = "#ea580c";
const VERDE = "#15803d";
const DIAS = ["dom", "lun", "mar", "mié", "jue", "vie", "sáb"];
const MESES = ["ene", "feb", "mar", "abr", "may", "jun", "jul", "ago", "sep", "oct", "nov", "dic"];

const DEP: Record<string, string> = {
  running: "run", treadmill_running: "run", trail_running: "run", indoor_running: "run",
  cycling: "bike", road_biking: "bike", indoor_cycling: "bike", mountain_biking: "bike",
  lap_swimming: "swim", open_water_swimming: "swim", swimming: "swim",
  strength_training: "strength", fitness_equipment: "strength", hiit: "strength",
  medio_iron: "swim", iron: "swim", tri: "swim",
};
const ICONO: Record<string, any> = { run: Footprints, bike: Bike, swim: Waves, strength: Dumbbell, otro: Activity };
const NOMBRE: Record<string, string> = { run: "Carrera", bike: "Bici", swim: "Nado", strength: "Pesas", otro: "Otro" };
const COLOR_ESTADO: Record<string, string> = { hecho: VERDE, parcial: "#f59e0b", hoy: "#111827", evento: ACENTO, falto: "#b45309", pendiente: "#c3c8d0" };
const TEXTO_ESTADO: Record<string, string> = { hecho: "Hecho", parcial: "Parcial", hoy: "Hoy", evento: "Evento", falto: "Faltó", pendiente: "Pendiente" };

const dep = (d: string) => DEP[d] || (ICONO[d] ? d : "otro");
const fecha = (iso: string) => {
  const [a, m, d] = iso.split("-").map(Number);
  return `${DIAS[new Date(a, m - 1, d).getDay()]} ${d} ${MESES[m - 1]}`;
};
const dur = (min: number) => {
  if (!min) return "—";
  const h = Math.floor(min / 60);
  return h ? `${h}h ${String(min % 60).padStart(2, "0")}m` : `${min}m`;
};

const RESTRICCIONES = [
  ["sin_nado", "Sin alberca"],
  ["sin_bici", "Sin bici"],
  ["sin_gym", "Sin gym"],
  ["viaje", "De viaje"],
];
const EVENTOS = [
  ["medio_iron", "Medio Ironman"],
  ["iron", "Ironman"],
  ["tri", "Triatlón"],
  ["bici", "Rodada"],
  ["run", "Carrera"],
];

export default function PanelEntrenamiento() {
  const [data, setData] = useState<any>(null);
  const [ajustes, setAjustes] = useState<any>({ restricciones: {}, evento: {} });
  const [tab, setTab] = useState("hoy");
  const [tema, setTema] = useState(() => (window as any).mist?.theme?.get?.() || "light");
  const [sel, setSel] = useState<string | null>(null);
  const [ficha, setFicha] = useState<any>(null);
  const [guardado, setGuardado] = useState(false);

  useEffect(() => {
    let vivo = true;
    (async () => {
      try {
        const g = await (window as any).mist?.storage?.get?.("panel", { shared: true });
        if (vivo) setData(g?.value?.dias ? g.value : { vacio: true });
        const a = await (window as any).mist?.storage?.get?.("ajustes", { shared: true });
        if (vivo && a?.value) setAjustes(a.value);
      } catch { if (vivo) setData({ vacio: true }); }
    })();
    const off = (window as any).mist?.theme?.subscribe?.((t: string) => setTema(t));
    return () => { vivo = false; off?.(); };
  }, []);

  const guardar = async (nuevo: any) => {
    setAjustes(nuevo);
    try {
      await (window as any).mist?.storage?.set?.("ajustes", nuevo, { shared: true });
      setGuardado(true);
      setTimeout(() => setGuardado(false), 1800);
    } catch {}
  };

  const alternarTema = () => {
    const n = tema === "dark" ? "light" : "dark";
    (window as any).mist?.theme?.set?.(n);
    setTema(n);
  };

  const borde = "1px solid var(--mist-border)";
  const panel = { background: "var(--mist-surface)", border: borde, borderRadius: 8 };

  const hoy = data?.hoy || new Date().toISOString().slice(0, 10);
  const dias = data?.dias || [];
  const semanas = data?.semanas || [];
  const totales = data?.totales || { n: 0, km: 0, min: 0, fc_prom: 0 };
  const fisico = data?.fisico || {};
  const racha = data?.racha || { semanas: 0, mejor_semanas: 0, dias: 0, sesiones: 0 };
  const catalogo = data?.catalogo || {};
  const rutinas = data?.rutinas || [];

  const mix = useMemo(() => {
    const m = data?.mix || {};
    const acum: any = {};
    for (const [tipo, v] of Object.entries(m) as any) {
      const g = dep(tipo);
      acum[g] = acum[g] || { n: 0, min: 0, km: 0 };
      acum[g].n += v.n;
      acum[g].min += v.min;
      acum[g].km += v.km;
    }
    return acum;
  }, [data]);

  const semana = useMemo(() => {
    const base = new Date(hoy + "T12:00:00");
    const inicio = new Date(base);
    inicio.setDate(base.getDate() - ((base.getDay() + 6) % 7));
    return Array.from({ length: 7 }, (_, i) => {
      const d = new Date(inicio);
      d.setDate(inicio.getDate() + i);
      const iso = d.toISOString().slice(0, 10);
      return dias.find((x: any) => x.fecha === iso) || { fecha: iso, estado: "pendiente", deporte: "otro", titulo: "Descanso", hechas: [] };
    });
  }, [dias, hoy]);

  const delDia = dias.find((d: any) => d.fecha === hoy);
  const hechos = semana.filter((d: any) => d.estado === "hecho" || d.estado === "parcial").length;
  const planificados = semana.filter((d: any) => d.titulo !== "Descanso").length;
  const u4 = semanas.slice(-4);
  const cumpl4 = u4.length ? Math.round(u4.reduce((s: number, x: any) => s + x.cumplimiento, 0) / u4.length) : 0;

  const Dia = ({ d, compacto }: { d: any; compacto?: boolean }) => {
    const Icono = ICONO[dep(d.deporte)];
    const abierto = sel === d.fecha;
    const punto = d.estado === "parcial"
      ? `linear-gradient(to top, ${COLOR_ESTADO.parcial} 50%, #c3c8d0 50%)`
      : COLOR_ESTADO[d.estado];
    return (
      <div style={{ ...panel, marginBottom: 8 }}>
        <button onClick={() => setSel(abierto ? null : d.fecha)}
          style={{ width: "100%", display: "flex", alignItems: "center", gap: 10, padding: "11px 12px", background: "none", border: "none", cursor: "pointer", textAlign: "left", color: "inherit" }}>
          <span style={{ width: 7, height: 7, borderRadius: 4, background: punto, flex: "none" }} />
          <span style={{ fontSize: 12, color: "var(--mist-text-muted)", width: 62, flex: "none", fontVariantNumeric: "tabular-nums" }}>{fecha(d.fecha)}</span>
          <Icono size={14} style={{ color: "var(--mist-text-muted)", flex: "none" }} />
          <span style={{ flex: 1, minWidth: 0, fontSize: 13, overflow: "hidden", textOverflow: "ellipsis", whiteSpace: compacto ? "nowrap" : "normal" }}>{d.titulo}</span>
          <span style={{ fontSize: 11, color: d.estado === "parcial" ? COLOR_ESTADO.parcial : "var(--mist-text-muted)", flex: "none" }}>{TEXTO_ESTADO[d.estado]}</span>
        </button>
        {abierto && (
          <div style={{ padding: "0 12px 12px", borderTop: borde }}>
            {d.min ? <div style={{ fontSize: 12, color: "var(--mist-text-muted)", marginTop: 8 }}>Plan: {dur(d.min)}</div> : null}
            {d.ajuste && (
              <div style={{ fontSize: 12, color: ACENTO, marginTop: 8, display: "flex", gap: 6 }}>
                <Sliders size={13} style={{ flex: "none", marginTop: 2 }} /> <span>{d.ajuste}</span>
              </div>
            )}
            <div style={{ whiteSpace: "pre-wrap", fontSize: 13, lineHeight: 1.55, marginTop: 8 }}>{d.texto || "Sin detalle."}</div>
            {d.hechas?.length > 0 && (
              <div style={{ marginTop: 10, borderTop: borde, paddingTop: 8 }}>
                <div style={{ fontSize: 11, color: "var(--mist-text-muted)", marginBottom: 4 }}>
                  Registrado{d.estado === "parcial" ? " · no se completó" : ""}
                </div>
                {d.hechas.map((a: any, i: number) => (
                  <div key={i} style={{ fontSize: 13, fontVariantNumeric: "tabular-nums" }}>
                    {a.km} km · {dur(a.min)} · {a.fc ? `${a.fc} ppm` : "sin FC"}
                  </div>
                ))}
              </div>
            )}
          </div>
        )}
      </div>
    );
  };

  const Bloque = ({ b }: { b: any }) => {
    const e = catalogo[b.ej] || { nombre: b.ej, aparato: "", imagen: null };
    return (
      <button onClick={() => setFicha({ ...e, series: b.series, reps: b.reps })}
        style={{ width: "100%", display: "flex", alignItems: "center", gap: 10, padding: "9px 10px", background: "none", border: "none", borderTop: borde, cursor: "pointer", textAlign: "left", color: "inherit" }}>
        {e.imagen ? (
          <img src={e.imagen} alt={e.nombre} loading="lazy"
            style={{ width: 54, height: 54, objectFit: "cover", borderRadius: 6, flex: "none", background: "var(--mist-border)" }} />
        ) : <div style={{ width: 54, height: 54, borderRadius: 6, background: "var(--mist-border)", flex: "none" }} />}
        <div style={{ minWidth: 0, flex: 1 }}>
          <div style={{ fontSize: 13 }}>{e.nombre}</div>
          <div style={{ fontSize: 11, color: "var(--mist-text-muted)", overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }}>{e.aparato}</div>
        </div>
        <div style={{ fontSize: 12, fontVariantNumeric: "tabular-nums", flex: "none", color: "var(--mist-text-muted)" }}>{b.series} × {b.reps}</div>
      </button>
    );
  };

  const tabs: any[] = [
    ["hoy", "Hoy", CalendarDays],
    ["semana", "Semana", ListOrdered],
    ["resultados", "Resultados", Activity],
    ["pesas", "Pesas", Dumbbell],
    ["fisico", "Físico", HeartPulse],
    ["estadistica", "Estadística", BarChart3],
    ["ajustes", "Ajustes", Sliders],
  ];

  if (!data) {
    return <div style={{ fontFamily: "Manrope, system-ui, sans-serif", padding: 20, color: "var(--mist-text-muted)", fontSize: 13 }}>Cargando…</div>;
  }

  const alterna = (clave: string) => {
    const r = { ...(ajustes.restricciones || {}) };
    r[clave] = !r[clave];
    guardar({ ...ajustes, restricciones: r, desde: hoy });
  };

  return (
    <div style={{ fontFamily: "Manrope, system-ui, sans-serif", background: "var(--mist-bg)", color: "var(--mist-text)", minHeight: "100vh", padding: "14px 12px 28px" }}>
      <div style={{ maxWidth: 760, margin: "0 auto" }}>
        <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", marginBottom: 12 }}>
          <div style={{ minWidth: 0 }}>
            <div style={{ fontSize: 17, fontWeight: 700, letterSpacing: -0.2 }}>Entrenamiento</div>
            <div style={{ fontSize: 11, color: "var(--mist-text-muted)" }}>{data.actualizado ? `Actualizado ${data.actualizado.replace("T", " ")}` : "Sin datos"}</div>
          </div>
          <button onClick={alternarTema} aria-label="Cambiar tema"
            style={{ ...panel, width: 34, height: 34, display: "grid", placeItems: "center", cursor: "pointer", color: "inherit" }}>
            {tema === "dark" ? <Sun size={15} /> : <Moon size={15} />}
          </button>
        </div>

        <div style={{ ...panel, display: "grid", gridTemplateColumns: "repeat(4, minmax(0,1fr))", marginBottom: 14 }}>
          {[
            ["Cumplimiento", `${cumpl4}%`, "4 sem", Target],
            ["Km 90 días", (totales.km || 0).toFixed(0), `${totales.n} sesiones`, Footprints],
            ["Tiempo", dur(totales.min), "90 días", Flame],
            ["FC promedio", totales.fc_prom || "—", "ppm", HeartPulse],
          ].map(([etiqueta, valor, nota, Icono]: any, i: number) => (
            <div key={etiqueta} style={{ padding: "10px", borderLeft: i ? borde : "none", minWidth: 0 }}>
              <div style={{ display: "flex", alignItems: "center", gap: 5, color: "var(--mist-text-muted)", fontSize: 11 }}>
                <Icono size={12} /> <span style={{ overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }}>{etiqueta}</span>
              </div>
              <div style={{ fontSize: 19, fontWeight: 650, fontVariantNumeric: "tabular-nums", lineHeight: 1.25 }}>{valor}</div>
              <div style={{ fontSize: 11, color: "var(--mist-text-muted)" }}>{nota}</div>
            </div>
          ))}
        </div>

        <div style={{ display: "flex", gap: 2, borderBottom: borde, marginBottom: 12, overflowX: "auto" }}>
          {tabs.map(([id, nombre, Icono]: any) => (
            <button key={id} onClick={() => setTab(id)}
              style={{ display: "flex", alignItems: "center", gap: 6, padding: "9px 12px", background: "none", border: "none", borderBottom: tab === id ? `2px solid ${ACENTO}` : "2px solid transparent", color: tab === id ? "var(--mist-text)" : "var(--mist-text-muted)", fontWeight: tab === id ? 600 : 500, fontSize: 13, cursor: "pointer", whiteSpace: "nowrap" }}>
              <Icono size={14} /> {nombre}
            </button>
          ))}
        </div>

        {tab === "hoy" && (
          <>
            <div style={{ fontSize: 11, color: "var(--mist-text-muted)", marginBottom: 6 }}>Esta semana {hechos} de {planificados}</div>
            {delDia ? <Dia d={delDia} /> : <div style={{ ...panel, padding: 14, fontSize: 13 }}>Día de descanso.</div>}
            <div style={{ fontSize: 11, color: "var(--mist-text-muted)", margin: "16px 0 6px" }}>Siguientes</div>
            {dias.filter((d: any) => d.fecha > hoy).slice(0, 4).map((d: any) => <Dia key={d.fecha} d={d} compacto />)}
          </>
        )}

        {tab === "semana" && semana.map((d: any) => <Dia key={d.fecha} d={d} compacto />)}

        {tab === "resultados" && (
          <div style={{ ...panel, overflow: "hidden" }}>
            {(data.recientes || []).length === 0 && <div style={{ padding: 14, fontSize: 13, color: "var(--mist-text-muted)" }}>Sin sesiones registradas.</div>}
            {(data.recientes || []).map((a: any, i: number) => {
              const Icono = ICONO[dep(a.tipo)];
              return (
                <div key={i} style={{ display: "flex", alignItems: "center", gap: 10, padding: "10px 12px", borderTop: i ? borde : "none" }}>
                  <Icono size={15} style={{ color: "var(--mist-text-muted)", flex: "none" }} />
                  <div style={{ minWidth: 0, flex: 1 }}>
                    <div style={{ fontSize: 13, overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }}>{a.nombre || NOMBRE[dep(a.tipo)]}</div>
                    <div style={{ fontSize: 11, color: "var(--mist-text-muted)" }}>{a.fecha?.replace("T", " ")}</div>
                  </div>
                  <div style={{ textAlign: "right", fontSize: 12, fontVariantNumeric: "tabular-nums", flex: "none" }}>
                    <div>{a.km ? `${a.km} km` : dur(a.min)}</div>
                    <div style={{ color: "var(--mist-text-muted)" }}>{a.fc ? `${a.fc} ppm` : ""}</div>
                  </div>
                </div>
              );
            })}
          </div>
        )}

        {tab === "pesas" && (
          <>
            <div style={{ fontSize: 11, color: "var(--mist-text-muted)", marginBottom: 6 }}>Rutinas</div>
            {rutinas.map((r: any) => (
              <div key={r.id} style={{ ...panel, marginBottom: 10 }}>
                <div style={{ padding: "10px 12px" }}>
                  <div style={{ display: "flex", justifyContent: "space-between", gap: 8 }}>
                    <span style={{ fontSize: 13, fontWeight: 600 }}>{r.id} · {r.nombre}</span>
                    <span style={{ fontSize: 11, color: "var(--mist-text-muted)" }}>{r.dia} · {r.min} min</span>
                  </div>
                  <div style={{ fontSize: 11, color: "var(--mist-text-muted)", marginTop: 2 }}>{r.nota}</div>
                </div>
                {r.bloques.map((b: any, i: number) => <Bloque key={i} b={b} />)}
              </div>
            ))}

            <div style={{ fontSize: 11, color: "var(--mist-text-muted)", margin: "14px 0 6px" }}>Registrado</div>
            <div style={{ ...panel, overflow: "hidden" }}>
              {(data.pesas || []).length === 0 && <div style={{ padding: 14, fontSize: 13, color: "var(--mist-text-muted)" }}>Aún no registras sesiones de pesas en Garmin.</div>}
              {(data.pesas || []).map((p: any, i: number) => (
                <div key={i} style={{ padding: "10px 12px", borderTop: i ? borde : "none" }}>
                  <div style={{ display: "flex", justifyContent: "space-between", gap: 8 }}>
                    <span style={{ fontSize: 13 }}>{p.nombre}</span>
                    <span style={{ fontSize: 12, color: "var(--mist-text-muted)", fontVariantNumeric: "tabular-nums" }}>{dur(p.min)}{p.kcal ? ` · ${Math.round(p.kcal)} kcal` : ""}</span>
                  </div>
                  <div style={{ fontSize: 11, color: "var(--mist-text-muted)" }}>{p.fecha?.replace("T", " ")}</div>
                  {p.series?.length > 0 && (
                    <div style={{ marginTop: 6, display: "flex", flexWrap: "wrap", gap: 6 }}>
                      {p.series.map((s: any, j: number) => (
                        <span key={j} style={{ fontSize: 11, border: borde, borderRadius: 5, padding: "3px 6px" }}>{s.nombre}</span>
                      ))}
                    </div>
                  )}
                </div>
              ))}
            </div>
          </>
        )}

        {tab === "fisico" && (
          <>
            <div style={{ ...panel, padding: 14, marginBottom: 12 }}>
              <div style={{ display: "flex", alignItems: "flex-end", gap: 8, flexWrap: "wrap" }}>
                <div>
                  <div style={{ fontSize: 11, color: "var(--mist-text-muted)" }}>Edad física</div>
                  <div style={{ fontSize: 40, fontWeight: 700, lineHeight: 1.05, fontVariantNumeric: "tabular-nums", color: ACENTO }}>{fisico.edad_fisica ?? "—"}</div>
                </div>
                {fisico.edad_real ? (
                  <div style={{ fontSize: 12, color: "var(--mist-text-muted)", paddingBottom: 6 }}>
                    {fisico.edad_real - fisico.edad_fisica > 0
                      ? `${(fisico.edad_real - fisico.edad_fisica).toFixed(1)} años menos que tu edad real (${fisico.edad_real})`
                      : `tu edad real es ${fisico.edad_real}`}
                  </div>
                ) : null}
              </div>
              {fisico.alcanzable ? (
                <div style={{ fontSize: 12, color: "var(--mist-text-muted)", marginTop: 8 }}>Alcanzable: {fisico.alcanzable} años</div>
              ) : null}
            </div>

            {[
              ["Días vigorosos / semana", fisico.dias_vigorosos, fisico.dias_vigorosos_meta],
              ["Minutos vigorosos / semana", fisico.min_vigorosos, fisico.min_vigorosos_meta],
            ].map(([etiqueta, valor, meta]: any) => (
              <div key={etiqueta} style={{ ...panel, padding: "10px 12px", marginBottom: 8 }}>
                <div style={{ display: "flex", justifyContent: "space-between", fontSize: 12 }}>
                  <span>{etiqueta}</span>
                  <span style={{ fontVariantNumeric: "tabular-nums", color: "var(--mist-text-muted)" }}>{valor ?? "—"} / {meta ?? "—"}</span>
                </div>
                <div style={{ height: 6, background: "var(--mist-border)", borderRadius: 3, marginTop: 6 }}>
                  <div style={{ width: `${Math.min(100, ((valor || 0) / Math.max(1, meta || 1)) * 100)}%`, height: 6, background: ACENTO, borderRadius: 3 }} />
                </div>
              </div>
            ))}

            <div style={{ ...panel, display: "grid", gridTemplateColumns: "repeat(3, minmax(0,1fr))" }}>
              {[
                ["Semanas en racha", racha.semanas, Trophy],
                ["Días en racha", racha.dias, Flame],
                ["Sesiones en racha", racha.sesiones, Activity],
              ].map(([etiqueta, valor, Icono]: any, i: number) => (
                <div key={etiqueta} style={{ padding: 10, borderLeft: i ? borde : "none", minWidth: 0 }}>
                  <div style={{ display: "flex", alignItems: "center", gap: 5, color: "var(--mist-text-muted)", fontSize: 11 }}>
                    <Icono size={12} /> <span>{etiqueta}</span>
                  </div>
                  <div style={{ fontSize: 19, fontWeight: 650, fontVariantNumeric: "tabular-nums" }}>{valor}</div>
                </div>
              ))}
            </div>
            <div style={{ fontSize: 11, color: "var(--mist-text-muted)", marginTop: 8 }}>
              Récord de semanas seguidas: {racha.mejor_semanas} · rachas tomadas de Strava
            </div>

            <div style={{ ...panel, marginTop: 12 }}>
              {[
                ["FC en reposo", fisico.rhr, "ppm"],
                ["BMI", fisico.bmi, ""],
              ].map(([etiqueta, valor, unidad]: any, i: number) => (
                <div key={etiqueta} style={{ display: "flex", justifyContent: "space-between", padding: "9px 12px", borderTop: i ? borde : "none", fontSize: 12 }}>
                  <span>{etiqueta}</span>
                  <span style={{ fontVariantNumeric: "tabular-nums" }}>{valor ?? "—"} {unidad}</span>
                </div>
              ))}
            </div>
            {fisico.error && <div style={{ fontSize: 11, color: "var(--mist-text-muted)", marginTop: 8 }}>Sin dato de edad física: {fisico.error}</div>}
          </>
        )}

        {tab === "estadistica" && (
          <>
            <div style={{ ...panel, padding: 12, marginBottom: 12 }}>
              <div style={{ fontSize: 12, fontWeight: 600, marginBottom: 8 }}>Cumplimiento por semana</div>
              <div style={{ height: 170, minWidth: 0 }}>
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart data={semanas} margin={{ top: 4, right: 4, left: -22, bottom: 0 }}>
                    <CartesianGrid strokeDasharray="2 3" vertical={false} stroke="var(--mist-border)" />
                    <XAxis dataKey="semana" tick={{ fontSize: 10 }} tickFormatter={(v: any) => String(v).split("-W")[1]} stroke="var(--mist-text-muted)" />
                    <YAxis tick={{ fontSize: 10 }} domain={[0, 100]} stroke="var(--mist-text-muted)" />
                    <Tooltip formatter={(v: any) => [`${v}%`, "Cumplimiento"]} labelFormatter={(l: any) => `Semana ${String(l).split("-W")[1]}`} />
                    <Bar dataKey="cumplimiento" radius={[3, 3, 0, 0]}>
                      {semanas.map((s: any, i: number) => <Cell key={i} fill={s.cumplimiento >= 70 ? ACENTO : "#94a3b8"} />)}
                    </Bar>
                  </BarChart>
                </ResponsiveContainer>
              </div>
            </div>

            <div style={{ ...panel, padding: 12 }}>
              <div style={{ fontSize: 12, fontWeight: 600, marginBottom: 8 }}>Volumen por deporte · 90 días</div>
              {Object.entries(mix).sort((a: any, b: any) => b[1].km - a[1].km).map(([tipo, v]: any) => (
                <div key={tipo} style={{ display: "flex", alignItems: "center", gap: 8, marginBottom: 6 }}>
                  <span style={{ width: 66, fontSize: 12, color: "var(--mist-text-muted)" }}>{NOMBRE[tipo]}</span>
                  <div style={{ flex: 1, height: 6, background: "var(--mist-border)", borderRadius: 3, minWidth: 0 }}>
                    <div style={{ width: `${Math.min(100, (v.km / Math.max(1, totales.km)) * 100)}%`, height: 6, background: ACENTO, borderRadius: 3 }} />
                  </div>
                  <span style={{ fontSize: 11, color: "var(--mist-text-muted)", width: 70, textAlign: "right", fontVariantNumeric: "tabular-nums" }}>{v.km ? `${v.km} km · ` : ""}{v.n}</span>
                </div>
              ))}
            </div>

            <div style={{ ...panel, marginTop: 12, overflowX: "auto" }}>
              <table style={{ width: "100%", borderCollapse: "collapse", fontSize: 12, minWidth: 300 }}>
                <thead>
                  <tr style={{ color: "var(--mist-text-muted)", textAlign: "left" }}>
                    <th style={{ padding: "8px 10px", fontWeight: 500 }}>Semana</th>
                    <th style={{ padding: "8px 10px", fontWeight: 500 }}>Plan</th>
                    <th style={{ padding: "8px 10px", fontWeight: 500 }}>Hecho</th>
                    <th style={{ padding: "8px 10px", fontWeight: 500 }}>Km</th>
                  </tr>
                </thead>
                <tbody>
                  {semanas.slice().reverse().map((s: any) => (
                    <tr key={s.semana} style={{ borderTop: borde, fontVariantNumeric: "tabular-nums" }}>
                      <td style={{ padding: "8px 10px" }}>{s.semana}</td>
                      <td style={{ padding: "8px 10px" }}>{s.plan}</td>
                      <td style={{ padding: "8px 10px" }}>{s.hecho}</td>
                      <td style={{ padding: "8px 10px" }}>{s.km}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </>
        )}

        {tab === "ajustes" && (
          <>
            <div style={{ ...panel, padding: 12, marginBottom: 12 }}>
              <div style={{ fontSize: 12, fontWeight: 600, marginBottom: 8 }}>Evento objetivo</div>
              <div style={{ display: "flex", flexWrap: "wrap", gap: 6, marginBottom: 8 }}>
                {EVENTOS.map(([id, nombre]: any) => (
                  <button key={id} onClick={() => guardar({ ...ajustes, evento: { ...(ajustes.evento || {}), tipo: id } })}
                    style={{
                      padding: "6px 10px", fontSize: 12, borderRadius: 6, cursor: "pointer",
                      border: ajustes.evento?.tipo === id ? `1px solid ${ACENTO}` : borde,
                      background: ajustes.evento?.tipo === id ? "rgba(234,88,12,0.10)" : "transparent",
                      color: "inherit",
                    }}>{nombre}</button>
                ))}
              </div>
              <input type="date" value={ajustes.evento?.fecha || ""}
                onChange={(e) => guardar({ ...ajustes, evento: { ...(ajustes.evento || {}), fecha: e.target.value } })}
                style={{ width: "100%", padding: "8px 10px", fontSize: 13, borderRadius: 6, border: borde, background: "var(--mist-surface)", color: "inherit" }} />
              <input placeholder="Distancia o nota (opcional)" value={ajustes.evento?.nota || ""}
                onChange={(e) => guardar({ ...ajustes, evento: { ...(ajustes.evento || {}), nota: e.target.value } })}
                style={{ width: "100%", padding: "8px 10px", fontSize: 13, borderRadius: 6, border: borde, background: "var(--mist-surface)", color: "inherit", marginTop: 8 }} />
            </div>

            <div style={{ ...panel, padding: 12 }}>
              <div style={{ fontSize: 12, fontWeight: 600, marginBottom: 8 }}>Esta semana</div>
              {RESTRICCIONES.map(([id, nombre]: any) => {
                const on = !!ajustes.restricciones?.[id];
                return (
                  <button key={id} onClick={() => alterna(id)}
                    style={{ width: "100%", display: "flex", alignItems: "center", gap: 8, padding: "9px 2px", background: "none", border: "none", borderTop: borde, cursor: "pointer", color: "inherit", fontSize: 13 }}>
                    <span style={{ width: 18, height: 18, borderRadius: 5, border: on ? `1px solid ${ACENTO}` : borde, background: on ? ACENTO : "transparent", display: "grid", placeItems: "center", flex: "none" }}>
                      {on ? <Check size={12} color="#fff" /> : null}
                    </span>
                    {nombre}
                  </button>
                );
              })}
              <div style={{ fontSize: 11, color: "var(--mist-text-muted)", marginTop: 10 }}>
                Se aplica en el siguiente refresco (7:30 am). Las sesiones afectadas cambian de disciplina y muestran la alternativa.
              </div>
              {guardado && <div style={{ fontSize: 11, color: ACENTO, marginTop: 6 }}>Guardado</div>}
            </div>
          </>
        )}
      </div>

      {ficha && (
        <div onClick={() => setFicha(null)}
          style={{ position: "fixed", inset: 0, background: "rgba(0,0,0,0.55)", display: "grid", placeItems: "center", padding: 16, zIndex: 20 }}>
          <div onClick={(e) => e.stopPropagation()} style={{ ...panel, maxWidth: 420, width: "100%", maxHeight: "88vh", overflow: "auto" }}>
            <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", padding: "10px 12px" }}>
              <span style={{ fontSize: 13, fontWeight: 600 }}>{ficha.nombre}</span>
              <button onClick={() => setFicha(null)} style={{ background: "none", border: "none", cursor: "pointer", color: "inherit" }}><X size={16} /></button>
            </div>
            {ficha.imagen && <img src={ficha.imagen} alt={ficha.nombre} style={{ width: "100%", display: "block" }} />}
            <div style={{ padding: "10px 12px", fontSize: 13 }}>
              <div style={{ color: "var(--mist-text-muted)", fontSize: 12 }}>{ficha.aparato} · {ficha.grupo}</div>
              <div style={{ marginTop: 6 }}>{ficha.series} series × {ficha.reps} reps</div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
