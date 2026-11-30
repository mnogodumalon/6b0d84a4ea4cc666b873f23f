/**
 * src/pages/views/MitgliedWerdenQrView.tsx — the view „QR-Code Mitglied werden“ (beamer / reception surface).
 *
 * ROUTE   #/ansicht/mitglied-werden-qr — outside the dashboard chrome.
 * LIVE    static — loads once.
 * PURPOSE Den QR-Code der allgemeinen Seite Mitglied werden bildschirmfüllend zeigen, etwa am Empfang.
 *
 * CONTRACT
 *   - Zeigt nur den QR-Code der öffentlichen Seite Mitglied werden, so groß wie möglich, ohne Menü und Kopfzeile.
 *   - Die Übersicht öffnet diese Ansicht mit einem Klick in einem eigenen Browsertab.
 */
import { tx } from '@/i18n';
import { MitgliedWerdenQr } from '@/components/widgets/JoinQr';

export default function MitgliedWerdenQrView() {
  return (
    <main className="min-h-dvh bg-background text-foreground flex flex-col items-center justify-center gap-[3vh] p-6 text-center">
      <h1 className="font-semibold" style={{ fontSize: 'clamp(2rem, 6vh, 5rem)' }}>{tx('Mitglied werden')}</h1>
      <p className="text-muted-foreground" style={{ fontSize: 'clamp(1.25rem, 3vh, 3rem)' }}>{tx('Scanne den Code und trage dich ein.')}</p>
      <MitgliedWerdenQr size="60vh" linkClassName="text-muted-foreground text-lg" />
    </main>
  );
}
