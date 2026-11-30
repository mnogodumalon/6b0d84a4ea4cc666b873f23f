// Generated from the plan — the page „mitglied-werden“: its workings are the hook, its look the design.
import { DesignedEntry } from '@/components/public/DesignedEntry';
import { ENTRY_DESIGNS } from '@/config/designs';
import { useMitgliedWerdenPage } from '@/lib/journey/pages/MitgliedWerden';

export default function MitgliedWerden() {
  return <DesignedEntry page={useMitgliedWerdenPage()} design={ENTRY_DESIGNS['mitglied-werden']} />;
}
