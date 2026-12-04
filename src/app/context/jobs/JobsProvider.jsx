import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import toast from 'react-hot-toast';
import {
  getJobById as getJobByIdService,
  getMyJobs as getMyJobsService,
  updateJob as updateJobService,
  deleteJob as deleteJobService,
} from '../../../services/jobs/jobs.service';
import { getApplicationsCountForEmployer } from '../../../services/applications/applications.service';
import { getErrorMessage } from '../../utils/errors';
import { JobsContext } from './jobsContext';

function upsertJob(list, job, { prependIfNew = false } = {}) {
  const idx = list.findIndex((j) => j.id === job.id);
  if (idx === -1) return prependIfNew ? [job, ...list] : [...list, job];
  const next = [...list];
  next[idx] = job;
  return next;
}

function patchJob(list, jobId, updates) {
  const idx = list.findIndex((j) => j.id === jobId);
  if (idx === -1) return list;
  const next = [...list];
  next[idx] = { ...next[idx], ...updates };
  return next;
}

function removeJob(list, jobId) {
  const idx = list.findIndex((j) => j.id === jobId);
  if (idx === -1) return list;
  return [...list.slice(0, idx), ...list.slice(idx + 1)];
}

export function JobsProvider({ children }) {
  const [jobs, setJobs] = useState([]);
  const jobsRef = useRef(jobs);
  const [employerApplicantsData, setEmployerApplicantsData] = useState(null);
  const employerApplicantsCacheRef = useRef({ employerId: null, count: null });

  useEffect(() => {
    jobsRef.current = jobs;
  }, [jobs]);

  const employerIdRef = useRef(null);

  const fetchMyJobs = useCallback(async (employerId) => {
    employerIdRef.current = employerId ?? employerIdRef.current;
    if (jobsRef.current.length > 0) {
      // Show the cached list at once, and refresh it quietly in the background.
      getMyJobsService(employerId).then(({ data }) => {
        if (Array.isArray(data)) setJobs(data);
      });
      return { data: jobsRef.current, error: null };
    }

    const { data, error } = await getMyJobsService(employerId);
    if (error) return { data: null, error };
    setJobs(Array.isArray(data) ? data : []);
    return { data, error: null };
  }, []);

  const fetchEmployerApplicantsCount = useCallback(async (employerId) => {
    const cache = employerApplicantsCacheRef.current;
    if (cache.employerId === employerId && cache.count !== null) {
      return { data: cache.count, error: null };
    }

    const { data, error } = await getApplicationsCountForEmployer(employerId);
    if (error) return { data: null, error };
    const count = data ?? 0;
    employerApplicantsCacheRef.current = { employerId, count };
    setEmployerApplicantsData({ employerId, count });
    return { data: count, error: null };
  }, []);

  const fetchJobById = useCallback(async (jobId) => {
    const { data, error } = await getJobByIdService(jobId);
    if (error) return { data: null, error };
    if (data?.id) setJobs((prev) => upsertJob(prev, data, { prependIfNew: true }));
    return { data, error: null };
  }, []);

  const updateJob = useCallback(async (jobId, updates) => {
    const previousJob = jobsRef.current.find((j) => j.id === jobId) ?? null;

    setJobs((prev) => patchJob(prev, jobId, updates));

    const { data, error } = await updateJobService(jobId, updates);
    if (error) {
      if (previousJob) setJobs((prev) => upsertJob(prev, previousJob));
      toast.error(getErrorMessage(error));
      return { data: null, error };
    }

    if (data?.id) setJobs((prev) => upsertJob(prev, data));
    return { data, error: null };
  }, []);

  const deleteJob = useCallback(async (jobId) => {
    const previousJobs = jobsRef.current;
    setJobs((prev) => removeJob(prev, jobId));

    const { error } = await deleteJobService(jobId);
    if (error) {
      setJobs(previousJobs);
      toast.error(getErrorMessage(error));
      return { error };
    }

    return { error: null };
  }, []);

  // Live updates: re-load my jobs every 30 seconds while the page is open.
  useEffect(() => {
    const timer = setInterval(async () => {
      if (!employerIdRef.current || document.hidden) return;
      const { data } = await getMyJobsService(employerIdRef.current);
      if (Array.isArray(data)) setJobs(data);
    }, 30000);
    return () => clearInterval(timer);
  }, []);

  const value = useMemo(
    () => ({
      jobs,
      fetchMyJobs,
      fetchEmployerApplicantsCount,
      employerApplicantsData,
      fetchJobById,
      updateJob,
      deleteJob,
    }),
    [jobs, fetchMyJobs, fetchEmployerApplicantsCount, employerApplicantsData, fetchJobById, updateJob, deleteJob]
  );

  return <JobsContext.Provider value={value}>{children}</JobsContext.Provider>;
}

