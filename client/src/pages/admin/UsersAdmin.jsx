import { Link } from 'react-router-dom';
import { useAsync } from '../../hooks/useAsync';
import { useAuth } from '../../context/AuthContext';
import { useToast } from '../../context/ToastContext';
import { adminService } from '../../services/adminService';
import Avatar from '../../components/ui/Avatar';
import Spinner from '../../components/ui/Spinner';
import { formatDate } from '../../utils/format';

export default function UsersAdmin() {
  const { user: me } = useAuth();
  const toast = useToast();
  const { data, loading, reload } = useAsync(() => adminService.users(), []);

  const setRole = async (u, role) => {
    try {
      await adminService.setRole(u.id, role);
      toast(role === 'admin' ? `${u.displayName} is now a core maintainer` : `${u.displayName} is now a developer`);
      reload();
    } catch (e) {
      toast(e.message, 'error');
    }
  };

  if (loading && !data) return <Spinner label="Loading users" />;
  return (
    <div className="overflow-x-auto border border-line-strong">
      <table className="w-full min-w-[640px] text-left">
        <thead className="bg-surface">
          <tr>
            <th className="label mb-0 border-b border-line-strong px-4 py-3 text-ink-faint">Developer</th>
            <th className="label mb-0 border-b border-line-strong px-4 py-3 text-ink-faint">Joined</th>
            <th className="label mb-0 border-b border-line-strong px-4 py-3 text-right text-ink-faint">Games</th>
            <th className="label mb-0 border-b border-line-strong px-4 py-3 text-right text-ink-faint">Tutorials</th>
            <th className="label mb-0 border-b border-line-strong px-4 py-3 text-ink-faint">Role</th>
          </tr>
        </thead>
        <tbody>
          {data.map((u) => (
            <tr key={u.id} className="border-b border-dotted border-line last:border-b-0 hover:bg-raised">
              <td className="px-4 py-3">
                <Link to={`/u/${u.username}`} className="group flex items-center gap-3">
                  <Avatar user={u} size={28} />
                  <span>
                    <span className="block text-body-sm font-semibold text-ink group-hover:text-channel">{u.displayName}</span>
                    <span className="block text-[12px] leading-4 text-ink-faint">{u.email}</span>
                  </span>
                </Link>
              </td>
              <td className="micro px-4 py-3 text-ink-muted">{formatDate(u.createdAt)}</td>
              <td className="px-4 py-3 text-right font-mono text-data tabular-nums text-ink">{String(u.gameCount).padStart(2, '0')}</td>
              <td className="px-4 py-3 text-right font-mono text-data tabular-nums text-ink">{String(u.tutorialCount).padStart(2, '0')}</td>
              <td className="px-4 py-3">
                <select className="input w-auto py-[3px] text-[13px]" value={u.role} disabled={u.id === me.id}
                  onChange={(e) => setRole(u, e.target.value)} aria-label={`Role for ${u.displayName}`}
                  title={u.id === me.id ? 'You cannot change your own role' : undefined}>
                  <option value="developer">Developer</option>
                  <option value="admin">Core maintainer</option>
                </select>
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}
