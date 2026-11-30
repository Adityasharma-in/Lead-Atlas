const PATHS = {
  "arrow-right": ["M5 12h14", "m13 6 6 6-6 6"],
  "arrow-left": ["M19 12H5", "m11 18-6-6 6-6"],
  "arrow-up-right": ["M7 17 17 7", "M8 7h9v9"],
  "chevron-down": ["m6 9 6 6 6-6"],
  "chevron-right": ["m9 6 6 6-6 6"],
  "chevron-left": ["m15 6-6 6 6 6"],
  grid: ["M4 4h7v7H4z", "M13 4h7v7h-7z", "M4 13h7v7H4z", "M13 13h7v7h-7z"],
  library: [
    "M4 5.5A1.5 1.5 0 0 1 5.5 4H9v16H5.5A1.5 1.5 0 0 1 4 18.5z",
    "M9 4h4.5A1.5 1.5 0 0 1 15 5.5v13a1.5 1.5 0 0 1-1.5 1.5H9z",
    "m17 5 2.6 13.4",
  ],
  radar: [
    "M12 12 4.9 4.9",
    "M19.1 4.9A10 10 0 1 0 12 22a10 10 0 0 0 7.1-17.1",
    "M15.5 8.5A5 5 0 1 0 12 17a5 5 0 0 0 3.5-8.5",
    "M12 12h.01",
  ],
  search: ["M11 19a8 8 0 1 0 0-16 8 8 0 0 0 0 16z", "m21 21-4.3-4.3"],
  table: ["M3 5h18v14H3z", "M3 10h18", "M3 15h18", "M9 5v14"],
  script: [
    "M6 2h9l5 5v15H6z",
    "M15 2v5h5",
    "M9 12h6",
    "M9 16h6",
  ],
  phone: [
    "M22 16.9v3a2 2 0 0 1-2.2 2 19.8 19.8 0 0 1-8.6-3.1 19.5 19.5 0 0 1-6-6A19.8 19.8 0 0 1 2.1 4.2 2 2 0 0 1 4.1 2h3a2 2 0 0 1 2 1.7c.1 1 .4 2 .7 2.8a2 2 0 0 1-.5 2.1L8.1 9.9a16 16 0 0 0 6 6l1.3-1.3a2 2 0 0 1 2.1-.5c.9.3 1.8.6 2.8.7a2 2 0 0 1 1.7 2z",
  ],
  mail: ["M3 5h18v14H3z", "m3 6 9 7 9-7"],
  globe: ["M12 22a10 10 0 1 0 0-20 10 10 0 0 0 0 20z", "M2 12h20", "M12 2a15.3 15.3 0 0 1 4 10 15.3 15.3 0 0 1-4 10 15.3 15.3 0 0 1-4-10 15.3 15.3 0 0 1 4-10z"],
  star: ["m12 2.5 2.9 5.9 6.5.9-4.7 4.6 1.1 6.5-5.8-3.1-5.8 3.1 1.1-6.5L2.6 9.3l6.5-.9z"],
  "map-pin": ["M20 10c0 6-8 12-8 12S4 16 4 10a8 8 0 1 1 16 0z", "M12 13a3 3 0 1 0 0-6 3 3 0 0 0 0 6z"],
  check: ["m20 6-11 11-5-5"],
  clock: ["M12 22a10 10 0 1 0 0-20 10 10 0 0 0 0 20z", "M12 6v6l4 2"],
  ban: ["M12 22a10 10 0 1 0 0-20 10 10 0 0 0 0 20z", "m4.9 4.9 14.2 14.2"],
  circle: ["M12 22a10 10 0 1 0 0-20 10 10 0 0 0 0 20z"],
  x: ["M18 6 6 18", "m6 6 12 12"],
  trash: ["M3 6h18", "M8 6V4h8v2", "M19 6v14H5V6", "M10 11v5", "M14 11v5"],
  copy: ["M9 9h11v11H9z", "M5 15H4V4h11v1"],
  code: ["m8 7-5 5 5 5", "m16 7 5 5-5 5"],
  download: ["M12 3v12", "m7 10 5 5 5-5", "M4 21h16"],
  upload: ["M12 16V4", "m7 9 5-5 5 5", "M4 21h16"],
  save: ["M5 3h11l3 3v15H5z", "M8 3v6h7V3", "M8 21v-7h8v7"],
  settings: ["M12 15.5a3.5 3.5 0 1 0 0-7 3.5 3.5 0 0 0 0 7z", "M19.4 15a1.7 1.7 0 0 0 .3 1.9l.1.1a2 2 0 1 1-2.8 2.8l-.1-.1a1.7 1.7 0 0 0-1.9-.3 1.7 1.7 0 0 0-1 1.5V21a2 2 0 1 1-4 0v-.1a1.7 1.7 0 0 0-1.1-1.5 1.7 1.7 0 0 0-1.9.3l-.1.1a2 2 0 1 1-2.8-2.8l.1-.1a1.7 1.7 0 0 0 .3-1.9 1.7 1.7 0 0 0-1.5-1H3a2 2 0 1 1 0-4h.1a1.7 1.7 0 0 0 1.5-1.1 1.7 1.7 0 0 0-.3-1.9l-.1-.1a2 2 0 1 1 2.8-2.8l.1.1a1.7 1.7 0 0 0 1.9.3H9a1.7 1.7 0 0 0 1-1.5V3a2 2 0 1 1 4 0v.1a1.7 1.7 0 0 0 1 1.5 1.7 1.7 0 0 0 1.9-.3l.1-.1a2 2 0 1 1 2.8 2.8l-.1.1a1.7 1.7 0 0 0-.3 1.9V9a1.7 1.7 0 0 0 1.5 1H21a2 2 0 1 1 0 4h-.1a1.7 1.7 0 0 0-1.5 1z"],
  key: ["M21 2l-9.6 9.6", "M15.5 7.5l3 3L22 7l-3-3", "M11.4 11.4a5 5 0 1 1-7.1 7.1 5 5 0 0 1 7.1-7.1z"],
  user: ["M20 21a8 8 0 1 0-16 0", "M12 13a5 5 0 1 0 0-10 5 5 0 0 0 0 10z"],
  menu: ["M3 6h18", "M3 12h18", "M3 18h18"],
  plus: ["M12 5v14", "M5 12h14"],
  external: ["M15 3h6v6", "M10 14 21 3", "M18 13v6H5V6h6"],
  refresh: ["M21 12a9 9 0 1 1-3-6.7", "M21 3v6h-6"],
  alert: ["M12 9v4", "M12 17h.01", "M10.3 3.9 1.8 18a2 2 0 0 0 1.7 3h17a2 2 0 0 0 1.7-3L13.7 3.9a2 2 0 0 0-3.4 0z"],
  info: ["M12 22a10 10 0 1 0 0-20 10 10 0 0 0 0 20z", "M12 16v-4", "M12 8h.01"],
  compass: ["M12 22a10 10 0 1 0 0-20 10 10 0 0 0 0 20z", "m16.2 7.8-2.9 6.5-6.5 2.9 2.9-6.5z"],
  layers: ["m12 2 9 5-9 5-9-5z", "m3 12 9 5 9-5", "m3 17 9 5 9-5"],
  filter: ["M22 3H2l8 9.5V19l4 2v-8.5z"],
  sort: ["M3 6h12", "M3 12h9", "M3 18h6", "m17 8 3-3 3 3", "M20 5v14"],
  edit: ["M11 4H4v16h16v-7", "M18.5 2.5a2.1 2.1 0 0 1 3 3L12 15l-4 1 1-4z"],
  logout: ["M9 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h4", "m16 17 5-5-5-5", "M21 12H9"],
  lock: ["M5 11h14v10H5z", "M8 11V7a4 4 0 0 1 8 0v4"],
  sparkle: ["m12 3 1.8 5.2L19 10l-5.2 1.8L12 17l-1.8-5.2L5 10l5.2-1.8z", "m19 16 .8 2.2L22 19l-2.2.8L19 22l-.8-2.2L16 19l2.2-.8z"],
  play: ["m6 3 15 9-15 9z"],
  flag: ["M4 22V4", "M4 4h13l-2 4 2 4H4"],
  note: ["M4 3h16v18H4z", "M8 8h8", "M8 12h8", "M8 16h5"],
  calendar: ["M3 5h18v16H3z", "M3 10h18", "M8 3v4", "M16 3v4"],
  link: ["M10 13a5 5 0 0 0 7.5.5l2-2a5 5 0 0 0-7-7l-1.2 1.2", "M14 11a5 5 0 0 0-7.5-.5l-2 2a5 5 0 0 0 7 7l1.2-1.2"],
  building: ["M4 22V4h10v18", "M14 9h6v13", "M8 8h2", "M8 12h2", "M8 16h2", "M17 13h.01", "M17 17h.01"],
  chart: ["M3 3v18h18", "M7 15v3", "M12 10v8", "M17 6v12"],
  users: ["M17 21a5 5 0 0 0-10 0", "M12 12a4 4 0 1 0 0-8 4 4 0 0 0 0 8z", "M23 21a4 4 0 0 0-3-3.9", "M18 4.1a4 4 0 0 1 0 7.8"],
  briefcase: ["M3 7h18v14H3z", "M8 7V4h8v3", "M3 12h18"],
  "more-horizontal": ["M5 12h.01", "M12 12h.01", "M19 12h.01"],
  eye: ["M2 12s3.5-7 10-7 10 7 10 7-3.5 7-10 7-10-7-10-7z", "M12 15a3 3 0 1 0 0-6 3 3 0 0 0 0 6z"],
  "eye-off": ["m3 3 18 18", "M10.6 10.6a3 3 0 0 0 4.2 4.2", "M9.9 4.2A10.5 10.5 0 0 1 12 4c6.5 0 10 8 10 8a18 18 0 0 1-2.1 3.2", "M6.6 6.6A18 18 0 0 0 2 12s3.5 8 10 8a10.5 10.5 0 0 0 5.4-1.5"],
  target: ["M12 22a10 10 0 1 0 0-20 10 10 0 0 0 0 20z", "M12 18a6 6 0 1 0 0-12 6 6 0 0 0 0 12z", "M12 14a2 2 0 1 0 0-4 2 2 0 0 0 0 4z"],
  zap: ["m13 2-9 12h7l-1 8 9-12h-7z"],
  shield: ["M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10z", "m9 12 2 2 4-4"],
  wallet: ["M3 6h18v14H3z", "M3 10h18", "M16 15h.01"],
  wifi: ["M5 12.5a10 10 0 0 1 14 0", "M8.5 16a5.5 5.5 0 0 1 7 0", "M12 19.5h.01", "M2 9a15 15 0 0 1 20 0"],
  folder: ["M3 6h6l2 2h10v12H3z"],
  database: ["M12 3c4.4 0 8 1.3 8 3s-3.6 3-8 3-8-1.3-8-3 3.6-3 8-3z", "M4 6v6c0 1.7 3.6 3 8 3s8-1.3 8-3V6", "M4 12v6c0 1.7 3.6 3 8 3s8-1.3 8-3v-6"],
  "cloud-check": ["M17.5 19a4.5 4.5 0 0 0 .5-9 6 6 0 0 0-11.6-1.5A4.5 4.5 0 0 0 6.5 19z", "m9 14 2 2 4-4"],
  tag: ["M3 12V4h8l10 10-7 7z", "M7.5 8h.01"],
  bolt: ["m13 2-9 12h7l-1 8 9-12h-7z"],
  file: ["M6 2h8l4 4v16H6z", "M14 2v4h4"],
  "arrow-down": ["M12 5v14", "m6 13 6 6 6-6"],
};

