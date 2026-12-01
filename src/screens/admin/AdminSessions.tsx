import { ArrowLeft } from 'lucide-react';
import { Link } from 'react-router-dom';
import { ICON, LoadError, Loading } from '../../components/ui';
import { strings } from '../../content/strings';
import { useSessions } from '../../data/hooks';
import { formatDate, pad2 } from '../../lib/dates';

export function AdminSessions() {
  const sessions = useSessions();
  const s = strings.sessions;
  return (
    <section className="card rows" style={{ paddingBlock: 8 }}>
      {sessions.isPending && <Loading />}
      {sessions.isError && <LoadError onRetry={() => void sessions.refetch()} />}
      {sessions.data?.map((session) => (
        <Link key={session.number} className="admin-row" to={String(session.number)}>
          <span className="number-badge" aria-hidden="true">
            {pad2(session.number)}
          </span>
          <span className="admin-row__text">
            <strong className="strong">{session.title ?? s.titleTbd}</strong>
            <span className="small muted">
              {session.date ? <span className="ltr">{formatDate(session.date)}</span> : s.dateTbd} · {session.location ?? s.locationTbd}
            </span>
          </span>
          <span className="link" style={{ minHeight: 0 }}>
            {strings.admin.edit}
            <ArrowLeft {...ICON} />
          </span>
        </Link>
      ))}
    </section>
  );
}
