# Vistas y estilos de PokeCircuit

Esta guía describe las rutas y los estilos compartidos del frontend. Las rutas y sus guardas se definen en [el router](../src/router/index.js); ese archivo es la referencia para sus condiciones de acceso y metadatos.

## Vistas y rutas

La columna «Sesión» indica si la ruta tiene una guarda de autenticación en el router. Las pantallas y el backend pueden aplicar restricciones adicionales de permisos o propiedad.

| Ruta | Vista | Sesión |
| --- | --- | --- |
| `/` | [Inicio](../src/views/HomeView.vue) | No |
| `/login` | [Inicio de sesión](../src/views/ViewLogin.vue) | No |
| `/create-account` | [Crear cuenta](../src/views/ViewCreateAccount.vue) | No |
| `/verify-account` | [Verificar cuenta](../src/views/VerifyAccount.vue) | No |
| `/forgot-password` | [Solicitar recuperación](../src/views/ViewForgotPassword.vue) | No |
| `/reset-password` | [Restablecer contraseña](../src/views/ViewRecuperarPassword.vue) | No |
| `/perfil` | [Editar perfil](../src/views/ViewEditProfile.vue) | Sí |
| `/list-users` | [Lista de usuarios](../src/views/ViewListUsers.vue) | Sí |
| `/vgc/teams` | [Equipos públicos](../src/views/ViewTeamsPublic.vue) | No |
| `/vgc/team/:id` | [Detalle público de equipo](../src/views/TeamDetail.vue) | No |
| `/vgc/my-teams/:id_user` | [Mis equipos](../src/views/ViewMyTeams.vue) | Sí |
| `/vgc/my-team-detail/:id` | [Detalle de mi equipo](../src/views/MyTeamDetail.vue) | Sí |
| `/vgc/create-team` | [Crear equipo](../src/views/ViewCreateTeam.vue) | No |
| `/vgc/pokemons` | [Pokémon públicos](../src/views/ViewPokemonsPublic.vue) | No |
| `/vgc/pokemon/:id` | [Detalle público de Pokémon](../src/views/PokemonDetail.vue) | No |
| `/vgc/my-pokemons/:id_user` | [Mis Pokémon](../src/views/ViewMyPokemons.vue) | Sí |
| `/vgc/my-pokemon-detail/:id` | [Detalle de mi Pokémon](../src/views/MyPokemonDetail.vue) | Sí |
| `/vgc/create-pokemon` | [Crear Pokémon](../src/views/ViewCreatePokemon.vue) | No |
| `/vgc/my-team-sheet/:id/:type` | [Teamsheet personal](../src/views/ViewTeamSheet.vue) | Sí |
| `/vgc/team-sheet/:id/:type` | [Teamsheet pública](../src/views/ViewTeamSheet.vue) | No |
| `/vgc/print-team-sheet` | [Imprimir teamsheet](../src/views/ViewTeamSheet.vue) | No |
| `/vgc/match-record` | [Registro de partidas](../src/views/ViewAddMatchRecord.vue) | No |
| `/vgc/match-record/tournament/:id_user` | [Mis estadísticas de partidas](../src/views/ViewMyStatsMatch.vue) | Sí |
| `/tournament/ver-torneos` | [Lista de torneos](../src/views/ViewSeeTournamets.vue) | No |
| `/tournament/add-tournament/:id_user` | [Crear torneo](../src/views/ViewAddTournament.vue) | Sí |
| `/tournament/add-standing/:id_torneo` | [Agregar clasificación](../src/views/ViewAddStanding.vue) | Sí |
| `/tournament/organizar-torneo/:id_torneo` | [Organizar torneo](../src/views/ViewOrgTorneo.vue) | Sí |
| `/tournament/view-round/:id_torneo` | [Ronda actual](../src/views/ViewGoToRound.vue) | No |
| `/tournament/goToStanding/:id_torneo` | [Clasificación](../src/views/ViewGoToStanding.vue) | No |
| `/tournament/goToResults/:id_torneo` | [Resultados](../src/views/ViewGoToResults.vue) | No |
| `/tournament/goToTops/:id_torneo` | [Imagen del top](../src/views/ViewTopsTournament.vue) | No |
| `/guide` | [Guía de uso](../src/views/ViewGuide.vue) | No |

