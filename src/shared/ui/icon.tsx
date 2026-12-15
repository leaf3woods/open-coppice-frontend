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
