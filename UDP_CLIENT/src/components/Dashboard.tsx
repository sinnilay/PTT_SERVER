import React from 'react';

interface DashboardProps {
  username: string;
  port: number;
  onDisconnect: () => void;
}

const signalBars = [60, 78, 92, 100];

export const Dashboard: React.FC<DashboardProps> = ({ username, port, onDisconnect }) => {
  return (
    <div className="dashboard-shell min-h-screen w-full overflow-hidden font-sans text-white">
      <div className="relative z-10 flex min-h-screen flex-col px-5 py-5 sm:px-8">
        <header className="dashboard-topbar animate-slideUp">
          <div className="flex items-center gap-3">
            <div className="flex h-11 w-11 items-center justify-center rounded-lg bg-[#13c89a] text-[#04100e] shadow-lg shadow-emerald-950/30">
              <svg className="h-6 w-6" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">
                <path d="M12 14c1.66 0 3-1.34 3-3V5c0-1.66-1.34-3-3-3S9 3.34 9 5v6c0 1.66 1.34 3 3 3zm5-3c0 2.76-2.24 5-5 5s-5-2.24-5-5H5c0 3.53 2.61 6.43 6 6.92V21h2v-3.08c3.39-.49 6-3.39 6-6.92h-2z" />
              </svg>
            </div>
            <div>
              <p className="text-xs font-bold uppercase tracking-[0.18em] text-white/45">PTT Software</p>
              <h1 className="text-xl font-extrabold tracking-tight sm:text-2xl">Command Dashboard</h1>
            </div>
          </div>

          <div className="flex items-center gap-3">
            <div className="hidden rounded-lg border border-white/10 bg-white/[0.04] px-4 py-2 text-right sm:block">
              <p className="text-[11px] font-bold uppercase tracking-[0.16em] text-white/35">Signed in</p>
              <p className="text-sm font-semibold text-white">{username}</p>
            </div>
            <button
              className="rounded-lg border border-red-300/20 bg-red-500/10 px-4 py-2 text-sm font-bold text-red-100 transition hover:border-red-300/45 hover:bg-red-500/20"
              onClick={onDisconnect}
            >
              Disconnect
            </button>
          </div>
        </header>

        <main className="mx-auto grid w-full max-w-7xl flex-1 grid-cols-1 gap-5 py-6 lg:grid-cols-[1.25fr_0.75fr]">
          <section className="flex flex-col gap-5">
            <div className="dashboard-hero animate-slideUp2">
              <div>
                <span className="inline-flex items-center gap-2 rounded-lg border border-emerald-300/20 bg-emerald-400/10 px-3 py-1 text-xs font-bold uppercase tracking-[0.14em] text-emerald-200">
                  <span className="h-2 w-2 rounded-full bg-emerald-300 shadow-[0_0_14px_rgba(110,231,183,.9)]" />
                  Online
                </span>
                <h2 className="mt-5 max-w-2xl text-3xl font-black leading-tight tracking-tight sm:text-5xl">
                  Ready for secure team broadcast.
                </h2>
                <p className="mt-4 max-w-xl text-sm leading-6 text-white/55 sm:text-base">
                  Your client is connected and listening on the assigned UDP channel. Hold the broadcast control when you are ready to speak.
                </p>
              </div>

              <div className="dashboard-signal">
                <p className="text-xs font-bold uppercase tracking-[0.16em] text-white/40">Signal</p>
                <div className="mt-4 flex h-20 items-end justify-center gap-2">
                  {signalBars.map((height, index) => (
                    <span
                      key={height}
                      className="w-4 rounded-t bg-[#13c89a]"
                      style={{ height: `${height}%`, opacity: 0.45 + index * 0.15 }}
                    />
                  ))}
                </div>
                <p className="mt-4 text-2xl font-black text-white">Excellent</p>
              </div>
            </div>

            <div className="grid grid-cols-1 gap-5 sm:grid-cols-3">
              <div className="dashboard-card animate-slideUp3">
                <p className="dashboard-label">Port</p>
                <p className="mt-3 text-3xl font-black">{port}</p>
                <p className="mt-2 text-sm text-white/45">UDP channel active</p>
              </div>
              <div className="dashboard-card animate-slideUp3">
                <p className="dashboard-label">Latency</p>
                <p className="mt-3 text-3xl font-black">12 ms</p>
                <p className="mt-2 text-sm text-white/45">Stable local route</p>
              </div>
              <div className="dashboard-card animate-slideUp3">
                <p className="dashboard-label">Security</p>
                <p className="mt-3 text-3xl font-black">0x21</p>
                <p className="mt-2 text-sm text-white/45">Handshake verified</p>
              </div>
            </div>

            <div className="dashboard-panel animate-slideUp3">
              <div className="flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
                <div>
                  <p className="dashboard-label">Broadcast Control</p>
                  <h3 className="mt-2 text-2xl font-black">Push to Talk</h3>
                </div>
                <p className="rounded-lg border border-white/10 bg-white/[0.04] px-3 py-2 text-sm font-semibold text-emerald-200">
                  Active and ready
                </p>
              </div>

              <div className="mt-8 flex flex-col items-center gap-6 sm:flex-row">
                <button className="dashboard-ptt-button pulse-mic" type="button" aria-label="Push to talk">
                  <svg className="h-14 w-14" xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="currentColor">
                    <path d="M12 14c1.66 0 3-1.34 3-3V5c0-1.66-1.34-3-3-3S9 3.34 9 5v6c0 1.66 1.34 3 3 3zm5-3c0 2.76-2.24 5-5 5s-5-2.24-5-5H5c0 3.53 2.61 6.43 6 6.92V21h2v-3.08c3.39-.49 6-3.39 6-6.92h-2z" />
                  </svg>
                </button>
                <div className="w-full flex-1">
                  <div className="flex items-center justify-between text-sm">
                    <span className="font-semibold text-white/70">Microphone level</span>
                    <span className="font-bold text-emerald-200">Ready</span>
                  </div>
                  <div className="mt-3 h-3 overflow-hidden rounded-full bg-white/10">
                    <div className="h-full w-[72%] rounded-full bg-gradient-to-r from-[#13c89a] to-[#4fd1ff]" />
                  </div>
                  <p className="mt-4 text-sm leading-6 text-white/45">
                    Keep your channel clear and release the control when the message is complete.
                  </p>
                </div>
              </div>
            </div>
          </section>

          <aside className="flex flex-col gap-5">
            <div className="dashboard-panel animate-slideUp2">
              <p className="dashboard-label">Operator</p>
              <div className="mt-5 flex items-center gap-4">
                <div className="flex h-14 w-14 items-center justify-center rounded-lg bg-white/10 text-xl font-black">
                  {username.slice(0, 1).toUpperCase() || 'U'}
                </div>
                <div>
                  <h3 className="text-xl font-black">{username}</h3>
                  <p className="text-sm text-white/45">Authenticated client</p>
                </div>
              </div>
            </div>

            <div className="dashboard-panel animate-slideUp3">
              <div className="flex items-center justify-between">
                <p className="dashboard-label">Channel Status</p>
                <span className="rounded-lg bg-emerald-400/10 px-3 py-1 text-xs font-bold text-emerald-200">Live</span>
              </div>
              <div className="mt-5 space-y-4">
                {[
                  ['Server link', 'Connected'],
                  ['Voice route', 'Listening'],
                  ['Packet stream', 'Healthy'],
                  ['Encryption', 'Enabled'],
                ].map(([label, value]) => (
                  <div key={label} className="flex items-center justify-between rounded-lg border border-white/8 bg-white/[0.035] px-4 py-3">
                    <span className="text-sm text-white/55">{label}</span>
                    <span className="text-sm font-bold text-white">{value}</span>
                  </div>
                ))}
              </div>
            </div>

            <div className="dashboard-panel animate-slideUp3">
              <p className="dashboard-label">Recent Activity</p>
              <div className="mt-5 space-y-4">
                {[
                  'Secure handshake completed',
                  `UDP port ${port} assigned`,
                  'Audio device standing by',
                ].map((item) => (
                  <div key={item} className="flex gap-3">
                    <span className="mt-1 h-2.5 w-2.5 rounded-full bg-[#13c89a]" />
                    <p className="text-sm leading-5 text-white/60">{item}</p>
                  </div>
                ))}
              </div>
            </div>
          </aside>
        </main>
      </div>
    </div>
  );
};
