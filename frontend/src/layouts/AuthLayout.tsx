import type { ReactNode } from 'react'
import { Activity, Lock, ShieldCheck } from 'lucide-react'

import { Logo, ThemeToggle } from '@/components/common'

interface AuthLayoutProps {
  children: ReactNode
}

const SECURITY_PILLARS = [
  {
    icon: Lock,
    title: 'Zero-Trust Edge Verification',
    description: 'Stateless JWT inspection paired with HMAC payload integrity.',
  },
  {
    icon: Activity,
    title: 'Real-Time Velocity Scoring',
    description: 'Sub-millisecond anomaly detection across every ledger transfer.',
  },
  {
    icon: ShieldCheck,
    title: 'Atomic Ledger Isolation',
    description: 'Double-entry balance guarantees with hardened step-up verification.',
  },
] as const

export function AuthLayout({ children }: AuthLayoutProps) {
  return (
    <div className="flex min-h-screen flex-col lg:flex-row bg-[var(--bg-canvas)]">
      {/* Left Brand & Security Visual Panel */}
      <aside className="relative hidden lg:flex lg:w-[48%] xl:w-[50%] flex-col justify-between overflow-hidden bg-[#101B2D] p-10 xl:p-14 text-white">
        {/* Subtle architectural grid background */}
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 opacity-[0.07]"
          style={{
            backgroundImage:
              'linear-gradient(to right, #94A3B8 1px, transparent 1px), linear-gradient(to bottom, #94A3B8 1px, transparent 1px)',
            backgroundSize: '40px 40px',
          }}
        />

        <div className="relative z-10">
          <Logo
            tone="dark"
            portal="admin"
            subtitle="Enterprise Fraud & Banking Platform"
          />
        </div>

        {/* Center Geometric Banking & Security Illustration */}
        <div className="relative z-10 my-auto py-8">
          <div className="mb-8 rounded-2xl border border-white/10 bg-[#15233A]/90 p-6 shadow-lg">
            <div className="mb-4 flex items-center justify-between border-b border-white/10 pb-3">
              <div className="flex items-center gap-2">
                <span className="h-2.5 w-2.5 rounded-full bg-[#059669]" />
                <span className="text-xs font-medium tracking-wide text-slate-300">
                  REAL-TIME RISK PIPELINE
                </span>
              </div>
              <span className="rounded-full border border-[#3B82F6]/30 bg-[#3B82F6]/15 px-2.5 py-0.5 text-[11px] font-medium text-[#93C5FD]">
                Zero-Trust Active
              </span>
            </div>

            {/* Precision SVG Security Topology */}
            <svg
              viewBox="0 0 440 160"
              className="w-full h-auto"
              role="img"
              aria-label="Banking security architecture diagram"
            >
              {/* Connecting lines */}
              <line
                x1="78"
                y1="80"
                x2="176"
                y2="80"
                stroke="#334155"
                strokeWidth="2"
                strokeDasharray="4 4"
              />
              <line
                x1="264"
                y1="80"
                x2="362"
                y2="80"
                stroke="#334155"
                strokeWidth="2"
                strokeDasharray="4 4"
              />
              <line
                x1="220"
                y1="44"
                x2="220"
                y2="116"
                stroke="#1E3A5F"
                strokeWidth="1.5"
              />

              {/* Node 1: Gateway */}
              <rect
                x="16"
                y="50"
                width="68"
                height="60"
                rx="10"
                fill="#101B2D"
                stroke="#3B82F6"
                strokeWidth="1.5"
              />
              <circle cx="50" cy="72" r="7" fill="#3B82F6" fillOpacity="0.2" />
              <circle cx="50" cy="72" r="3" fill="#3B82F6" />
              <text
                x="50"
                y="96"
                textAnchor="middle"
                fill="#CBD5E1"
                fontSize="10"
                fontWeight="600"
              >
                Gateway
              </text>

              {/* Node 2: Fraud Engine */}
              <rect
                x="170"
                y="40"
                width="100"
                height="80"
                rx="12"
                fill="#0F172A"
                stroke="#059669"
                strokeWidth="1.75"
              />
              <path
                d="M220 56L234 62V72C234 80.5 228 87 220 89.5C212 87 206 80.5 206 72V62L220 56Z"
                fill="#059669"
                fillOpacity="0.18"
                stroke="#10B981"
                strokeWidth="1.5"
              />
              <path
                d="M215 72.5L218.5 76L225.5 68.5"
                stroke="#34D399"
                strokeWidth="1.75"
                strokeLinecap="round"
                strokeLinejoin="round"
              />
              <text
                x="220"
                y="106"
                textAnchor="middle"
                fill="#F8FAFC"
                fontSize="10"
                fontWeight="600"
              >
                Fraud Engine
              </text>

              {/* Node 3: Ledger */}
              <rect
                x="356"
                y="50"
                width="68"
                height="60"
                rx="10"
                fill="#101B2D"
                stroke="#475569"
                strokeWidth="1.5"
              />
              <rect
                x="379"
                y="65"
                width="22"
                height="14"
                rx="3"
                stroke="#94A3B8"
                strokeWidth="1.5"
              />
              <line
                x1="384"
                y1="72"
                x2="396"
                y2="72"
                stroke="#94A3B8"
                strokeWidth="1.5"
                strokeLinecap="round"
              />
              <text
                x="390"
                y="96"
                textAnchor="middle"
                fill="#CBD5E1"
                fontSize="10"
                fontWeight="600"
              >
                Ledger
              </text>
            </svg>
          </div>

          <h2 className="text-2xl xl:text-3xl font-semibold tracking-tight text-white">
            Institutional banking clarity, protected at every hop.
          </h2>
          <p className="mt-3 max-w-md text-sm leading-relaxed text-slate-300">
            Unified workspace for financial operations teams and account holders,
            engineered for deterministic balance integrity and real-time risk control.
          </p>

          <div className="mt-8 space-y-4">
            {SECURITY_PILLARS.map((pillar) => {
              const Icon = pillar.icon
              return (
                <div key={pillar.title} className="flex items-start gap-3">
                  <div className="mt-0.5 flex h-8 w-8 shrink-0 items-center justify-center rounded-lg border border-white/10 bg-white/5 text-[#3B82F6]">
                    <Icon className="h-4 w-4" />
                  </div>
                  <div>
                    <p className="text-sm font-medium text-white">
                      {pillar.title}
                    </p>
                    <p className="text-xs leading-relaxed text-slate-400">
                      {pillar.description}
                    </p>
                  </div>
                </div>
              )
            })}
          </div>
        </div>

        <div className="relative z-10 flex items-center justify-between border-t border-white/10 pt-5 text-xs text-slate-400">
          <span>Aegis Financial Infrastructure</span>
          <span>TLS 1.3 • HMAC-SHA256 Ready</span>
        </div>
      </aside>

      {/* Right Authentication Workspace */}
      <div className="flex flex-1 flex-col">
        <header className="flex items-center justify-between px-6 py-4 sm:px-10">
          <div className="lg:hidden">
            <Logo tone="light" portal="admin" subtitle="Banking & Risk" />
          </div>
          <div className="ml-auto flex items-center gap-2">
            <ThemeToggle />
          </div>
        </header>

        <main className="flex flex-1 items-center justify-center px-6 py-8 sm:px-10">
          <div className="w-full max-w-[420px]">{children}</div>
        </main>

        <footer className="px-6 py-5 text-center text-xs text-[var(--text-muted)] sm:px-10">
          Protected by enterprise session controls. Never share credentials or OTP codes.
        </footer>
      </div>
    </div>
  )
}
