import { useState } from 'react';
import { useNavigate } from 'react-router-dom';

import { useAuth } from '@/features/auth/AuthProvider';

import { isDemoMode } from './demoMode';

/** Starts the in-browser demo. Hidden while auth loads and for real signed-in users. */
export function TryDemoButton({
  className,
  label = 'Try the demo',
}: {
  className?: string;
  label?: string;
}) {
  const { startDemo, session, loading } = useAuth();
  const navigate = useNavigate();
  const [error, setError] = useState<string | null>(null);

  if (loading || (session && !isDemoMode())) return null;

  const onClick = () => {
    try {
      startDemo();
      navigate('/');
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Couldn’t start the demo');
    }
  };

  return (
    <>
      <button type="button" onClick={onClick} className={className}>
        {label}
      </button>
      {error && (
        <p role="alert" className="text-sm text-danger">
          {error}
        </p>
      )}
    </>
  );
}
