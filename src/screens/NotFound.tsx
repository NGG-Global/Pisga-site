import { ArrowLeft } from 'lucide-react';
import { Link } from 'react-router-dom';
import { Page } from '../components/Shell';
import { ICON, PageTitle } from '../components/ui';
import { strings } from '../content/strings';

export function NotFound() {
  return (
    <Page narrow>
      <PageTitle title={strings.common.notFound} />
      <Link className="link" to="/">
        {strings.common.homeLink}
        <ArrowLeft {...ICON} />
      </Link>
    </Page>
  );
}
