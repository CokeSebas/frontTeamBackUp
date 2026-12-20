import api from '../api';
import { createHttp } from '../http.mjs';
import { createUsersService } from './usersService.mjs';
import { createPokemonService } from './pokemonService.mjs';
import { createTeamsService } from './teamsService.mjs';
import { createFormatsService } from './formatsService.mjs';
import { createTournamentsService } from './tournamentsService.mjs';
import { createMatchesService } from './matchesService.mjs';
import { createNotificationsService } from './notificationsService.mjs';

const http = createHttp(api);
export const sheetService = {
  sync: (url, subFormatId) => http.post('sheet/sync-sheet', { url, subFormatId }),
};
export const usersService = createUsersService(http);
export const pokemonService = createPokemonService(http);
export const teamsService = createTeamsService(http);
export const formatsService = createFormatsService(http);
export const tournamentsService = createTournamentsService(http);
export const matchesService = createMatchesService(http);
export const notificationsService = createNotificationsService(http);
