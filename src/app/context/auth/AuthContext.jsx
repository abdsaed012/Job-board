import { useEffect, useReducer, useCallback } from 'react';
import { authReducer, initialAuthState } from './authReducer';
import { AuthContext } from './auth.context';
import {
  signIn as signInService,
  signOut as signOutService,
  signUp as signUpService,
  getSession,
} from '../../../services/auth.service';
import { EMPLOYER, JOB_SEEKER } from '../../constants/roles';

export function AuthProvider({ children }) {
  const [state, dispatch] = useReducer(authReducer, initialAuthState);

  // Restore the login from the cookie when the app opens.
  useEffect(() => {
    let mounted = true;

    async function initialise() {
      dispatch({ type: 'AUTH_LOADING', payload: true });
      try {
        const { data, error } = await getSession();
        if (!mounted) return;

        if (error) {
          dispatch({ type: 'SET_ERROR', payload: error.message || 'Unable to restore session.' });
        }

        const user = data?.session?.user ?? null;
        if (user) {
          dispatch({ type: 'SET_AUTH', payload: { user, profile: data.profile ?? null } });
        } else {
          dispatch({ type: 'CLEAR_AUTH' });
        }
      } finally {
        if (mounted) dispatch({ type: 'AUTH_LOADING', payload: false });
      }
    }

    initialise();
    return () => {
      mounted = false;
    };
  }, []);

  const signIn = useCallback(async (email, password) => {
    dispatch({ type: 'AUTH_LOADING', payload: true });
    const result = await signInService(email, password);
    if (result.error) {
      dispatch({ type: 'SET_ERROR', payload: result.error.message || 'Unable to sign in.' });
    } else {
      dispatch({
        type: 'SET_AUTH',
        payload: { user: result.data.user, profile: result.data.profile },
      });
    }
    dispatch({ type: 'AUTH_LOADING', payload: false });
    return result;
  }, []);

  const signOut = useCallback(async () => {
    dispatch({ type: 'AUTH_LOADING', payload: true });
    const result = await signOutService();
    if (result.error) {
      dispatch({ type: 'SET_ERROR', payload: result.error.message || 'Unable to sign out.' });
    } else {
      dispatch({ type: 'CLEAR_AUTH' });
    }
    dispatch({ type: 'AUTH_LOADING', payload: false });
    return result;
  }, []);

  const signUp = useCallback(async ({ fullName, email, password, role, organizationName }) => {
    dispatch({ type: 'AUTH_LOADING', payload: true });

    // Only employer or job seeker can be chosen at sign up.
    const normalizedRole = role === EMPLOYER || role === JOB_SEEKER ? role : JOB_SEEKER;

    const result = await signUpService({
      email,
      password,
      full_name: fullName,
      role: normalizedRole,
      organization_name: organizationName,
    });

    if (result.error) {
      dispatch({ type: 'SET_ERROR', payload: result.error.message || 'Unable to sign up.' });
    } else {
      dispatch({
        type: 'SET_AUTH',
        payload: { user: result.data.user, profile: result.data.profile },
      });
    }

    dispatch({ type: 'AUTH_LOADING', payload: false });
    return result;
  }, []);

  const setProfile = useCallback((profile) => {
    dispatch({ type: 'SET_PROFILE', payload: profile });
  }, []);

  const value = {
    ...state,
    signIn,
    signUp,
    signOut,
    setProfile,
  };

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}
