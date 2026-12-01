import type { Session } from '../data/types';

/** An all-day calendar entry for a session, in the iCalendar format every calendar app reads. */
export function sessionCalendarFile(session: Session, programmeName: string): Blob | null {
  if (!session.date) return null;
  const start = session.date.replaceAll('-', '');
  const [y, m, d] = session.date.split('-').map(Number);
  const next = new Date(Date.UTC(y, m - 1, d + 1));
  const end = `${next.getUTCFullYear()}${String(next.getUTCMonth() + 1).padStart(2, '0')}${String(next.getUTCDate()).padStart(2, '0')}`;
  const escape = (text: string) => text.replace(/\\/g, '\\\\').replace(/([,;])/g, '\\$1').replace(/\r?\n/g, '\\n');
  const number = String(session.number).padStart(2, '0');
  const summary = `${programmeName} · מפגש ${number}${session.title ? ` · ${session.title}` : ''}`;
  const lines = [
    'BEGIN:VCALENDAR',
    'VERSION:2.0',
    'PRODID:-//Pisga//Companion site//HE',
    'BEGIN:VEVENT',
    `UID:pisga-session-${number}-${start}`,
    `DTSTAMP:${new Date().toISOString().replace(/[-:]/g, '').replace(/\.\d+/, '')}`,
    `DTSTART;VALUE=DATE:${start}`,
    `DTEND;VALUE=DATE:${end}`,
    `SUMMARY:${escape(summary)}`,
    ...(session.location ? [`LOCATION:${escape(session.location)}`] : []),
    'END:VEVENT',
    'END:VCALENDAR',
  ];
  return new Blob([lines.join('\r\n')], { type: 'text/calendar;charset=utf-8' });
}

export function downloadBlob(blob: Blob, fileName: string): void {
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = fileName;
  document.body.appendChild(link);
  link.click();
  link.remove();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}
