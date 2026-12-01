import { ArrowLeft, BookOpen, CalendarDays, CalendarPlus, CirclePlay, Download, File, FileText, MapPin, Users } from 'lucide-react';
import { useState } from 'react';
import { Link } from 'react-router-dom';
import { strings } from '../content/strings';
import { api } from '../data';
import type { Material, Session } from '../data/types';
import { downloadBlob, sessionCalendarFile } from '../lib/calendar';
import { formatDate, pad2 } from '../lib/dates';
import { materialKind, type MaterialKind } from '../lib/materials';
import { daysUntil } from '../lib/programme';
import { brand } from '../theme/brand';
import { ICON, Tag } from './ui';

const KIND_ICON: Record<MaterialKind, typeof File> = { presentation: File, document: FileText, video: CirclePlay, file: BookOpen };

/** A learning material: icon tile, "type · session" label, title, and the download action. The whole card is the control. */
export function ResourceCard({ material }: { material: Material }) {
  const [failed, setFailed] = useState(false);
  const kind = materialKind(material.fileExt);
  const KindIcon = KIND_ICON[kind];
  const m = strings.materials;

  async function open() {
    setFailed(false);
    // The window is opened synchronously so that mobile browsers do not block it as a pop-up.
    const target = window.open('', '_blank');
    try {
      const url = await api().getMaterialUrl(material);
      if (target) target.location.href = url;
      else window.location.href = url;
    } catch {
      target?.close();
      setFailed(true);
    }
  }

  return (
    <button type="button" className="card resource" onClick={() => void open()} aria-label={strings.sessions.download(material.title)}>
      <span className="row">
        <span className={`resource__tile${kind === 'video' ? ' resource__tile--video' : ''}`}>
          <KindIcon {...ICON} />
        </span>
        <span className="label">
          {m.kinds[kind]} · {strings.common.session(material.sessionNumber)}
        </span>
      </span>
      <span className="resource__title">{material.title}</span>
      <span className="link" style={{ minHeight: 0 }}>
        {kind === 'video' ? <CirclePlay {...ICON} /> : <Download {...ICON} />}
        {kind === 'video' ? m.watch : m.download}
        {material.fileExt && <span className="label ltr">{material.fileExt.toUpperCase()}</span>}
      </span>
      {failed && (
        <span className="field__error" role="alert">
          {strings.sessions.downloadFailed}
        </span>
      )}
    </button>
  );
}

export function AddToCalendar({ session }: { session: Session }) {
  if (!session.date) return null;
  return (
    <button
      type="button"
      className="btn btn--secondary"
      onClick={() => {
        const file = sessionCalendarFile(session, brand.programmeName);
        if (file) downloadBlob(file, `pisga-session-${pad2(session.number)}.ics`);
      }}
    >
      <CalendarPlus {...ICON} />
      {strings.home.addToCalendar}
    </button>
  );
}

/** Date, location and guest speakers of a session, each with its icon. Missing details say so. */
export function SessionFacts({ session, today }: { session: Session; today?: string }) {
  const s = strings.sessions;
  const days = today ? daysUntil(session, today) : null;
  return (
    <div className="stack gap-2">
      <span className="fact">
        <CalendarDays {...ICON} />
        <span>
          {session.date ? <span className="ltr">{formatDate(session.date)}</span> : s.dateTbd}
          {session.date && days !== null && today !== undefined && session.date >= today && <> · {strings.home.inDays(days)}</>}
        </span>
      </span>
      <span className="fact">
        <MapPin {...ICON} />
        <span>{session.location ?? s.locationTbd}</span>
      </span>
      <span className="fact">
        <Users {...ICON} />
        <span>{s.speakers(session.speakers.length ? session.speakers.map((sp) => sp.name).join(', ') : strings.common.tbd)}</span>
      </span>
    </div>
  );
}

/** The session card of the design system: status tag, title, facts, a brush rule and the two actions. */
export function NextSessionCard({ session, today }: { session: Session; today: string }) {
  return (
    <section className="card session-card">
      <div className="row row--between">
        <Tag tone="next">{strings.home.nextSession}</Tag>
        <span className="label">{strings.common.session(session.number)}</span>
      </div>
      <h2 className="session-card__title">{session.title ?? strings.sessions.titleTbd}</h2>
      <SessionFacts session={session} today={today} />
      <span className="brush-line" aria-hidden="true" />
      <div className="actions">
        <Link className="btn btn--primary" to={`/sessions/${session.number}`}>
          {strings.home.sessionDetails}
          <ArrowLeft {...ICON} />
        </Link>
        <AddToCalendar session={session} />
      </div>
    </section>
  );
}
