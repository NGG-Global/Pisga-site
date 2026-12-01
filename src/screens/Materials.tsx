import { useState } from 'react';
import { ResourceCard } from '../components/cards';
import { Page } from '../components/Shell';
import { LoadError, Loading, PageTitle } from '../components/ui';
import { strings } from '../content/strings';
import { useSessions } from '../data/hooks';
import { allMaterials } from '../lib/materials';

/** The library of session documents, filtered by session. */
export function Materials() {
  const sessions = useSessions();
  const [selected, setSelected] = useState<number | null>(null);
  const m = strings.materials;
  const materials = sessions.data ? allMaterials(sessions.data) : [];
  const withMaterials = [...new Set(materials.map((x) => x.sessionNumber))].sort((a, b) => a - b);
  const shown = selected === null ? materials : materials.filter((x) => x.sessionNumber === selected);

  return (
    <Page>
      <PageTitle title={m.title}>
        <p className="muted">{m.subtitle}</p>
      </PageTitle>
      {sessions.isPending && <Loading />}
      {sessions.isError && <LoadError onRetry={() => void sessions.refetch()} />}
      {sessions.data && materials.length === 0 && <p className="muted">{m.empty}</p>}
      {materials.length > 0 && (
        <>
          <div className="filters" role="group" aria-label={m.filterAria}>
            <button type="button" className="pill" aria-pressed={selected === null} onClick={() => setSelected(null)}>
              {m.all}
            </button>
            {withMaterials.map((n) => (
              <button key={n} type="button" className="pill" aria-pressed={selected === n} onClick={() => setSelected(n)}>
                {strings.common.session(n)}
              </button>
            ))}
          </div>
          {shown.length === 0 ? (
            <p className="muted">{m.emptyFilter}</p>
          ) : (
            <div className="grid">
              {shown.map((material) => (
                <ResourceCard key={material.id} material={material} />
              ))}
            </div>
          )}
        </>
      )}
    </Page>
  );
}
