import { createElement, useCallback, useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import toast from 'react-hot-toast';
import { Users, Briefcase, FileText, CheckCircle2, PlusCircle } from 'lucide-react';
import Card from '../../components/ui/Card';
import Button from '../../components/ui/Button';
import Spinner from '../../components/ui/Spinner';
import { useAuth } from '../../context/auth/useAuth';
import { getAdminStats, getAllJobs, getAllUsers, setUserActive } from '../../../services/admin.service';
import { updateJob } from '../../../services/jobs/jobs.service';
import { getErrorMessage } from '../../utils/errors';

const ROLE_LABELS = { admin: 'Admin', employer: 'Employer', job_seeker: 'Job seeker' };

function formatDate(value) {
  if (!value) return '—';
  return new Date(value).toLocaleDateString(undefined, {
    year: 'numeric',
    month: 'short',
    day: 'numeric',
  });
}

function StatCard({ icon, label, value }) {
  return (
    <Card>
      <Card.Content className="flex items-center gap-4">
        <div className="size-10 rounded-lg bg-slate-100 flex items-center justify-center">
          {createElement(icon, { className: 'size-5 text-slate-700', 'aria-hidden': true })}
        </div>
        <div>
          <p className="text-sm text-slate-600">{label}</p>
          <p className="text-2xl font-bold text-slate-900">{value ?? '—'}</p>
        </div>
      </Card.Content>
    </Card>
  );
}

function AdminDashboard() {
  const { profile } = useAuth();
  const [stats, setStats] = useState(null);
  const [users, setUsers] = useState([]);
  const [jobs, setJobs] = useState([]);
  const [loading, setLoading] = useState(true);
  const [busyId, setBusyId] = useState(null);

  const load = useCallback(async () => {
    const [s, u, j] = await Promise.all([getAdminStats(), getAllUsers(), getAllJobs()]);
    if (s.error || u.error || j.error) {
      toast.error(getErrorMessage(s.error || u.error || j.error));
    }
    setStats(s.data);
    setUsers(Array.isArray(u.data) ? u.data : []);
    setJobs(Array.isArray(j.data) ? j.data : []);
    setLoading(false);
  }, []);

  useEffect(() => {
    let cancelled = false;
    Promise.all([getAdminStats(), getAllUsers(), getAllJobs()]).then(([s, u, j]) => {
      if (cancelled) return;
      if (s.error || u.error || j.error) {
        toast.error(getErrorMessage(s.error || u.error || j.error));
      }
      setStats(s.data);
      setUsers(Array.isArray(u.data) ? u.data : []);
      setJobs(Array.isArray(j.data) ? j.data : []);
      setLoading(false);
    });
    return () => {
      cancelled = true;
    };
  }, []);

  const toggleUser = async (user) => {
    setBusyId(user.id);
    const { error } = await setUserActive(user.id, !user.is_active);
    setBusyId(null);
    if (error) return toast.error(getErrorMessage(error));
    toast.success(user.is_active ? 'Account deactivated' : 'Account activated');
    load();
  };

  const toggleJob = async (job) => {
    setBusyId(job.id);
    const { error } = await updateJob(job.id, { status: job.status === 'open' ? 'closed' : 'open' });
    setBusyId(null);
    if (error) return toast.error(getErrorMessage(error));
    toast.success(job.status === 'open' ? 'Job closed' : 'Job reopened');
    load();
  };

  if (loading) {
    return (
      <div className="flex justify-center py-20">
        <Spinner size="lg" className="text-slate-600" />
      </div>
    );
  }

  return (
    <div className="space-y-8">
      <div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <h1 className="text-2xl font-bold text-slate-900 md:text-3xl">Admin dashboard</h1>
          <p className="mt-1 text-slate-600">
            Welcome, {profile?.full_name?.split(' ')[0] || 'Admin'}. Manage users and job posts.
          </p>
        </div>
        <Link to="/jobs/create">
          <Button leftIcon={PlusCircle}>Post a job</Button>
        </Link>
      </div>

      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <StatCard icon={Users} label="Users" value={stats?.users} />
        <StatCard icon={Briefcase} label="All jobs" value={stats?.jobs} />
        <StatCard icon={CheckCircle2} label="Open jobs" value={stats?.open_jobs} />
        <StatCard icon={FileText} label="Applications" value={stats?.applications} />
      </div>

      <Card>
        <Card.Header>
          <h2 className="font-semibold text-slate-900">Users</h2>
          <p className="text-sm text-slate-600">Deactivated users cannot log in.</p>
        </Card.Header>
        <div className="overflow-x-auto">
          <table className="w-full text-sm">
            <thead className="bg-slate-50 text-left text-slate-600">
              <tr>
                <th className="px-6 py-3 font-medium">Name</th>
                <th className="px-6 py-3 font-medium">Email</th>
                <th className="px-6 py-3 font-medium">Role</th>
                <th className="px-6 py-3 font-medium">Joined</th>
                <th className="px-6 py-3 font-medium">Status</th>
                <th className="px-6 py-3" />
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {users.map((u) => (
                <tr key={u.id}>
                  <td className="px-6 py-3 font-medium text-slate-900">{u.full_name}</td>
                  <td className="px-6 py-3 text-slate-600">{u.email}</td>
                  <td className="px-6 py-3 text-slate-600">{ROLE_LABELS[u.role] || u.role}</td>
                  <td className="px-6 py-3 text-slate-600">{formatDate(u.created_at)}</td>
                  <td className="px-6 py-3">
                    <span
                      className={
                        u.is_active
                          ? 'rounded-full bg-emerald-50 px-2 py-0.5 text-xs font-medium text-emerald-700'
                          : 'rounded-full bg-red-50 px-2 py-0.5 text-xs font-medium text-red-700'
                      }
                    >
                      {u.is_active ? 'Active' : 'Deactivated'}
                    </span>
                  </td>
                  <td className="px-6 py-3 text-right">
                    {u.id !== profile?.id && (
                      <Button
                        size="sm"
                        variant={u.is_active ? 'ghost' : 'secondary'}
                        disabled={busyId === u.id}
                        onClick={() => toggleUser(u)}
                      >
                        {u.is_active ? 'Deactivate' : 'Activate'}
                      </Button>
                    )}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </Card>

      <Card>
        <Card.Header>
          <h2 className="font-semibold text-slate-900">All jobs</h2>
          <p className="text-sm text-slate-600">Every job on the site, open and closed.</p>
        </Card.Header>
        {jobs.length === 0 ? (
          <Card.Content>
            <p className="text-sm text-slate-600">No jobs posted yet.</p>
          </Card.Content>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead className="bg-slate-50 text-left text-slate-600">
                <tr>
                  <th className="px-6 py-3 font-medium">Job</th>
                  <th className="px-6 py-3 font-medium">Posted by</th>
                  <th className="px-6 py-3 font-medium">Closing date</th>
                  <th className="px-6 py-3 font-medium">Applicants</th>
                  <th className="px-6 py-3 font-medium">Status</th>
                  <th className="px-6 py-3" />
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {jobs.map((j) => (
                  <tr key={j.id}>
                    <td className="px-6 py-3">
                      <Link to={`/jobs/${j.id}`} className="font-medium text-slate-900 hover:underline">
                        {j.title}
                      </Link>
                      <p className="text-slate-500">{j.company}</p>
                    </td>
                    <td className="px-6 py-3 text-slate-600">{j.employer_name}</td>
                    <td className="px-6 py-3 text-slate-600">{formatDate(j.closing_date)}</td>
                    <td className="px-6 py-3 text-slate-600">{j.applications_count}</td>
                    <td className="px-6 py-3">
                      <span
                        className={
                          j.is_open
                            ? 'rounded-full bg-emerald-50 px-2 py-0.5 text-xs font-medium text-emerald-700'
                            : 'rounded-full bg-slate-100 px-2 py-0.5 text-xs font-medium text-slate-600'
                        }
                      >
                        {j.is_open ? 'Open' : 'Closed'}
                      </span>
                    </td>
                    <td className="px-6 py-3 text-right">
                      <Button
                        size="sm"
                        variant="ghost"
                        disabled={busyId === j.id}
                        onClick={() => toggleJob(j)}
                      >
                        {j.status === 'open' ? 'Close' : 'Reopen'}
                      </Button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </Card>
    </div>
  );
}

export default AdminDashboard;
