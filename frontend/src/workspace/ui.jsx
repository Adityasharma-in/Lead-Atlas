import { useEffect, useRef, useState } from "react";
import { Icon } from "../components/Icon.jsx";
import { copyText } from "../lib/download.js";
import { outreachStatusLabel } from "../../../public/outreach-core.js";

export function useEscape(active, onEscape) {
  useEffect(() => {
    if (!active) return undefined;
    const handler = (event) => {
      if (event.key !== "Escape") return;
      event.preventDefault();
      onEscape?.();
    };
    window.addEventListener("keydown", handler);
    return () => window.removeEventListener("keydown", handler);
  }, [active, onEscape]);
}

export function Modal({
  open,
  onClose,
  kicker = "",
  title,
  children,
  className = "",
  foot = null,
  labelledBy = "ws-modal-title",
}) {
  const panelRef = useRef(null);
  useEscape(open, onClose);

  useEffect(() => {
    if (!open) return undefined;
    const previous = document.activeElement;
    const timer = window.setTimeout(() => {
      const target = panelRef.current?.querySelector(
        "input:not([type=hidden]), textarea, select, button, [tabindex]:not([tabindex='-1'])",
      );
      target?.focus?.({ preventScroll: true });
    }, 40);
    const { overflow } = document.body.style;
    document.body.style.overflow = "hidden";
    return () => {
      window.clearTimeout(timer);
      document.body.style.overflow = overflow;
      if (previous instanceof HTMLElement) previous.focus?.({ preventScroll: true });
    };
  }, [open]);

  if (!open) return null;

  return (
    <div
      className={`ws-modal ${className}`.trim()}
      role="dialog"
      aria-modal="true"
      aria-labelledby={labelledBy}
      onMouseDown={(event) => {
        if (event.target === event.currentTarget) onClose?.();
      }}
    >
      <div className="ws-modal-panel" ref={panelRef}>
        <header className="ws-modal-head">
          <div>
            {kicker ? <span className="ws-modal-kicker mono">{kicker}</span> : null}
            <h2 id={labelledBy}>{title}</h2>
          </div>
          <button
            type="button"
            className="ws-icon-btn"
            onClick={onClose}
            aria-label="Close dialog"
          >
            <Icon name="x" size={18} />
          </button>
        </header>
        <div className="ws-modal-body">{children}</div>
        {foot ? <footer className="ws-modal-foot">{foot}</footer> : null}
      </div>
    </div>
  );
}

export function Field({ label, hint, error, htmlFor, children, className = "" }) {
  return (
    <div className={`ws-field ${className}`.trim()}>
      {label ? (
        <label className="ws-field-label" htmlFor={htmlFor}>
          {label}
        </label>
      ) : null}
      {children}
      {error ? <p className="ws-field-error">{error}</p> : null}
      {!error && hint ? <p className="ws-field-hint">{hint}</p> : null}
    </div>
  );
}

export function Stat({ label, value, note, tone = "", icon = "" }) {
  return (
    <div className={`ws-stat ${tone ? `is-${tone}` : ""}`.trim()}>
      <span className="ws-stat-label mono">
        {icon ? <Icon name={icon} size={13} /> : null}
        {label}
      </span>
      <strong className="ws-stat-value">{value}</strong>
      {note ? <span className="ws-stat-note">{note}</span> : null}
    </div>
  );
}

const OUTREACH_TONE = {
  "to-contact": "",
  contacted: "is-mint",
  "follow-up": "is-amber",
  "do-not-contact": "is-red",
};

export function OutreachPill({ status, label, size = "" }) {
  return (
    <span className={`ws-outreach-pill ${OUTREACH_TONE[status] || ""} ${size}`.trim()}>
      <i aria-hidden="true" />
      {label || outreachStatusLabel(status)}
    </span>
  );
}

export function EmptyState({ icon = "compass", title, children, actions = null }) {
  return (
    <div className="ws-empty">
      <span className="ws-empty-icon">
        <Icon name={icon} size={26} />
      </span>
      <h3>{title}</h3>
      {children ? <p>{children}</p> : null}
      {actions ? <div className="ws-empty-actions">{actions}</div> : null}
    </div>
  );
}

export function CopyButton({ value, label = "Copy", className = "btn btn-ghost btn-sm" }) {
  const [copied, setCopied] = useState(false);
  useEffect(() => {
    if (!copied) return undefined;
    const timer = window.setTimeout(() => setCopied(false), 1800);
    return () => window.clearTimeout(timer);
  }, [copied]);
  return (
    <button
      type="button"
      className={className}
      onClick={async () => {
        const ok = await copyText(value);
        setCopied(ok);
      }}
      title={label}
    >
      <Icon name={copied ? "check" : "copy"} size={15} />
      {copied ? "Copied" : label}
    </button>
  );
}

export function SectionHead({ kicker, title, children, action = null }) {
  return (
    <div className="ws-section-head">
      <div>
        {kicker ? <span className="ws-kicker mono">{kicker}</span> : null}
        <h2>{title}</h2>
        {children ? <p>{children}</p> : null}
      </div>
      {action ? <div className="ws-section-action">{action}</div> : null}
    </div>
  );
}

export function Segmented({ options, value, onChange, label = "" }) {
  return (
    <div className="ws-segmented" role="group" aria-label={label || undefined}>
      {options.map((option) => (
        <button
          key={option.value}
          type="button"
          className={value === option.value ? "is-active" : ""}
          aria-pressed={value === option.value}
          onClick={() => onChange(option.value)}
        >
          {option.label}
          {option.count !== undefined ? (
            <span className="ws-segmented-count">{option.count}</span>
          ) : null}
        </button>
      ))}
    </div>
  );
}

export function Switch({ checked, onChange, label, disabled = false, id }) {
  return (
    <label className={`ws-switch ${disabled ? "is-disabled" : ""}`.trim()} htmlFor={id}>
      <input
        id={id}
        type="checkbox"
        checked={checked}
        disabled={disabled}
        onChange={(event) => onChange(event.target.checked)}
      />
      <span className="ws-switch-track" aria-hidden="true">
        <span className="ws-switch-thumb" />
      </span>
      <span>{label}</span>
    </label>
  );
}

export function ProgressBar({ value, label = "Progress", tone = "" }) {
  const pct = Math.max(0, Math.min(100, Math.round(Number(value) || 0)));
  return (
    <div
      className={`ws-progress ${tone ? `is-${tone}` : ""}`.trim()}
      role="progressbar"
      aria-label={label}
      aria-valuemin="0"
      aria-valuemax="100"
      aria-valuenow={pct}
    >
      <i style={{ width: `${pct}%` }} />
    </div>
  );
}
