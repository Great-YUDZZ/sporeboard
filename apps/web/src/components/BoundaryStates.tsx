import { Component, type ErrorInfo, type ReactNode } from "react";

// 1. Loading Skeleton bertingkat netral tanpa spinner generik.
export function BoardSkeletonGrid({ count = 4 }: { count?: number }) {
  return (
    <div className="boards-grid" aria-busy="true" aria-label="Memuat daftar papan">
      {Array.from({ length: count }).map((_, idx) => (
        <div key={idx} className="skeleton-card" />
      ))}
    </div>
  );
}

// 2. Empty State dengan penjelasan singkat dan satu aksi utama.
export function EmptyStateBox({
  title,
  description,
  actionLabel,
  onAction,
}: {
  title: string;
  description: string;
  actionLabel?: string;
  onAction?: () => void;
}) {
  return (
    <div className="empty-state-box">
      <h3 style={{ margin: "0 0 6px 0", fontSize: 16, fontWeight: 700 }}>{title}</h3>
      <p style={{ margin: "0 0 16px 0", fontSize: 13, color: "var(--sb-text-secondary)" }}>
        {description}
      </p>
      {actionLabel && onAction && (
        <button type="button" className="btn-primary" onClick={onAction}>
          {actionLabel}
        </button>
      )}
    </div>
  );
}

// 3. Offline / Error Banner tenang + React Error Boundary.
export function OfflineBanner({
  message = "Sedang offline. Perubahan tersimpan di perangkat ini dan akan tersinkron otomatis saat jaringan kembali.",
  onRetry,
}: {
  message?: string;
  onRetry?: () => void;
}) {
  return (
    <div className="offline-banner" role="status">
      <span>{message}</span>
      {onRetry && (
        <button type="button" className="btn-secondary" onClick={onRetry} style={{ minHeight: 34 }}>
          Coba sambungkan lagi
        </button>
      )}
    </div>
  );
}

interface BoundaryState {
  hasError: boolean;
  errorMessage: string;
}

export class AppErrorBoundary extends Component<{ children: ReactNode }, BoundaryState> {
  state: BoundaryState = { hasError: false, errorMessage: "" };

  static getDerivedStateFromError(error: Error): BoundaryState {
    return { hasError: true, errorMessage: error.message || "Terjadi kendala tak terduga." };
  }

  componentDidCatch(error: Error, info: ErrorInfo): void {
    console.error("Sporeboard ErrorBoundary:", error, info);
  }

  render() {
    if (this.state.hasError) {
      return (
        <div style={{ padding: 32, maxWidth: 460, margin: "64px auto" }}>
          <div className="empty-state-box">
            <h2 style={{ margin: "0 0 8px 0", fontSize: 18 }}>Tampilan mengalami gangguan</h2>
            <p style={{ margin: "0 0 18px 0", fontSize: 13, color: "var(--sb-text-secondary)" }}>
              {this.state.errorMessage}
            </p>
            <button
              type="button"
              className="btn-primary"
              onClick={() => {
                this.setState({ hasError: false, errorMessage: "" });
                window.location.reload();
              }}
            >
              Muat ulang halaman
            </button>
          </div>
        </div>
      );
    }
    return this.props.children;
  }
}

// 4. Feedback Toast.
export interface ToastMessage {
  id: string;
  text: string;
}

export function ToastStack({ toasts }: { toasts: ToastMessage[] }) {
  if (toasts.length === 0) return null;
  return (
    <div className="toast-stack" aria-live="polite">
      {toasts.map((t) => (
        <div key={t.id} className="toast-item">
          {t.text}
        </div>
      ))}
    </div>
  );
}
