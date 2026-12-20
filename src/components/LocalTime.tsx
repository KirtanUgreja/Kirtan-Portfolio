'use client';
// The time in Gujarat right now (IST), so you know whether I'm likely awake. Filled in after load.
import { useEffect, useState } from 'react';

export default function LocalTime({ zone = 'Asia/Kolkata' }: { zone?: string }) {
  const [t, setT] = useState('');
  useEffect(() => {
    const f = new Intl.DateTimeFormat('en-US', { timeZone: zone, hour: 'numeric', minute: '2-digit' });
    const on = () => setT(f.format(new Date()));
    on();
    const id = setInterval(on, 15000);
    return () => clearInterval(id);
  }, [zone]);
  return <span className="local-time">{t || '\u00A0'}</span>;
}
