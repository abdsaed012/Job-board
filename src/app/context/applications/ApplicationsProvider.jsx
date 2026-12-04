import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  checkApplicationExists,
  createApplication,
  getApplicationsBySeeker,
  updateApplicationStatus as updateApplicationStatusService,
} from '../../../services/applications/applications.service';
import { ApplicationsContext } from './applicationsContext';
import { useAuth } from '../auth/useAuth';
import { EMPLOYER, JOB_SEEKER } from '../../constants/roles';

function upsertApplication(list, app) {
  const idx = list.findIndex((a) => a.id === app.id);
  if (idx === -1) return [app, ...list];
  const next = [...list];
  next[idx] = app;
  return next;
}

function removeApplication(list, id) {
  const idx = list.findIndex((a) => a.id === id);
  if (idx === -1) return list;
  return [...list.slice(0, idx), ...list.slice(idx + 1)];
}

export function ApplicationsProvider({ children }) {
  const { user, profile, authLoading } = useAuth();
  const userId = user?.id ?? null;
  const userRole = profile?.role ?? null;

  const [applications, setApplications] = useState([]);

  // Clear the list when a different user logs in or out.
  const [listOwner, setListOwner] = useState(userId);
  if (listOwner !== userId) {
    setListOwner(userId);
    setApplications([]);
  }
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(null);

  const applicationsRef = useRef(applications);
  useEffect(() => {
    applicationsRef.current = applications;
  }, [applications]);

  const refreshApplications = useCallback(async () => {
    if (!userId || userRole !== JOB_SEEKER) {
      return { data: null, error: null };
    }

    if (applicationsRef.current.length > 0) {
      return { data: applicationsRef.current, error: null };
    }

    setLoading(true);
    setError(null);
    const { data, error: svcError } = await getApplicationsBySeeker(userId);
    setLoading(false);

    if (svcError) {
      setError(svcError);
      return { data: null, error: svcError };
    }

    setApplications(Array.isArray(data) ? data : []);
    return { data, error: null };
  }, [userId, userRole]);

  const applyToJob = useCallback(
    async (jobId, message = '', tempId, cvLink = '') => {
      if (!userId || userRole !== JOB_SEEKER) {
        return { error: 'You must be signed in as a job seeker to apply.' };
      }

      const { data: exists, error: existsError } = await checkApplicationExists(jobId, userId);
      if (existsError) {
        return { error: existsError };
      }
      if (exists) {
        return { error: 'You already applied to this job.' };
      }

      const optimisticId = tempId || `temp-${crypto.randomUUID?.() || Date.now()}`;
      const now = new Date().toISOString();
      const optimisticApp = {
        id: optimisticId,
        job_id: jobId,
        seeker_id: userId,
        message,
        cv_link: cvLink || null,
        status: 'pending',
        created_at: now,
        updated_at: now,
        jobs: null,
        isOptimistic: true,
      };

      setApplications((prev) => [optimisticApp, ...prev]);

      const { data, error: svcError } = await createApplication({
        job_id: jobId,
        seeker_id: userId,
        message,
        cv_link: cvLink,
      });

      if (svcError || !data) {
        setApplications((prev) => removeApplication(prev, optimisticId));
        return { error: svcError || 'Unable to submit your application.' };
      }

      setApplications((prev) => {
        const withoutOptimistic = removeApplication(prev, optimisticId);
        return upsertApplication(withoutOptimistic, { ...data, isOptimistic: false });
      });

      return { error: null, data };
    },
    [userId, userRole]
  );

  const updateApplicationStatus = useCallback(async (applicationId, status) => {
    const previous = applicationsRef.current.find((a) => a.id === applicationId) ?? null;

    if (previous) {
      setApplications((prev) =>
        prev.map((a) => (a.id === applicationId ? { ...a, status } : a))
      );
    }

    const { data, error: svcError } = await updateApplicationStatusService(applicationId, status);

    if (svcError || !data) {
      if (previous) {
        setApplications((prev) => upsertApplication(prev, previous));
      }
      return { error: svcError || 'Unable to update application.' };
    }

    setApplications((prev) => upsertApplication(prev, data));
    return { error: null, data };
  }, []);

  // Live updates: re-load my applications every 30 seconds so status changes show up.
  useEffect(() => {
    if (authLoading || !userId || userRole !== JOB_SEEKER) return;

    const timer = setInterval(async () => {
      if (document.hidden) return;
      const { data } = await getApplicationsBySeeker(userId);
      if (Array.isArray(data)) setApplications(data);
    }, 30000);

    return () => clearInterval(timer);
  }, [userId, userRole, authLoading]);

  const value = useMemo(
    () => ({
      applications,
      loading,
      error,
      applyToJob,
      refreshApplications,
      updateApplicationStatus,
    }),
    [applications, loading, error, applyToJob, refreshApplications, updateApplicationStatus]
  );

  return <ApplicationsContext.Provider value={value}>{children}</ApplicationsContext.Provider>;
}

