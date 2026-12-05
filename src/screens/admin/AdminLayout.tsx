import { NavLink, Outlet } from 'react-router-dom';
import { Page } from '../../components/Shell';
import { PageTitle } from '../../components/ui';
import { strings } from '../../content/strings';
import { UserFacingError } from '../../data/api';

/** Content management for the two staff roles. Personal participant data is not reachable from here. */
export function AdminLayout() {
  const a = strings.admin;
  const tabs: Array<[string, string]> = [
    ['sessions', a.tabs.sessions],
    ['materials', a.tabs.materials],
    ['mapping', a.tabs.mapping],
    ['journal', a.tabs.journal],
    ['advisor', a.tabs.advisor],
  ];
  return (
    <Page>
      <PageTitle title={a.title}>
        <p className="muted prose">{a.subtitle}</p>
      </PageTitle>
      <nav className="subtabs" aria-label={a.title}>
        {tabs.map(([to, label]) => (
          <NavLink key={to} to={to} className="pill">
            {label}
          </NavLink>
        ))}
      </nav>
      <Outlet />
    </Page>
  );
}

export function SaveBar({ busy, saved, error, disabled, label }: { busy: boolean; saved: boolean; error: string | null; disabled?: boolean; label?: string }) {
  return (
    <div className="stack gap-3 start">
      {error && (
        <p className="note note--error" role="alert">
          {error}
        </p>
      )}
      {saved && !error && (
        <p className="note note--ok" role="status">
          {strings.admin.saved}
        </p>
      )}
      <button type="submit" className="btn btn--primary" disabled={busy || disabled}>
        {busy ? strings.common.saving : (label ?? strings.common.save)}
      </button>
    </div>
  );
}

export function errorText(error: unknown): string {
  return error instanceof UserFacingError ? error.message : strings.common.saveFailed;
}
