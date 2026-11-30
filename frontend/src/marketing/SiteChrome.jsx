import { useEffect, useRef, useState } from "react";
import { Brand, Icon } from "../components/Icon.jsx";

export function Reveal({ children, className = "", delay = 0, as: Tag = "div" }) {
  const ref = useRef(null);
  const [shown, setShown] = useState(false);

  useEffect(() => {
    const node = ref.current;
    if (!node) return undefined;
    if (!("IntersectionObserver" in window)) {
      setShown(true);
      return undefined;
    }
    const observer = new IntersectionObserver(
      (entries) => {
        for (const entry of entries) {
          if (entry.isIntersecting) {
            setShown(true);
            observer.disconnect();
          }
        }
      },
      { rootMargin: "0px 0px -8% 0px", threshold: 0.06 },
    );
    observer.observe(node);
    return () => observer.disconnect();
  }, []);

  return (
    <Tag
      ref={ref}
      className={`reveal ${shown ? "is-in" : ""} ${className}`.trim()}
      style={delay ? { transitionDelay: `${delay}ms` } : undefined}
    >
      {children}
    </Tag>
  );
}

export function SiteHeader({ current = "home" }) {
  const [scrolled, setScrolled] = useState(false);
  const [open, setOpen] = useState(false);

  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 12);
    onScroll();
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => window.removeEventListener("scroll", onScroll);
  }, []);

  useEffect(() => {
    document.body.classList.add("is-landing");
    return () => document.body.classList.remove("is-landing");
  }, []);

  const links = [
    { id: "home", label: "Overview", href: "/" },
    { id: "how", label: "How it works", href: "/how-it-works.html" },
    { id: "pricing", label: "Pricing", href: "/pricing.html" },
  ];

  return (
    <header className={`site-header ${scrolled ? "is-scrolled" : ""}`}>
      <nav className="site-nav shell" aria-label="Main">
        <Brand />
        <div className="site-links">
          {links.map((link) => (
            <a
              key={link.id}
              href={link.href}
              aria-current={current === link.id ? "page" : undefined}
            >
              {link.label}
            </a>
          ))}
        </div>
        <div className="site-nav-actions">
          <a className="btn btn-ghost btn-sm" href="/auth.html?mode=signin">
            Sign in
          </a>
          <a className="btn btn-primary btn-sm" href="/auth.html?mode=signup">
            Open workspace
            <Icon name="arrow-right" size={15} />
          </a>
          <button
            type="button"
            className="btn btn-ghost btn-icon menu-toggle"
            aria-label={open ? "Close menu" : "Open menu"}
            aria-expanded={open}
            onClick={() => setOpen((value) => !value)}
          >
            <Icon name={open ? "x" : "menu"} />
          </button>
        </div>
      </nav>
      {open ? (
        <div className="mobile-menu">
          {links.map((link) => (
            <a key={link.id} href={link.href} onClick={() => setOpen(false)}>
              {link.label}
            </a>
          ))}
          <a className="btn btn-outline" href="/auth.html?mode=signin" onClick={() => setOpen(false)}>
            Sign in
          </a>
          <a className="btn btn-primary" href="/auth.html?mode=signup" onClick={() => setOpen(false)}>
            Open workspace
            <Icon name="arrow-right" size={15} />
          </a>
        </div>
      ) : null}
    </header>
  );
}

export function SiteFooter() {
  return (
    <footer className="site-footer">
      <div className="shell">
        <div className="footer-grid">
          <div>
            <Brand />
            <p className="footer-note">
              A local-first field instrument for Google Maps lead work. Your reports, call
              scripts and outreach marks stay in your own Supabase project.
            </p>
          </div>
          <div className="footer-links" aria-label="Footer">
            <a href="/">Overview</a>
            <a href="/how-it-works.html">How it works</a>
            <a href="/pricing.html">Pricing</a>
            <a href="/auth.html?mode=signin">Sign in</a>
            <a href="https://apify.com/compass/crawler-google-places" target="_blank" rel="noreferrer">
              Apify actor
            </a>
          </div>
        </div>
        <div className="footer-bottom">
          <span>Lead Atlas · Field intelligence</span>
          <span>Your key · your data · no seat fees</span>
        </div>
      </div>
    </footer>
  );
}

export function MarketingLayout({ current, children }) {
  return (
    <>
      <SiteHeader current={current} />
      <main>{children}</main>
      <SiteFooter />
    </>
  );
}

export function CtaBand({
  title = (
    <>
      Work the map.
      <br />
      Not the spreadsheet.
    </>
  ),
  copy = "Open the workspace, connect your Apify key, and turn one territory into a call sheet you can actually finish.",
  primary = { label: "Open the workspace", href: "/auth.html?mode=signup" },
  secondary = { label: "See how it works", href: "/how-it-works.html" },
}) {
  return (
    <section className="section-tight">
      <div className="shell">
        <Reveal>
          <div className="cta">
            <span className="kicker">Field note / next step</span>
            <h2>{title}</h2>
            <p>{copy}</p>
            <div className="cta-actions">
              <a className="btn btn-primary btn-lg" href={primary.href}>
                {primary.label}
                <Icon name="arrow-right" />
              </a>
              {secondary ? (
                <a className="btn btn-outline btn-lg" href={secondary.href}>
                  {secondary.label}
                </a>
              ) : null}
            </div>
          </div>
        </Reveal>
      </div>
    </section>
  );
}

export function PageHero({ kicker, title, lede, meta = [] }) {
  return (
    <section className="page-hero">
      <div className="shell">
        <Reveal>
          <span className="kicker">{kicker}</span>
          <h1 className="display">{title}</h1>
          <p className="page-lede">{lede}</p>
          {meta.length ? (
            <div className="page-meta">
              {meta.map((item) => (
                <span key={item.label}>
                  <strong>{item.value}</strong>
                  {item.label}
                </span>
              ))}
            </div>
          ) : null}
        </Reveal>
      </div>
    </section>
  );
}
