import { useEffect, useMemo, useState, type FormEvent } from 'react';
import { PublicShell } from '@/components/PublicShell';
import { Button } from '@/components/ui/button';
import { Bound } from '@/components/blocks/Bound';
import { FieldErrorSummary } from '@/components/blocks/FieldErrorSummary';
import { LoadProblem } from '@/components/blocks/LoadProblem';
import { tx } from '@/i18n';
import {
  useStepForm, useJourneySubmit, fieldText, type JourneyRecord,
} from '@/lib/journey';
import { usePublicPage } from '@/lib/journey/usePublicPage';
import { PageUnavailableError } from '@/lib/publicClient';

const SLUG = 'veranstaltung-anmelden';

export default function VeranstaltungAnmelden() {
  const pub = usePublicPage(SLUG);
  const { port, linkedId } = pub;
  const [event, setEvent] = useState<JourneyRecord | null>(null);
  const [dead, setDead] = useState(false);
  const [problem, setProblem] = useState(false);
  const [tick, setTick] = useState(0);

  useEffect(() => {
    if (!port || !linkedId) return;
    let alive = true;
    setProblem(false);
    port.get('veranstaltungen', linkedId)
      .then(r => { if (!alive) return; if (r) setEvent(r); else setDead(true); })
      .catch(err => {
        if (!alive) return;
        if (err instanceof PageUnavailableError) setDead(true);
        else setProblem(true);
      });
    return () => { alive = false; };
  }, [port, linkedId, tick]);

  const form = useStepForm('veranstaltungsanmeldungen', {
    fields: ['vorname', 'nachname', 'anzahl_personen'],
    autoComplete: true,
    initial: {},
  });
  const plan = useMemo(
    () => [{ key: 'anmeldung', entity: 'veranstaltungsanmeldungen' as const, form, primary: true }],
    [form],
  );
  const submit = useJourneySubmit(port as NonNullable<typeof port>, plan, {
    draftKey: `anmeldung-${linkedId ?? 'x'}`,
  });
  const [tried, setTried] = useState(false);

  if (pub.status === 'loading') return <PublicShell loading />;
  if (pub.status === 'unavailable') return <PublicShell unavailable />;
  if (pub.status === 'missing-link') {
    return (
      <PublicShell title={pub.title} description={pub.description}>
        <p className="text-sm text-muted-foreground">
          {tx('Bitte öffne den Link oder scanne den QR-Code deiner Veranstaltung, um dich anzumelden.')}
        </p>
      </PublicShell>
    );
  }
  if (dead) {
    return (
      <PublicShell title={pub.title} description={pub.description}>
        <p className="text-sm text-muted-foreground">
          {tx('Dieser Link ist nicht mehr gültig. Bitte den aktuellen Link oder QR-Code verwenden.')}
        </p>
      </PublicShell>
    );
  }
  if (problem) {
    return (
      <PublicShell title={pub.title} description={pub.description}>
        <LoadProblem onRetry={() => setTick(t => t + 1)} />
      </PublicShell>
    );
  }
  if (!event) return <PublicShell loading />;

  const titel = fieldText(event, 'titel');
  const datum = fieldText(event, 'datum');
  const ort = fieldText(event, 'ort');

  const header = (
    <div className="mb-5 rounded-xl border border-border bg-muted/40 p-4">
      <p className="font-semibold text-foreground">{titel}</p>
      <p className="mt-1 text-sm text-muted-foreground">{datum}</p>
      <p className="text-sm text-muted-foreground">{ort}</p>
    </div>
  );

  if (submit.result) {
    const personen = String(form.get('anzahl_personen') ?? '');
    return (
      <PublicShell title={pub.title} description={pub.description}>
        {header}
        <div data-journey-success="" className="space-y-3">
          <p className="font-semibold text-foreground">{tx('Danke, du bist angemeldet!')}</p>
          <p className="text-sm text-muted-foreground">
            {tx`${String(form.get('vorname') ?? '')} ${String(form.get('nachname') ?? '')} · ${personen} Person(en) für ${titel}`}
          </p>
          <Button
            type="button"
            variant="outline"
            data-journey-again=""
            className="min-h-11"
            onClick={() => { submit.reset(); form.reset(); setTried(false); }}
          >
            {tx('Weitere Person anmelden')}
          </Button>
        </div>
      </PublicShell>
    );
  }

  const send = async (e: FormEvent) => {
    e.preventDefault();
    setTried(true);
    if (!form.validate()) return;
    await submit.run();
  };

  return (
    <PublicShell title={pub.title} description={pub.description}>
      {header}
      <form onSubmit={send} className="space-y-4" noValidate>
        <Bound form={form} name="vorname" />
        <Bound form={form} name="nachname" />
        <Bound form={form} name="anzahl_personen" />
        {tried && <FieldErrorSummary forms={[form]} />}
        {submit.error && (
          <p role="alert" className="text-sm text-destructive">
            {submit.offline
              ? tx('Keine Verbindung — deine Eingaben sind gesichert.')
              : tx('Das Absenden hat nicht geklappt. Bitte versuche es noch einmal.')}
          </p>
        )}
        <Button type="submit" className="min-h-11 w-full" disabled={submit.submitting}>
          {tx('Anmelden')}
        </Button>
      </form>
    </PublicShell>
  );
}
