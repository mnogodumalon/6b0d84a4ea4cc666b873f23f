import type { Veranstaltungen, Veranstaltungsanmeldungen } from '@/types/app';
import { APP_IDS } from '@/types/app';
import { extractRecordId } from '@/services/livingAppsService';
import {
  RecordSection, RecordField, RecordRelation, RecordAttachments,
} from '@/components/widgets/RecordView';
import { t, appLabel, fieldLabel } from '@/i18n';
import { SatelliteSection } from '@/components/SatelliteSection';
import { usePermissions } from '@/lib/permissions';
import { displayNameOf } from '@/lib/journey/rules';

export interface VeranstaltungenDetailsProps {
  /** Der Record — enriched oder roh; alle Felder werden hier gerendert. */
  record: Veranstaltungen;
  /** 1:N „Veranstaltungsanmeldungen" (veranstaltung): VOLLE Liste — der Block filtert auf diesen Record. */
  veranstaltungsanmeldungenList: Veranstaltungsanmeldungen[];
  /** Zeilen-Klick → overlay.push auf das Veranstaltungsanmeldungen-Detail (nie der Edit-Dialog). */
  onOpenVeranstaltungsanmeldungen: (record: Veranstaltungsanmeldungen) => void;
  /** Kontextuelles „+": öffnet den Veranstaltungsanmeldungen-Dialog mit diesem Record vorgesetzt. */
  onAddVeranstaltungsanmeldungen?: () => void;
}

export function VeranstaltungenDetails({
  record,
  veranstaltungsanmeldungenList,
  onOpenVeranstaltungsanmeldungen,
  onAddVeranstaltungsanmeldungen,
}: VeranstaltungenDetailsProps) {
  // attachments are a write to this record — read-only without the platform right
  const perms = usePermissions();
  return (
    <>
      <RecordSection title={t('details')} cols={2}>
        <RecordField label={fieldLabel('veranstaltungen', 'titel')} value={record.fields.titel} format="text" />
        <RecordField label={fieldLabel('veranstaltungen', 'datum')} value={record.fields.datum} format="datetime" />
        <RecordField label={fieldLabel('veranstaltungen', 'ort')} value={record.fields.ort} format="text" />
      </RecordSection>

      <SatelliteSection
        title={appLabel('veranstaltungsanmeldungen')}
        items={veranstaltungsanmeldungenList.filter(r => extractRecordId(r.fields.veranstaltung) === record.record_id)}
        map={r => ({ name: displayNameOf('veranstaltungsanmeldungen', r.fields as Record<string, unknown>) || appLabel('veranstaltungsanmeldungen'), meta: undefined })}
        onOpen={onOpenVeranstaltungsanmeldungen}
        onAdd={onAddVeranstaltungsanmeldungen}
        getKey={r => r.record_id}
      />

      <RecordAttachments appId={APP_IDS.VERANSTALTUNGEN} recordId={record.record_id} readOnly={!perms.canWrite('veranstaltungen')} />
    </>
  );
}