## Organización de estilos

[main.js](../src/main.js) importa Bootstrap y [variables.css](../src/assets/styles/variables.css) globalmente. Las clases `pc-theme-*` se aplican en la raíz de las vistas que comparten variables. Los selectores de modo oscuro utilizan la clase correspondiente de cada vista; los valores particulares permanecen en la vista o en una variante del archivo de variables.

Las demás hojas de la tabla se importan con `<style scoped src="…">` desde las vistas indicadas. Vue aplica el alcance de cada componente a esas reglas. Las vistas pueden tener además un bloque `style scoped` local con excepciones y reglas específicas.

| Hoja | Vistas que la usan |
| --- | --- |
| [auth-form.css](../src/assets/styles/auth-form.css) | [Inicio de sesión](../src/views/ViewLogin.vue), [solicitar recuperación](../src/views/ViewForgotPassword.vue) |
| [create-form.css](../src/assets/styles/create-form.css) | [Crear Pokémon](../src/views/ViewCreatePokemon.vue), [crear equipo](../src/views/ViewCreateTeam.vue) |
| [pokemon-list.css](../src/assets/styles/pokemon-list.css) | [Pokémon públicos](../src/views/ViewPokemonsPublic.vue), [mis Pokémon](../src/views/ViewMyPokemons.vue) |
| [pokemon-detail.css](../src/assets/styles/pokemon-detail.css) | [Detalle público](../src/views/PokemonDetail.vue), [detalle personal](../src/views/MyPokemonDetail.vue) de Pokémon |
| [team-list.css](../src/assets/styles/team-list.css) | [Equipos públicos](../src/views/ViewTeamsPublic.vue), [mis equipos](../src/views/ViewMyTeams.vue) |
| [team-detail.css](../src/assets/styles/team-detail.css) | [Detalle público](../src/views/TeamDetail.vue), [detalle personal](../src/views/MyTeamDetail.vue) de equipo |
| [tournament-form.css](../src/assets/styles/tournament-form.css) | [Crear torneo](../src/views/ViewAddTournament.vue), [agregar clasificación](../src/views/ViewAddStanding.vue) |
| [tournament-results.css](../src/assets/styles/tournament-results.css) | [Ronda actual](../src/views/ViewGoToRound.vue), [resultados](../src/views/ViewGoToResults.vue) |
| [match-record-common.css](../src/assets/styles/match-record-common.css) | [Registro de partidas](../src/views/ViewAddMatchRecord.vue), [estadísticas de partidas](../src/views/ViewMyStatsMatch.vue) |
| [user-admin-header.css](../src/assets/styles/user-admin-header.css) y [user-admin-common.css](../src/assets/styles/user-admin-common.css) | [Editar perfil](../src/views/ViewEditProfile.vue), [lista de usuarios](../src/views/ViewListUsers.vue) |

Los estilos generales del diseño y los acentos de navegación también se definen en [App.vue](../src/App.vue). El metadato `themeColor` del router controla el tema del diseño general; las variables locales de una vista pueden tener colores y nombres distintos.

## Al modificar estilos

1. Comprueba todas las vistas que importan una hoja compartida y compara las reglas completas antes de moverlas.
2. Conserva las diferencias de modo claro y oscuro, estados deshabilitados, foco, error, carga y ausencia de datos.
3. Comprueba especificidad y orden: mover una regla entre bloques puede cambiar qué declaración prevalece. Las excepciones locales y reglas responsive deben seguir funcionando.
4. Mantén una animación y sus `@keyframes` en el mismo bloque de estilos `scoped` cuando Vue deba renombrarlos conjuntamente.
5. Revisa escritorio y móvil, ejecuta `npm run build` y valida visualmente las vistas afectadas. Para rutas protegidas, utiliza una sesión autorizada.

Compartir una hoja `scoped` reduce duplicación en el código fuente; no implica necesariamente que el CSS compilado se emita una sola vez. Mide el build si se busca mejorar el tamaño de descarga.
