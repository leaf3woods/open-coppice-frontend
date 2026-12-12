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