export function Icon({ name, size = 18, className = "", strokeWidth = 1.7, ...rest }) {
  const paths = PATHS[name] || PATHS.circle;
  return (
    <svg
      viewBox="0 0 24 24"
      width={size}
      height={size}
      fill="none"
      stroke="currentColor"
      strokeWidth={strokeWidth}
      strokeLinecap="round"
      strokeLinejoin="round"
      className={className ? `icon ${className}` : "icon"}
      aria-hidden="true"
      focusable="false"
      {...rest}
    >
      {paths.map((d, index) => (
        <path key={index} d={d} />
      ))}
    </svg>
  );
}

export function BrandMark({ size = 33 }) {
  return (
    <span className="brand-mark" style={{ width: size, height: size }}>
      <svg viewBox="0 0 24 24" width={size * 0.64} height={size * 0.64} aria-hidden="true">
        <circle cx="12" cy="12" r="8.4" fill="none" stroke="currentColor" strokeWidth="1.2" />
        <path d="M12 3.6v16.8M3.6 12h16.8" stroke="currentColor" strokeWidth="0.7" opacity="0.55" />
        <path d="M12 12 17.4 6.6" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" />
        <circle cx="12" cy="12" r="1.7" fill="currentColor" />
        <circle cx="17.4" cy="6.6" r="1.5" fill="currentColor" />
      </svg>
    </span>
  );
}

export function Brand({ href = "/", subtitle = "Field intelligence" }) {
  return (
    <a className="brand" href={href} aria-label="Lead Atlas home">
      <BrandMark />
      <span className="brand-word">
        <strong>Lead Atlas</strong>
        <span>{subtitle}</span>
      </span>
    </a>
  );
}
