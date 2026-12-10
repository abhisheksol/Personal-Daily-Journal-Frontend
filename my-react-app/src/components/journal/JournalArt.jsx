export default function JournalArt({ kind = 'book' }) {
  return (
    <svg viewBox="0 0 100 76" fill="none" aria-hidden="true">
      {kind === 'book' ? (
        <g stroke="#493b33" strokeWidth="2" strokeLinejoin="round">
          <path d="m11 28 27 -10 41 9 3 39 -29 6 -40 -8Z" fill="#785758" />
          <path
            d="m12 22 24 -7q10 -2 15 5 17 -8 30 -4l2 44q-14 -4 -31 4 -12 -8 -39 -5Z"
            fill="#fff3cd"
          />
          <path
            d="m51 20 1 44M20 31q15 -5 22 -2m-21 11q13 -5 22 -2m15 -10 16 -4m-16 12 16 -4"
            stroke="#aa8d79"
          />
          <path d="m61 48 4 -13L86 4l7 5 -23 32Z" fill="#df9645" />
          <path d="m61 48 4 -13 5 6Z" fill="#423c35" />
        </g>
      ) : kind === 'sprout' ? (
        <g>
          <ellipse cx="49" cy="64" rx="31" ry="5" fill="#a0a481" />
          <path d="M50 62Q46 43 55 22" stroke="#385344" strokeWidth="4" />
          <path d="M51 40Q23 43 19 21q25 -4 32 19" fill="#638358" />
          <path d="M52 32q1 -24 28 -24 -4 25 -28 24" fill="#395746" />
          <path d="M48 52q12 -17 27 -11 -5 13 -27 11" fill="#76905d" />
        </g>
      ) : (
        <g>
          <g stroke="#ad702d" strokeWidth="2.5" strokeLinecap="round">
            {Array.from({ length: 10 }, (_, i) => (
              <path key={i} d="M48 6v7" transform={`rotate(${i * 36} 48 36)`} />
            ))}
          </g>
          <circle cx="48" cy="36" r="19" fill="#e99739" />
          <g fill="#4c3724">
            <circle cx="42" cy="33" r="2" />
            <circle cx="53" cy="33" r="2" />
          </g>
          <path d="M44 39q4 5 8 -1" stroke="#4c3724" strokeWidth="2" />
          <path
            d="M46 64q6 -6 12 -5 5 -10 18 -8 4 -4 10 4 8 0 11 9Z"
            fill="#f8edca"
          />
        </g>
      )}
    </svg>
  )
}
