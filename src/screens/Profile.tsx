import { ArrowLeft, CalendarDays, LogOut, Settings, Target } from 'lucide-react';
import { Link } from 'react-router-dom';
import { useAuth, useMe } from '../auth/AuthProvider';
import { Page } from '../components/Shell';
import { ICON, PageTitle, Tag } from '../components/ui';
import { strings } from '../content/strings';
import { isStaff } from '../data/types';

export function Profile() {
  const me = useMe();
  const { signOut } = useAuth();
  const p = strings.profile;
  const initial = me.displayName.replace(/^[^\p{L}]+/u, '').charAt(0) || me.email.charAt(0).toUpperCase();

  return (
    <Page narrow>
      <PageTitle title={p.title} />
      <section className="card stack gap-4">
        <div className="row">
          <span className="avatar avatar--lg" aria-hidden="true">
            {initial}
          </span>
          <div className="stack grow">
            <strong className="h3">{me.displayName || me.email}</strong>
            {me.role && <span className="small muted">{strings.roles[me.role]}</span>}
          </div>
        </div>
        <div className="rows">
          <div className="row row--between" style={{ padding: '12px 0' }}>
            <span className="label">{p.email}</span>
            <span className="ltr small" style={{ overflowWrap: 'anywhere' }}>
              {me.email}
            </span>
          </div>
          {me.role && (
            <div className="row row--between" style={{ padding: '12px 0' }}>
              <span className="label">{p.role}</span>
              <span className="small">{strings.roles[me.role]}</span>
            </div>
          )}
        </div>
      </section>

      <section className="stack gap-3">
        <h2 className="h3">{p.more}</h2>
        <Link className="card list-card" to="/sessions">
          <CalendarDays {...ICON} />
          <span className="list-card__text">
            <span className="list-card__title">{strings.sessions.title}</span>
          </span>
          <ArrowLeft {...ICON} />
        </Link>
        <Link className="card list-card" to="/project">
          <Target {...ICON} />
          <span className="list-card__text">
            <span className="list-card__title">{strings.nav.project}</span>
          </span>
          <Tag tone="soon">{p.projectSoon}</Tag>
        </Link>
        {isStaff(me.role) && (
          <Link className="card list-card" to="/admin">
            <Settings {...ICON} />
            <span className="list-card__text">
              <span className="list-card__title">{strings.nav.admin}</span>
            </span>
            <ArrowLeft {...ICON} />
          </Link>
        )}
      </section>

      <button type="button" className="btn btn--secondary" style={{ alignSelf: 'flex-start' }} onClick={() => void signOut()}>
        <LogOut {...ICON} />
        {strings.login.signOut}
      </button>
    </Page>
  );
}
