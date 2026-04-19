import React, { useState } from 'react';
// @ts-ignore
import techImage from '../assets/tech_illustration.png';
// @ts-ignore
import pttBg from '../assets/ptt_bg.png';

interface LoginPageProps {
  onLoginSuccess: (username: string, port: number) => void;
}

const features = [
  {
    icon: (
      <svg className="w-4 h-4" fill="none" stroke="currentColor" strokeWidth={2.5} viewBox="0 0 24 24">
        <path strokeLinecap="round" strokeLinejoin="round" d="M13 10V3L4 14h7v7l9-11h-7z" />
      </svg>
    ),
    color: 'from-violet-500 to-indigo-500',
    title: 'Ultra-Low Latency',
    desc: 'Hardware-level UDP for zero-delay voice transmission.',
  },
  {
    icon: (
      <svg className="w-4 h-4" fill="none" stroke="currentColor" strokeWidth={2.5} viewBox="0 0 24 24">
        <path strokeLinecap="round" strokeLinejoin="round" d="M12 15v2m-6 4h12a2 2 0 002-2v-6a2 2 0 00-2-2H6a2 2 0 00-2 2v6a2 2 0 002 2zm10-10V7a4 4 0 00-8 0v4h8z" />
      </svg>
    ),
    color: 'from-purple-500 to-pink-500',
    title: 'Secure Handshake',
    desc: 'Cryptographic 0x21 auth between client and C# server.',
  },
  {
    icon: (
      <svg className="w-4 h-4" fill="none" stroke="currentColor" strokeWidth={2.5} viewBox="0 0 24 24">
        <path strokeLinecap="round" strokeLinejoin="round" d="M9 19V6l12-3v13M9 19c0 1.105-1.343 2-3 2s-3-.895-3-2 1.343-2 3-2 3 .895 3 2zm12-3c0 1.105-1.343 2-3 2s-3-.895-3-2 1.343-2 3-2 3 .895 3 2zM9 10l12-3" />
      </svg>
    ),
    color: 'from-sky-500 to-cyan-400',
    title: 'Crystal Clear Audio',
    desc: 'High-fidelity push-to-talk across all network nodes.',
  },
];

