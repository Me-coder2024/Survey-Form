'use client';
import { useEffect } from 'react';

// Firebase authorizes localhost separately from the loopback IP.
export default function LocalOrigin() {
  useEffect(() => {
    const url = new URL(window.location.href);
    if (url.hostname === '127.0.0.1') {
      url.hostname = 'localhost';
      window.location.replace(url.href);
    }
  }, []);
  return null;
}
