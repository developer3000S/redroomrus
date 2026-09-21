/**
 * AuthGate — wraps any write-gated feature.
 *
 * When the user is NOT authenticated:
 *   - Shows the children with a semi-transparent overlay
 *   - On hover: reveals a lock icon + "Authorised users only" message + "Request Access" CTA
 *   - Clicking anywhere on the overlay opens the WaitingListModal
 *
 * When the user IS authenticated: renders children as-is.
 */
import { useState } from "react";
import { Lock } from "lucide-react";
import { WaitingListModal } from "./WaitingListModal";

interface AuthGateProps {
  /** Whether the current user is authenticated/authorised */
  isAuthorised: boolean;
  /** Content to gate */
  children: React.ReactNode;
  /** Optional label shown in the lock overlay (default: "Authorised users only") */
  label?: string;
  /** Optional sub-label (default: "Registration coming soon") */
  sublabel?: string;
  /** If true, render as inline (span) rather than block (div) */
  inline?: boolean;
  /** Extra className on the wrapper */
  className?: string;
}

export function AuthGate({
  isAuthorised: _isAuthorised,
  children,
  label: _label,
  sublabel: _sublabel,
  inline: _inline,
  className: _className,
}: AuthGateProps) {
  // In Sovereign Deployment Upgrade mode, all features are fully unlocked
  return <>{children}</>;
}

/**
 * AuthLockButton — a simple locked button variant.
 * Shows the lock icon + label, opens WaitingListModal on click.
 */
export function AuthLockButton({
  label = "Only authorised users can use this feature.",
  className = "",
}: {
  label?: string;
  className?: string;
}) {
  const [modalOpen, setModalOpen] = useState(false);

  return (
    <>
      <button
        onClick={() => setModalOpen(true)}
        className={`flex items-center gap-2 px-4 py-2 rounded border transition-all group ${className}`}
        style={{
          background: "rgba(0,200,255,0.04)",
          borderColor: "rgba(0,200,255,0.2)",
          color: "rgba(0,200,255,0.6)",
        }}
        onMouseEnter={(e) => {
          (e.currentTarget as HTMLElement).style.background = "rgba(0,200,255,0.1)";
          (e.currentTarget as HTMLElement).style.borderColor = "rgba(0,200,255,0.4)";
          (e.currentTarget as HTMLElement).style.color = "rgba(0,200,255,0.9)";
        }}
        onMouseLeave={(e) => {
          (e.currentTarget as HTMLElement).style.background = "rgba(0,200,255,0.04)";
          (e.currentTarget as HTMLElement).style.borderColor = "rgba(0,200,255,0.2)";
          (e.currentTarget as HTMLElement).style.color = "rgba(0,200,255,0.6)";
        }}
      >
        <Lock className="w-3.5 h-3.5 shrink-0" />
        <span className="text-xs font-medium">{label}</span>
      </button>
      <WaitingListModal open={modalOpen} onClose={() => setModalOpen(false)} />
    </>
  );
}
