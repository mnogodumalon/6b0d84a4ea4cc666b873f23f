// Analyse: Flaches Vereins-Setup (Veranstaltungen ← Anmeldungen, dazu lose Mitgliedsanfragen). Primär: Veranstaltungsliste
// (CalendarWidget verworfen: jede Zeile braucht Anmeldesumme + QR-Button, was kein renderEvent als sortierte Agenda liefert);
// Aside: Mitgliedsanfragen als WorkList + ChartWidget je Sportart. Kein Hero (kein dringendes Signal), StatStrip, variant="split";
// mobil: KPIs → Aside → Liste.
import { useMemo, useState } from 'react';
import { format, startOfDay } from 'date-fns';
import { IconQrcode, IconMapPin, IconCalendarEvent, IconUsers, IconPlus, IconUserPlus } from '@tabler/icons-react';
import type { DashboardData } from '@/hooks/useDashboardData';
import { useEntityCrud } from '@/components/EntityCrud';
import type { Veranstaltungen, MitgliedWerden } from '@/types/app';
import { extractRecordId } from '@/services/livingAppsService';
import { useClock, gruss, namen } from '@/lib/polish';
import { appLabel, tx, dateFnsLocale } from '@/i18n';
import { countOf, viewHref } from '@/config/plan';
import { DashboardGrid } from '@/components/DashboardGrid';
import { StatStrip, StatStripItem } from '@/components/StatCard';
import { WorkList } from '@/components/WorkList';
import { Button } from '@/components/ui/button';
import { ChartWidget, type ChartRow } from '@/components/widgets/ChartWidget';
import { openQrTab } from '@/components/widgets/QrCode';
import { MitgliedWerdenQr, useVeranstaltungAnmeldenLink } from '@/components/widgets/JoinQr';

function EventQrButton({ recordId, title }: { recordId: string; title: string }) {
  const { link, loading } = useVeranstaltungAnmeldenLink(recordId);
  return (
    <Button
      type="button"
      size="sm"
      variant="outline"
      className="max-sm:min-h-11"
      disabled={loading || !link}
      onClick={() => { if (link) openQrTab(link, title); }}
    >
      <IconQrcode size={16} className="shrink-0" />
      <span>{tx('QR-Code öffnen')}</span>
    </Button>
  );
}

