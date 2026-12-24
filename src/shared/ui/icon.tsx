const glyphs = {
  search: (
    <>
      <circle cx="10.5" cy="10.5" r="7.5" />
      <path d="m16 16 5 5" />
    </>
  ),
  arrow: <path d="M3.5 12h17m-7-7 7 7-7 7" />,
  diagonal: <path d="M5 19 18.5 5.5M6 5.5h12.5V18" />,
  key: (
    <>
      <circle cx="15.5" cy="8.5" r="6" fill="currentColor" fillOpacity=".12" />
      <path d="m11.25 12.75-9 9M4 20l2 2m1-5 2 2" />
      <circle cx="17" cy="7" r="1.25" fill="currentColor" stroke="none" />
    </>
  ),
  copy: (
    <>
      <rect x="8" y="8" width="13" height="13" rx="3" />
      <path d="M4 15.25A3 3 0 0 1 2.5 12.65V5.5a3 3 0 0 1 3-3h7.15A3 3 0 0 1 15.25 4" />
    </>
  ),
  check: <path d="m4 12.5 5.25 5.25L20 6.5" />,
  plus: <path d="M4 12h16M12 4v16" />,
  close: <path d="m5 5 14 14M19 5 5 19" />,
  more: (
    <>
      <circle cx="5" cy="12" r="1.25" fill="currentColor" stroke="none" />
      <circle cx="12" cy="12" r="1.25" fill="currentColor" stroke="none" />
      <circle cx="19" cy="12" r="1.25" fill="currentColor" stroke="none" />
    </>
  ),
  edit: (
    <>
      <path d="M4 20h4L19.5 8.5a2.1 2.1 0 0 0-3-3L5 17v3Z" />
      <path d="m14 7 3 3" />
    </>
  ),
  trash: (
    <>
      <path d="M4 7h16M9 7V4h6v3M6.5 7l1 13h9l1-13" />
      <path d="M10 11v5M14 11v5" />
    </>
  ),
  group: (
    <>
      <circle cx="9" cy="8" r="3.25" />
      <path d="M3 19.5c0-3 2.6-5 6-5s6 2 6 5" />
      <path d="M16.5 5.5a3.25 3.25 0 0 1 0 5.5" />
      <path d="M17 14.75c2.3.4 4 2.2 4 4.75" />
    </>
  ),
  topics: (
    <>
      <path d="M5.5 4v13.5a2 2 0 0 0 2 2h3M5.5 8h7M5.5 15h7" />
      <circle cx="16" cy="8" r="3" />
      <circle cx="16" cy="15" r="3" />
    </>
  ),
  discussion: (
    <>
      <path d="M5.5 4.5h11A2.5 2.5 0 0 1 19 7v5.5A2.5 2.5 0 0 1 16.5 15H10l-4.5 3.5V15A2.5 2.5 0 0 1 3 12.5V7a2.5 2.5 0 0 1 2.5-2.5Z" />
      <path d="M21 9.5V15a3 3 0 0 1-3 3h-4l-2.5 2" />
      <path d="M7.5 8.5h7M7.5 11.5h4.5" />
    </>
  ),
  article: (
    <>
      <path d="M7 3.5h7.5L19 8v10.5a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2v-13a2 2 0 0 1 2-2Z" />
      <path d="M14.5 3.5V8H19M8.5 11.5h7M8.5 15h7M8.5 18h4" />
    </>
  ),
  skill: (
    <>
      <path d="m12 3.5 8.5 4.3L12 12 3.5 7.8 12 3.5Z" />
      <path d="m3.5 12 8.5 4.3 8.5-4.3M3.5 16.3 12 20.5l8.5-4.2" />
    </>
  ),
  menu: <path d="M4 6.5h16M4 12h16M4 17.5h16" />,
  user: (
    <>
      <circle cx="12" cy="8" r="3.75" />
      <path d="M4.5 20c.5-3.7 3.5-5.75 7.5-5.75s7 2.05 7.5 5.75" />
    </>
  ),
  logout: (
    <>
      <path d="M10 4H5.5A1.5 1.5 0 0 0 4 5.5v13A1.5 1.5 0 0 0 5.5 20H10" />
      <path d="M9.5 12H21m-4-4 4 4-4 4" />
    </>
  ),
  lock: (
    <>
      <rect x="4.5" y="10" width="15" height="10" rx="2.5" />
      <path d="M8 10V7.5a4 4 0 0 1 8 0V10M12 14.25v2" />
    </>
  ),
  clock: (
    <>
      <circle cx="12" cy="12" r="8.5" />
      <path d="M12 7.5V12l3.25 2" />
    </>
  ),
  external: (
    <>
      <path d="M13.5 5H19v5.5M19 5l-8 8" />
      <path d="M18 14v4.5a1.5 1.5 0 0 1-1.5 1.5h-11A1.5 1.5 0 0 1 4 18.5v-11A1.5 1.5 0 0 1 5.5 6H10" />
    </>
  ),
  refresh: (
    <>
      <path d="M20 11a8 8 0 0 0-14.4-4.25L4 8.5M4 4v4.5h4.5" />
      <path d="M4 13a8 8 0 0 0 14.4 4.25L20 15.5M20 20v-4.5h-4.5" />
    </>
  ),
  arrowLeft: <path d="M20.5 12h-17m7-7-7 7 7 7" />,
  branch: (
    <>
      <circle cx="6" cy="5.5" r="2" />
      <circle cx="6" cy="18.5" r="2" />
      <circle cx="18" cy="12" r="2" />
      <path d="M6 7.5v9M8 5.5h4a3 3 0 0 1 3 3v1M8 18.5h4a3 3 0 0 0 3-3v-1" />
    </>
  ),
  workspace: (
    <>
      <path d="M3.5 7.5A2.5 2.5 0 0 1 6 5h4l2 2.5h6A2.5 2.5 0 0 1 20.5 10v7A2.5 2.5 0 0 1 18 19.5H6A2.5 2.5 0 0 1 3.5 17z" />
      <path d="M3.5 10.5h17" />
    </>
  ),
  alert: (
    <>
      <path d="M12 3.5 21.5 20h-19L12 3.5Z" />
      <path d="M12 9v5.25M12 17.25v.2" />
    </>
  ),
  sun: (
    <>
      <circle cx="12" cy="12" r="3.75" />
      <path d="M12 2.75v2M12 19.25v2M2.75 12h2M19.25 12h2M5.45 5.45l1.4 1.4M17.15 17.15l1.4 1.4M18.55 5.45l-1.4 1.4M6.85 17.15l-1.4 1.4" />
    </>
  ),
  moon: <path d="M20.2 14.1A8.5 8.5 0 0 1 9.9 3.8 8.5 8.5 0 1 0 20.2 14.1Z" />,
  system: (
    <>
      <rect x="2.75" y="4.25" width="18.5" height="12.5" rx="2.25" />
      <path d="M8.5 20.25h7M12 16.75v3.5" />
    </>
  ),
}

export type IconName = keyof typeof glyphs

export function Icon({ name, size = 20 }: { name: IconName; size?: number }) {
  return (
    <svg
      className="icon"
      aria-hidden="true"
      viewBox="0 0 24 24"
      width={size}
      height={size}
      fill="none"
      stroke="currentColor"
      strokeWidth="1.9"
      strokeLinecap="round"
      strokeLinejoin="round"
    >
      {glyphs[name]}
    </svg>
  )
}
