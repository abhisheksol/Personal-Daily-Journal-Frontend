const palettes = {
  Bad: '#acb9cf',
  Okay: '#c2c3a2',
  Good: '#f5bc58',
  Great: '#ddb4ce',
}
export default function MoodFace({ mood }) {
  const happy = mood === 'Good' || mood === 'Great'
  return (
    <svg aria-hidden="true" viewBox="0 0 48 45" className="mood-face">
      <path
        d="M5 28Q1 17 10 10Q13 1 24 5Q35 0 39 10Q48 18 43 29Q44 40 31 40Q19 47 12 39Q3 38 5 28Z"
        fill={palettes[mood] || palettes.Okay}
      />
      <g stroke="#43352b" strokeWidth="2" strokeLinecap="round" fill="none">
        {mood === 'Great' ? (
          <path d="m12 21 4 -3 4 3m8 0 4 -3 4 3" />
        ) : (
          <path d="M17 19v2m13 -2v2" />
        )}
        <path
          d={
            happy
              ? 'M18 28q6 7 13 -1'
              : mood === 'Bad'
                ? 'M19 31q5 -6 11 -1'
                : 'M20 29h9'
          }
        />
      </g>
      <g fill="#ab6c57" opacity=".45">
        <ellipse cx="12" cy="25" rx="3" ry="1.6" />
        <ellipse cx="35" cy="25" rx="3" ry="1.6" />
      </g>
    </svg>
  )
}
