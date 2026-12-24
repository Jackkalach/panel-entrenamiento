# Panel de entrenamiento

Panel personal de entrenamiento (carrera, bici, nado y pesas) que lee el plan y
las actividades de Garmin/Strava y los presenta por día, con estadística,
edad física, rachas y rutinas de pesas con aparato e imagen de ejecución.

Corre como Mist App y también como app estática (GitHub Pages) usando
`localStorage` + `public/data.json`.

## Uso local

```bash
npm install
npm run dev      # http://localhost:5173
npm run build    # dist/
```

`data.json` se regenera con un script aparte que jala Garmin y Strava; la app
solo lo consume. En modo estático los ajustes (evento, restricciones) se
guardan en el navegador.

## Estructura

- `src/App.tsx` — toda la interfaz (pestañas Hoy, Semana, Resultados, Pesas, Físico, Estadística, Ajustes)
- `src/main.tsx` — arranque y shim de `window.mist` (storage/tema) para fuera de Mist
- `public/data.json` — datos del panel
