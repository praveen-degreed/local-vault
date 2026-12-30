import { useEffect, useState } from 'react';

const SHOWN_MS = 3000;

/** A short message that goes away by itself. */
export function useNotice(): [string, (text: string) => void] {
  const [notice, setNotice] = useState('');

  useEffect(() => {
    if (notice === '') return;
    const timer = setTimeout(() => setNotice(''), SHOWN_MS);
    return () => clearTimeout(timer);
  }, [notice]);

  return [notice, setNotice];
}