export default function DashboardOverview({ data }: { data: DashboardData }) {
  const { veranstaltungen, mitgliedWerden } = data;
  const crud = useEntityCrud(data);
  const anmeldungen = crud.enriched.veranstaltungsanmeldungen;
  const clock = useClock();
  const [onlyUpcoming, setOnlyUpcoming] = useState(false);
  const today = startOfDay(clock);

  const events = useMemo(() => {
    const rows = veranstaltungen.map((v: Veranstaltungen) => {
      const mine = anmeldungen.filter(a => extractRecordId(a.fields.veranstaltung) === v.record_id);
      const persons = mine.reduce((s, a) => s + (a.fields.anzahl_personen ?? 0), 0);
      const date = v.fields.datum ? new Date(v.fields.datum) : null;
      const upcoming = !date || date >= today;
      return { v, mine, persons, date, upcoming };
    });
    const up = rows.filter(r => r.upcoming).sort((a, b) => (a.date?.getTime() ?? Infinity) - (b.date?.getTime() ?? Infinity));
    const past = rows.filter(r => !r.upcoming).sort((a, b) => (b.date?.getTime() ?? 0) - (a.date?.getTime() ?? 0));
    return [...up, ...past];
  }, [veranstaltungen, anmeldungen, today]);

  const upcomingCount = events.filter(e => e.upcoming).length;
  const totalPersons = events.reduce((s, e) => s + e.persons, 0);
  const shown = onlyUpcoming ? events.filter(e => e.upcoming) : events;

  const newest = useMemo(
    () => [...mitgliedWerden].sort((a, b) => (b.createdat ?? '').localeCompare(a.createdat ?? '')),
    [mitgliedWerden],
  );
  const memberName = (m: MitgliedWerden) => `${m.fields.vorname ?? ''} ${m.fields.nachname ?? ''}`.trim() || '—';
  const chartRows = useMemo<ChartRow<MitgliedWerden>[]>(
    () => mitgliedWerden.map(m => ({ id: `mitglied_werden:${m.record_id}`, data: m })),
    [mitgliedWerden],
  );

  const next = events.find(e => e.upcoming);
  const context = next
    ? tx`Als Nächstes: ${next.v.fields.titel ?? ''}${next.date ? ' · ' + format(next.date, 'EEE d. MMM, HH:mm', { locale: dateFnsLocale() }) : ''}.`
    : newest.length > 0
      ? tx`Zuletzt wollte ${namen(newest.map(m => m.fields.vorname ?? ''))} Mitglied werden.`
      : tx`Lege deine erste Veranstaltung an und zeige ihren QR-Code.`;
  const memberViewUrl = () => `${window.location.origin}${window.location.pathname}${viewHref('mitglied-werden-qr')}`;

  return (
    <div className="space-y-8">
      <header className="flex flex-wrap items-start justify-between gap-3">
        <div className="min-w-0">
          <h1 className="text-2xl font-semibold tracking-tight">{gruss(clock)}</h1>
          <p className="text-sm text-muted-foreground">{context}</p>
        </div>
        <div className="flex flex-wrap gap-2">
          <Button type="button" variant="outline" className="max-sm:min-h-11" onClick={() => window.open(memberViewUrl(), '_blank', 'noopener')}>
            <IconUserPlus size={16} className="shrink-0" />
            <span>{tx('QR-Code „Mitglied werden“ zeigen')}</span>
          </Button>
          {crud.veranstaltungen.canWrite && (
            <Button type="button" className="max-sm:min-h-11" onClick={() => crud.veranstaltungen.openCreate({})}>
              <IconPlus size={16} className="shrink-0" />
              <span>{tx('Veranstaltung anlegen')}</span>
            </Button>
          )}
        </div>
      </header>

      <DashboardGrid
        variant="split"
        kpis={
          <StatStrip>
            <StatStripItem
              title={tx('Kommende Veranstaltungen')}
              value={upcomingCount}
              icon={<IconCalendarEvent size={18} className="text-muted-foreground" />}
              onClick={() => setOnlyUpcoming(v => !v)}
              active={onlyUpcoming}
            />
            <StatStripItem
              title={tx('Angemeldete Personen')}
              value={totalPersons}
              icon={<IconUsers size={18} className="text-muted-foreground" />}
            />
            <StatStripItem
              title={tx('Mitgliedsanfragen')}
              value={mitgliedWerden.length}
              tone={mitgliedWerden.length > 0 ? 'primary' : 'default'}
              icon={<IconUserPlus size={18} className="text-muted-foreground" />}
            />
          </StatStrip>
        }
        aside={
          <>
            <WorkList
              title={tx('Neue Mitgliedsanfragen')}
              icon={<IconUserPlus size={14} />}
              items={newest.map(m => ({
                id: m.record_id,
                title: memberName(m),
                secondLine: (
                  <>
                    <span className="font-medium text-primary">{m.fields.sportart?.label ?? '—'}</span>
                    <span className="text-muted-foreground"> · {m.fields.email ?? ''}</span>
                  </>
                ),
              }))}
              onItemClick={id => { const r = mitgliedWerden.find(x => x.record_id === id); if (r) crud.mitgliedWerden.openDetail(r); }}
              empty={{ text: tx('Noch keine Anfragen — zeige den QR-Code am Empfang.') }}
            />
            <ChartWidget<MitgliedWerden>
              title={tx('Wunsch-Sportarten')}
              rows={chartRows}
              dimension={{ kind: 'category', accessor: r => r.data.fields.sportart, label: tx('Sportart') }}
              interaction={{ mode: 'drill', onSegmentClick: seg => {
                const r = mitgliedWerden.find(x => seg.rowIds.includes(`mitglied_werden:${x.record_id}`));
                if (r) crud.mitgliedWerden.openDetail(r);
              } }}
            />
            <div className="rounded-2xl bg-card p-4 flex flex-col items-center gap-2 overflow-hidden">
              <h2 className="self-start text-xs font-semibold uppercase tracking-wider text-muted-foreground">{tx('Mitglied werden')}</h2>
              <MitgliedWerdenQr size={140} showLink={false} />
            </div>
          </>
        }
        primary={
          <section className="space-y-3 min-w-0">
            <h2 className="flex items-center gap-2 text-xs font-semibold uppercase tracking-wider text-muted-foreground">
              <IconCalendarEvent size={14} />{appLabel('veranstaltungen')}
            </h2>
            {shown.length === 0 ? (
              <div className="rounded-2xl bg-card p-8 text-center space-y-3">
                <IconCalendarEvent size={48} className="mx-auto text-muted-foreground" />
                <p className="text-sm text-muted-foreground">{tx('Noch keine Veranstaltung — lege die erste an.')}</p>
                {crud.veranstaltungen.canWrite && (
                  <Button type="button" onClick={() => crud.veranstaltungen.openCreate({})}>{tx('Erste Veranstaltung anlegen')}</Button>
                )}
              </div>
            ) : (
              <ul className="space-y-3">
                {shown.map(({ v, mine, persons, date, upcoming }) => (
                  <li key={v.record_id} className="rounded-2xl bg-card overflow-hidden">
                    <div className="flex flex-wrap items-center gap-3 p-4">
                      <button type="button" className="min-w-0 flex-1 basis-56 text-left" onClick={() => crud.veranstaltungen.openDetail(v)}>
                        <p className="font-semibold truncate">{v.fields.titel ?? '—'}</p>
                        <p className="text-sm text-muted-foreground truncate">
                          {date ? format(date, 'EEE d. MMM yyyy, HH:mm', { locale: dateFnsLocale() }) : '—'}
                          {!upcoming && <span> · {tx('vorbei')}</span>}
                        </p>
                        <p className="flex items-center gap-1 text-sm text-muted-foreground truncate">
                          <IconMapPin size={14} className="shrink-0" />{v.fields.ort ?? '—'}
                        </p>
                      </button>
                      <div className="text-right shrink-0">
                        <p className="text-2xl font-semibold leading-none">{persons}</p>
                        <p className="text-xs text-muted-foreground">{tx('Personen')} · {countOf('veranstaltungsanmeldungen', mine.length, appLabel('veranstaltungsanmeldungen'))}</p>
                      </div>
                      <EventQrButton recordId={v.record_id} title={v.fields.titel ?? 'QR-Code' /* i18n-exempt */} />
                    </div>
                    {mine.length > 0 && (
                      <ul className="border-t border-border px-4 py-2 divide-y divide-border/60">
                        {mine.slice(0, 4).map(a => (
                          <li key={a.record_id}>
                            <button type="button" className="flex w-full items-center justify-between gap-2 py-2 text-left text-sm" onClick={() => crud.veranstaltungsanmeldungen.openDetail(a)}>
                              <span className="truncate">{`${a.fields.vorname ?? ''} ${a.fields.nachname ?? ''}`.trim()}</span>
                              <span className="shrink-0 text-muted-foreground">{a.fields.anzahl_personen ?? 0} {tx('Pers.')}</span>
                            </button>
                          </li>
                        ))}
                        {mine.length > 4 && <li className="py-2 text-xs text-muted-foreground">{tx`+${mine.length - 4} weitere`}</li>}
                      </ul>
                    )}
                  </li>
                ))}
              </ul>
            )}
          </section>
        }
      />
      {crud.surfaces}
    </div>
  );
}
