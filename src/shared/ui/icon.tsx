const paths = {
  search: 'M17 10.5a6.5 6.5 0 1 1-13 0 6.5 6.5 0 0 1 13 0ZM15.5 15.5 21 21',
  arrow: 'M4 12h16m-6-6 6 6-6 6',
  diagonal: 'M5 19 19 5M7 5h12v12',
  articles:
    'M12 6c-2.4-2-6.4-2-10-1v14c3.6-1 7.6-1 10 1 2.4-2 6.4-2 10-1V5c-3.6-1-7.6-1-10 1Zm0 0v14',
  discussions:
    'M13 16H9l-5 4v-5a3 3 0 0 1-2-3V6a3 3 0 0 1 3-3h9a3 3 0 0 1 3 3v2M13 9h7a2 2 0 0 1 2 2v10l-4-3h-5a2 2 0 0 1-2-2v-5a2 2 0 0 1 2-2Z',
  skills: 'm12 2 10 5-10 5L2 7l10-5Zm-10 10 10 5 10-5M2 17l10 5 10-5',
  team: 'M14 8a4 4 0 1 1-8 0 4 4 0 0 1 8 0ZM2 20a8 6 0 0 1 16 0M17 4a4 4 0 0 1 0 8m2 3a6 6 0 0 1 3 5',
  key: 'M14 14a6 6 0 1 0-4-4l-8 8v4h4v-3h3v-3h3l2-2Zm2-8 1 1',
  copy: 'M10 8h9a2 2 0 0 1 2 2v10a2 2 0 0 1-2 2h-9a2 2 0 0 1-2-2V10a2 2 0 0 1 2-2Zm6-4V3a1 1 0 0 0-1-1H5a2 2 0 0 0-2 2v10a1 1 0 0 0 1 1h1',
  check: 'm4 12 5 5L20 6',
  plus: 'M5 12h14M12 5v14',
  close: 'M5 5l14 14M19 5 5 19',
  topics: 'M4 4h7v7H4zM15 4h5v5h-5zM4 15h5v5H4zM13 13h7v7h-7z',
}

export type IconName = keyof typeof paths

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
      strokeWidth="1.65"
      strokeLinecap="round"
      strokeLinejoin="round"
    >
      <path d={paths[name]} />
    </svg>
  )
}
