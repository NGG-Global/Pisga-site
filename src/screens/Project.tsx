import { Page } from '../components/Shell';
import { PageTitle, Tag } from '../components/ui';
import { strings } from '../content/strings';

/** Empty at launch by decision. The data model for teams and stages is prepared in the database. */
export function Project() {
  const p = strings.project;
  return (
    <Page narrow>
      <PageTitle title={p.title}>
        <p className="muted">{p.subtitle}</p>
      </PageTitle>
      <section className="card stack gap-3 start">
        <Tag tone="soon">{p.soonTag}</Tag>
        <h2 className="h3">{p.emptyTitle}</h2>
        <p className="muted">{p.emptyText}</p>
      </section>
    </Page>
  );
}
