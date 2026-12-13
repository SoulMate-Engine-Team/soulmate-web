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

  if (loading && !data) return <Spinner />;
  return (
    <div className="overflow-x-auto rounded-xl border border-ink-700">
      <table className="w-full min-w-[640px] text-left text-sm">
        <thead className="bg-ink-850 text-paper-faint">
          <tr>
            <th className="px-4 py-3 font-medium">Developer</th>
            <th className="px-4 py-3 font-medium">Joined</th>
            <th className="px-4 py-3 text-right font-medium">Games</th>
            <th className="px-4 py-3 text-right font-medium">Tutorials</th>
            <th className="px-4 py-3 font-medium">Role</th>
          </tr>
        </thead>
        <tbody className="divide-y divide-ink-700">
          {data.map((u) => (
            <tr key={u.id}>
              <td className="px-4 py-3">
                <Link to={`/u/${u.username}`} className="flex items-center gap-3 hover:text-lilac-200">
                  <Avatar user={u} size={28} />
                  <span>
                    <span className="block font-medium">{u.displayName}</span>
                    <span className="block text-xs text-paper-faint">{u.email}</span>
                  </span>
                </Link>
              </td>
              <td className="px-4 py-3 text-paper-muted">{formatDate(u.createdAt)}</td>
              <td className="px-4 py-3 text-right tabular-nums">{u.gameCount}</td>
              <td className="px-4 py-3 text-right tabular-nums">{u.tutorialCount}</td>
              <td className="px-4 py-3">
                <select className="input w-auto py-1 text-sm" value={u.role} disabled={u.id === me.id}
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
