import { useSearchParams } from 'react-router-dom';
import PageHeader from '../../components/layout/PageHeader';
import Tabs from '../../components/ui/Tabs';
import { useAsync } from '../../hooks/useAsync';
import { adminService } from '../../services/adminService';
import GamesModeration from './GamesModeration';
import ChangelogAdmin from './ChangelogAdmin';
import UsersAdmin from './UsersAdmin';
import ActivityAdmin from './ActivityAdmin';

export default function AdminPage() {
  const [params, setParams] = useSearchParams();
  const tab = params.get('tab') || 'games';
  const summary = useAsync(() => adminService.summary(), []);
  const pending = summary.data?.games?.pending || 0;

  return (
    <div className="mx-auto max-w-container px-4 py-12 sm:px-6">
      <PageHeader eyebrow="Core maintainers · admin" title="admin dashboard">
        Approve and feature community games, publish the engine changelog, manage roles and moderate reviews and comments.
      </PageHeader>
      <div className="mt-8">
        <Tabs value={tab} onChange={(v) => setParams({ tab: v }, { replace: true })} tabs={[
          { value: 'games', label: 'Games', count: pending || undefined },
          { value: 'changelog', label: 'Changelog' },
          { value: 'moderation', label: 'Reviews & comments' },
          { value: 'users', label: 'Users' }
        ]} />
      </div>
      <div className="mt-8">
        {tab === 'games' && <GamesModeration onChange={summary.reload} />}
        {tab === 'changelog' && <ChangelogAdmin />}
        {tab === 'moderation' && <ActivityAdmin />}
        {tab === 'users' && <UsersAdmin />}
      </div>
    </div>
  );
}