export const LoginPage: React.FC<LoginPageProps> = ({ onLoginSuccess }) => {
  const [ip, setIp] = useState('127.0.0.1');
  const [username, setUsername] = useState('');
  const [password, setPassword] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  const handleLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!ip || !username || !password) {
      setError('Please fill in all fields.');
      return;
    }
    setLoading(true);
    setError('');
    try {
      // @ts-ignore
      if (!window.electronAPI) {
        setError('ERROR: window.electronAPI is undefined — preload script not loaded!');
        setLoading(false);
        return;
      }
      // @ts-ignore
      const response = await window.electronAPI.udpLogin({ ip, port: 5051, username, password });
      if (response.success) {
        onLoginSuccess(response.payload?.username || username, response.payload?.port || 5051);
      } else {
        setError(response.message || 'Login failed.');
      }
    } catch (err: any) {
      setError(`Error: ${err?.message || String(err)}`);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="page-shell">
      {/* ── Full-page rich background ── */}
      <div
        className="absolute inset-0 bg-cover bg-center bg-no-repeat"
        style={{ backgroundImage: `url(${pttBg})` }}
      />
      {/* Subtle darkening overlay so card remains readable */}
      <div className="absolute inset-0 bg-[#0b0e1a]/60" />

      {/* ── Floating ambient orbs ── */}
      <div className="orb1 absolute top-[-8%] left-[-6%] w-[520px] h-[520px] rounded-full bg-violet-600 opacity-50 blur-[120px] pointer-events-none" />
      <div className="orb2 absolute bottom-[-10%] right-[-8%] w-[480px] h-[480px] rounded-full bg-indigo-500 opacity-45 blur-[130px] pointer-events-none" />
      <div className="orb3 absolute top-[40%] left-[55%] w-[280px] h-[280px] rounded-full bg-purple-400 opacity-30 blur-[90px] pointer-events-none" />

      {/* ── Main card ── */}
      <div className="glass-card relative z-10 w-full max-w-5xl mx-6 rounded-3xl flex overflow-hidden animate-slideUp">

        {/* ──────────── LEFT PANEL ──────────── */}
        <div className="hidden md:flex flex-col justify-between w-[48%] p-10 relative overflow-hidden border-r border-white/[0.06]">
          {/* subtle inner gradient */}
          <div className="absolute inset-0 bg-gradient-to-br from-violet-900/30 via-transparent to-indigo-900/20 pointer-events-none" />

          {/* Logo + title */}
          <div className="relative animate-slideUp2">
            <div className="flex items-center gap-3 mb-2">
              <div className="w-9 h-9 rounded-xl bg-gradient-to-br from-violet-500 to-indigo-600 flex items-center justify-center shadow-lg shadow-violet-500/30">
                <svg className="w-5 h-5 text-white" fill="currentColor" viewBox="0 0 24 24">
                  <path d="M12 14c1.66 0 3-1.34 3-3V5c0-1.66-1.34-3-3-3S9 3.34 9 5v6c0 1.66 1.34 3 3 3zm5-3c0 2.76-2.24 5-5 5s-5-2.24-5-5H5c0 3.53 2.61 6.43 6 6.92V21h2v-3.08c3.39-.49 6-3.39 6-6.92h-2z"/>
                </svg>
              </div>
              <span className="text-sm font-semibold text-white/60 tracking-[.18em] uppercase">PTT Software</span>
            </div>

            <h1 className="text-4xl font-black leading-tight mt-6 mb-3">
              <span className="text-white">Enterprise</span><br />
              <span className="bg-gradient-to-r from-violet-300 via-purple-300 to-indigo-300 bg-clip-text text-transparent">
                Communication
              </span><br />
              <span className="text-white">Platform</span>
            </h1>
            <p className="text-white/45 text-sm leading-relaxed max-w-xs">
              Military-grade push-to-talk infrastructure for teams that demand reliability.
            </p>
          </div>

          {/* 3-D orb image */}
          <div className="relative flex justify-center my-4 animate-slideUp3">
            <img
              src={techImage}
              alt="PTT Network Orb"
              className="w-44 h-44 object-contain drop-shadow-[0_0_40px_rgba(139,92,246,.6)] hover:scale-105 transition-transform duration-700"
            />
          </div>

          {/* Feature pills */}
          <div className="relative flex flex-col gap-3">
            {features.map((f, i) => (
              <div
                key={i}
                className="feat-pill"
                style={{ animationDelay: `${i * 80}ms` }}
              >
                <div className={`w-8 h-8 rounded-lg bg-gradient-to-br ${f.color} flex items-center justify-center text-white shrink-0 shadow-md`}>
                  {f.icon}
                </div>
                <div>
                  <p className="text-white text-sm font-semibold leading-tight">{f.title}</p>
                  <p className="text-white/40 text-[11px] mt-0.5 leading-snug">{f.desc}</p>
                </div>
              </div>
            ))}
          </div>
        </div>

        {/* ──────────── RIGHT PANEL ──────────── */}
        <div className="flex-1 flex flex-col justify-center p-10">

          {/* Header */}
          <div className="mb-8 animate-slideUp2">
            <h2 className="text-2xl font-bold text-white mb-1">Sign In</h2>
            <p className="text-white/40 text-sm">Enter your credentials to initialize a secure link.</p>
          </div>

          <form onSubmit={handleLogin} className="flex flex-col gap-5 animate-slideUp3">

            {/* Server IP */}
            <div>
              <label className="block text-[11px] font-bold uppercase tracking-[.15em] text-white/40 mb-2">
                Server Address
              </label>
              <input
                type="text"
                className="field-input"
                value={ip}
                onChange={e => setIp(e.target.value)}
                placeholder="127.0.0.1"
              />
            </div>

            {/* Username */}
            <div>
              <label className="block text-[11px] font-bold uppercase tracking-[.15em] text-white/40 mb-2">
                User-Name
              </label>
              <input
                type="text"
                className="field-input"
                value={username}
                onChange={e => setUsername(e.target.value)}
                placeholder="Enter username"
              />
            </div>

            {/* Password */}
            <div>
              <label className="block text-[11px] font-bold uppercase tracking-[.15em] text-white/40 mb-2">
                Password
              </label>
              <input
                type="password"
                className="field-input"
                value={password}
                onChange={e => setPassword(e.target.value)}
                placeholder="••••••••"
              />
            </div>

            {/* Error */}
            {error && (
              <div className="text-red-300 text-xs bg-red-500/10 border border-red-400/20 rounded-xl px-4 py-3 leading-relaxed">
                {error}
              </div>
            )}

            {/* Submit */}
            <button type="submit" className="btn-connect btn-shimmer mt-1" disabled={loading}>
              {loading ? (
                <span className="flex items-center justify-center gap-2">
                  <svg className="animate-spin h-4 w-4" viewBox="0 0 24 24" fill="none">
                    <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4"/>
                    <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4z"/>
                  </svg>
                  Establishing Link…
                </span>
              ) : 'Initialize Connection'}
            </button>

            <p className="text-center text-white/20 text-[11px] mt-1">
              UDP · Port 5051 · Encrypted
            </p>
          </form>
        </div>
      </div>
    </div>
  );
};
