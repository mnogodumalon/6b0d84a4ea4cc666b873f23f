import type { Veranstaltungsanmeldungen } from './app';

export type EnrichedVeranstaltungsanmeldungen = Veranstaltungsanmeldungen & {
  veranstaltungName: string;
};
