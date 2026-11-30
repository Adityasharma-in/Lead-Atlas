import { Icon } from "../../components/Icon.jsx";
import { useWorkspace, workspace } from "../store.js";

const ICONS = {
  success: "check",
  error: "alert",
  info: "info",
};

export default function Toasts() {
  const state = useWorkspace();
  if (!state.toasts.length) return null;

  return (
    <div className="ws-toasts" role="region" aria-label="Notifications" aria-live="polite">
      {state.toasts.map((toast) => (
        <div className={`ws-toast is-${toast.type || "info"}`} key={toast.id}>
          <span className="ws-toast-icon">
            <Icon name={ICONS[toast.type] || "info"} size={16} />
          </span>
          <p>{toast.message}</p>
          {toast.actionLabel ? (
            <button
              type="button"
              className="ws-toast-action"
              onClick={() => {
                toast.onAction?.();
                workspace.dismissToast(toast.id);
              }}
            >
              {toast.actionLabel}
            </button>
          ) : null}
          <button
            type="button"
            className="ws-toast-close"
            onClick={() => workspace.dismissToast(toast.id)}
            aria-label="Dismiss notification"
          >
            <Icon name="x" size={13} />
          </button>
        </div>
      ))}
    </div>
  );
}
