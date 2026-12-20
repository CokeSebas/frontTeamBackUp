<h1 align="center">🎮 PokeCircuit</h1>

<p align="center">
  Tu centro de operaciones para el competitivo de Pokémon.
</p>

<p align="center">
  <a href="https://pokecircuit.com/" target="_blank">
    🌐 Visitar PokeCircuit
  </a>
</p>

<p align="center">
  Crea equipos, genera teamsheets profesionales, registra tus torneos y analiza tu rendimiento para mejorar constantemente en el metajuego.
</p>

<hr>

## Configuración de la API

Copia [.env.example](./.env.example) a `.env.local` y asigna a `VUE_APP_API_KEY` el valor de `API_KEY` del backend correspondiente. Reinicia el servidor de desarrollo después de cambiarlo.

Para Firebase, configura el secreto de GitHub Actions `VUE_APP_API_KEY` antes de compilar. Vue CLI incorpora este valor al JavaScript público: no lo uses como autorización de usuario ni para operaciones privilegiadas.

Documentación para desarrollo: [vistas y estilos compartidos](docs/vistas-y-estilos.md).

## Privacidad de Analytics

El archivo local `src/firebase.ts` está excluido de Git. En cada entorno, inicializa Analytics con este bloque **en lugar de** `getAnalytics(app)` para evitar una vista automática con la URL completa:

```js
import { initializeAnalytics } from 'firebase/analytics';
import { analyticsConfig } from './services/analyticsPage.mjs';

export const analytics = typeof window === 'undefined' ? undefined : initializeAnalytics(app, {
  config: analyticsConfig(window.location, document.referrer),
});
```

Vue Router registra las vistas manualmente. En el flujo web de GA4, desactiva la medición automática de vistas por cambios en el historial para evitar eventos adicionales con la URL original.

<h2>📋 Descripción</h2>

<p>
  <strong>PokeCircuit</strong> es una plataforma creada para jugadores competitivos de Pokémon que desean organizar sus equipos, registrar resultados de torneos y obtener estadísticas detalladas de su desempeño.
</p>

<p>
  La aplicación reúne en un solo lugar herramientas para la gestión de equipos, generación de teamsheets, seguimiento de torneos y análisis de rendimiento, ayudando a jugadores de todos los niveles a prepararse para la competición.
</p>

<h2>🚀 Acceso a la plataforma</h2>

<p>
  Puedes utilizar la plataforma directamente desde:
</p>

<p>
  <a href="https://pokecircuit.com/" target="_blank">
    https://pokecircuit.com/
  </a>
</p>

<h2>✨ Características</h2>

<ul>
  <li>🎯 Creación y administración de equipos competitivos.</li>
  <li>📄 Generación automática de Teamsheets listas para torneos.</li>
  <li>🏆 Registro de participaciones en torneos mediante RUN de jugador.</li>
  <li>📊 Estadísticas personales y análisis de Win Rate.</li>
  <li>📈 Seguimiento histórico de resultados y rendimiento.</li>
  <li>🔍 Exploración de equipos utilizados por la comunidad.</li>
  <li>🌎 Soporte para múltiples idiomas.</li>
  <li>⚡ Actualizaciones constantes según las regulaciones y cambios del metajuego.</li>
</ul>

<h2>🎯 Objetivo</h2>

<p>
  PokeCircuit busca convertirse en la plataforma de referencia para la comunidad competitiva de Pokémon, proporcionando herramientas que faciliten la preparación para torneos, el análisis de estrategias y el seguimiento del progreso de cada entrenador.
</p>

<hr>

<p align="center">
  <strong>Train. Analyze. Compete. Improve.</strong><br>
  🏆 Bienvenido a PokeCircuit.
</p>
