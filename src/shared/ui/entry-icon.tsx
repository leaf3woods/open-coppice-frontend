const skillLayer =
  'm4 11 14.4-7.4a3.5 3.5 0 0 1 3.2 0L36 11a1.8 1.8 0 0 1 0 3.2l-14.4 7.4a3.5 3.5 0 0 1-3.2 0L4 14.2A1.8 1.8 0 0 1 4 11Z'

const artwork = {
  discussions: (
    <>
      <path
        fill="#95bcd0"
        d="M38 23c0-6.5-5.5-11.5-13-11.5s-13 5-13 11.5 5.5 11.5 13 11.5c1.9 0 3.5-.3 5.1-.9l5.4 2.2a.8.8 0 0 0 1.1-.9l-1.3-4.8A10.5 10.5 0 0 0 38 23Z"
      />
      <g className="entry-front">
        <path
          fill="#386586"
          d="M2 16.5C2 9.4 8.1 4 16 4s14 5.4 14 12.5S23.9 29 16 29c-1.9 0-3.8-.3-5.5-.9l-6 2.5a.8.8 0 0 1-1.1-.9l1.5-5.5A11.7 11.7 0 0 1 2 16.5Z"
        />
        <g fill="white">
          <circle cx="10" cy="16.5" r="1.65" />
          <circle cx="16" cy="16.5" r="1.65" />
          <circle cx="22" cy="16.5" r="1.65" />
        </g>
      </g>
    </>
  ),
  articles: (
    <>
      <path
        fill="#164d40"
        d="M2 11a2 2 0 0 1 2-2h32a2 2 0 0 1 2 2v19a2 2 0 0 1-2 2c-7 0-11.5 1.2-16 3-4.5-1.8-9-3-16-3a2 2 0 0 1-2-2Z"
      />
      <g className="entry-front">
        <path
          fill="#84b694"
          d="M5.5 6.5A1.5 1.5 0 0 1 7 5c5 0 9.2 1.6 13 4.3V32c-3.8-2.7-8-4.3-13-4.3a1.5 1.5 0 0 1-1.5-1.5Z"
        />
        <path
          fill="#418467"
          d="M34.5 6.5A1.5 1.5 0 0 0 33 5c-5 0-9.2 1.6-13 4.3V32c3.8-2.7 8-4.3 13-4.3a1.5 1.5 0 0 0 1.5-1.5Z"
        />
        <path
          fill="#ffda8d"
          d="M26 6.1c1.5-.5 3.1-.8 5-1v12l-2.5-1.6-2.5 2.6Z"
        />
      </g>
    </>
  ),
  skills: (
    <>
      <path fill="#985623" transform="translate(0 14)" d={skillLayer} />
      <path fill="#ce833b" transform="translate(0 7)" d={skillLayer} />
      <g className="entry-front">
        <path fill="#f0b658" d={skillLayer} />
        <path
          fill="#fff9e9"
          d="M20 6.8c1.3 3.5 3.6 4.7 8.5 5.8-4.9 1.1-7.2 2.3-8.5 5.8-1.3-3.5-3.6-4.7-8.5-5.8 4.9-1.1 7.2-2.3 8.5-5.8Z"
        />
      </g>
    </>
  ),
  team: (
    <>
      <g fill="#8db59a">
        <circle cx="29" cy="12" r="6" />
        <path d="M18 29c0-5.2 4.6-9 10.5-9S38 23.8 38 29a3 3 0 0 1-3 3H21a3 3 0 0 1-3-3Z" />
      </g>
      <g fill="#286653">
        <circle cx="14.5" cy="11.5" r="7.5" />
        <path d="M2 31.5C2 25.4 7.5 21 14.5 21S27 25.4 27 31.5a3 3 0 0 1-3 3H5a3 3 0 0 1-3-3Z" />
      </g>
    </>
  ),
}

export type EntryIconName = keyof typeof artwork

export function EntryIcon({ name }: { name: EntryIconName }) {
  return (
    <svg
      className="entry-icon"
      aria-hidden="true"
      width="36"
      height="36"
      viewBox="0 0 40 40"
    >
      {artwork[name]}
    </svg>
  )
}
