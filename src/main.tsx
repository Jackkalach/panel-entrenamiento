import React from "react";
import { createRoot } from "react-dom/client";
import App from "./App";
import "./estilos.css";

// Shim: fuera de Mist la app usa localStorage y ./data.json
if (!(window as any).mist) {
  const clave = (k: string) => `panel:${k}`;
  (window as any).mist = {
    storage: {
      async get(k: string) {
        const guardado = localStorage.getItem(clave(k));
        if (guardado) return { value: JSON.parse(guardado) };
        try {
          const r = await fetch("./data.json");
          if (r.ok) {
            const d = await r.json();
            if (d[k]) return { value: d[k] };
            if (d.dias) return { value: d };
          }
        } catch {}
        return null;
      },
      async set(k: string, v: unknown) {
        localStorage.setItem(clave(k), JSON.stringify(v));
      },
    },
    theme: {
      get: () => (localStorage.getItem("tema") as string) || "light",
      set: (t: string) => {
        localStorage.setItem("tema", t);
        document.documentElement.dataset.tema = t;
      },
      subscribe: () => () => {},
    },
  };
}
document.documentElement.dataset.tema =
  (localStorage.getItem("tema") as string) || "light";

createRoot(document.getElementById("root")!).render(<App />);
