import { useId } from 'react'

// A small cast of seed-shaped travellers shares the same illustrated landscape.
export function Traveller({
  x,
  y,
  size = 1,
  coat = '#eba349',
  hanging = false,
  className = '',
}) {
  return (
    <g transform={`translate(${x} ${y}) scale(${size})`}>
      <g className={className}>
        <g fill="none" stroke="#332d24" strokeWidth="4" strokeLinecap="round">
          <path d="M-9 -4 Q-10 5 -17 9 l-6 0 M7 -5 Q12 1 13 7 l7 0" />
          <path
            d={
              hanging
                ? 'M-15 -27 Q-23 -38 -20 -48 M14 -28 Q21 -38 19 -48'
                : 'M-16 -28 Q-24 -26 -29 -33 M13 -28 Q20 -22 28 -28'
            }
          />
        </g>
        <path
          d="M-18 -18 Q-19 -41 -6 -46 Q4 -51 14 -36 Q24 -17 16 -7 Q2 2 -13 -5 Q-18 -8 -18 -18Z"
          fill={coat}
          stroke="#3e382a"
          strokeWidth="1.6"
        />
        <path
          d="M-11 -37 Q-1 -46 9 -37 L11 -29 Q1 -22 -10 -28Z"
          fill="#fff1d2"
        />
        <g className="blink" fill="#322d24">
          <ellipse cx="-4" cy="-33" rx="1.6" ry="2.2" />
          <ellipse cx="4" cy="-34" rx="1.6" ry="2.2" />
        </g>
        <path
          d="M-2 -29 q2 2 5 -1"
          fill="none"
          stroke="#493f2a"
          strokeWidth="1.4"
        />
        <path
          d="M-12 -41 Q-9 -52 -1 -52 Q5 -51 8 -43 Q-2 -46 -12 -40Z"
          fill="#344b3d"
        />
        <path
          d="M-14 -23 Q-2 -18 14 -25 L15 -20 Q7 -16 1 -17 L-8 -9 L-12 -12 L-6 -18Z"
          fill="#506b53"
        />
      </g>
    </g>
  )
}

export function Landscape({ night = false }) {
  const id = useId().replaceAll(':', '')
  return (
    <g>
      <defs>
        <pattern id={id} patternUnits="userSpaceOnUse" width="13" height="11">
          <circle cx="1" cy="2" r=".8" fill="#473c2b" opacity=".14" />
          <circle cx="8" cy="9" r=".6" fill="#fff5d7" opacity=".18" />
        </pattern>
      </defs>
      <rect
        width="480"
        height="220"
        fill={night ? '#596c61' : 'var(--scene-sky,#ebc88c)'}
      />
      <circle cx="355" cy="57" r="39" fill="#f8dda1" />
      <circle
        cx="355"
        cy="57"
        r="46"
        fill="none"
        stroke="#fff2b3"
        opacity=".42"
      />
      <g fill={night ? '#87927e' : '#fff0c9'}>
        <path d="M16 53q8 -8 16 -5 7 -15 24 -8 9 -6 16 2 13 -1 22 11Z" />
        <path d="M222 32q9 -9 16 -5 8 -11 19 -7 4 -3 12 5 9 0 16 7Z" />
      </g>
      <path
        d="M0 135Q68 96 118 112T221 99Q298 48 354 97T480 76V220H0"
        fill="#9eac87"
      />
      <path
        d="M0 149Q69 105 141 140T289 122Q349 89 405 107T480 102V220H0"
        fill="#788e70"
      />
      <path
        d="M0 157Q77 135 152 153T313 145Q391 109 480 128V220H0"
        fill="#596f50"
      />
      <path
        d="M0 176Q81 146 171 169T336 162Q415 131 480 152V220H0"
        fill="#c4be84"
      />
      <path
        d="M0 181Q72 159 161 182T334 174Q413 150 480 169V220H0"
        fill="#91a078"
      />
      <path
        d="M0 215Q91 178 175 198T344 192Q421 172 480 186V220H0"
        fill="#405b47"
      />
      {[9, 24, 39, 428, 446, 465].map((x, i) => (
        <g
          key={x}
          transform={`translate(${x},${149 + (i % 3) * 7}) scale(${0.65 + (i % 3) * 0.22})`}
        >
          <path d="M0 0v-53" stroke="#3d5041" strokeWidth="3" />
          <path
            d="m0 -65 -10 27h5l-10 20h7L-20 -4h39L8 -18h7L5 -38h5Z"
            fill={i % 2 ? '#344e40' : '#4c6650'}
          />
        </g>
      ))}
      <rect width="480" height="220" fill={`url(#${id})`} />
    </g>
  )
}
function Star({ x, y }) {
  return (
    <path
      transform={`translate(${x} ${y})`}
      className="star-shine"
      fill="#fff5b1"
      stroke="#ab712f"
      d="m0 -13 4 9 10 1 -8 6 2 10 -8 -5 -8 5 2 -10 -8 -6 10 -1Z"
    />
  )
}

export function Discipline() {
  return (
    <>
      <Landscape night />
      <path
        d="M64 0h30l120 186H75ZM265 0h18l114 187h-94Z"
        fill="#fbe6a5"
        opacity=".12"
      />
      <g stroke="#3b3028" strokeWidth="6" strokeLinecap="round">
        <path d="M87 186V77Q87 70 95 70h292q7 0 7 8v105" fill="none" />
        <path d="M84 185h11m292 0h14" />
      </g>
      <Traveller x={148} y={118} coat="#d4aaca" hanging className="let-go" />
      <Traveller x={241} y={118} coat="#e99a45" hanging className="tire" />
      <Traveller x={333} y={118} coat="#a3b597" hanging className="hold" />
      {['Motivation', 'Intensity', 'Discipline'].map((v, i) => (
        <text
          key={v}
          x={148 + i * 92}
          y="204"
          textAnchor="middle"
          fill="#fff9df"
          fontSize="12"
          fontWeight="700"
        >
          {v}
        </text>
      ))}
    </>
  )
}
export function Staircase() {
  return (
    <>
      <Landscape />
      <path
        d="M91 177h45v-19h45v-19h45v-19h45v-19h45V82h52v105H91Z"
        fill="#c6986e"
        stroke="#765b43"
        strokeWidth="2"
      />
      <path
        d="M91 174h45v-19h45v-19h45v-19h45V98h45V79h52"
        fill="none"
        stroke="#fff1c7"
        strokeWidth="5"
      />
      <Traveller x={109} y={167} size={0.76} className="climb" />
      <Star x={342} y={48} />
    </>
  )
}
export function Paths() {
  return (
    <>
      <Landscape />
      <path
        d="M218 220Q263 163 213 141T113 112"
        fill="none"
        stroke="#aaa39a"
        strokeWidth="18"
      />
      <path
        d="M218 220Q241 160 292 140T366 111"
        fill="none"
        stroke="#f7d68c"
        strokeWidth="17"
      />
      <path
        d="M227 164v-42m-17 6h34l9 -6 -9 -6h-34Z"
        fill="#835e40"
        stroke="#5c4835"
        strokeWidth="2"
      />
      <Traveller x={222} y={188} size={0.85} className="choose" />
      <Star x={368} y={97} />
    </>
  )
}
export function Hourglass() {
  return (
    <>
      <Landscape night />
      <g transform="translate(235 119)">
        <path
          d="M-39 -59Q-39 -25 -7 -3q5 4 0 8 -32 18 -32 53h78Q39 24 7 5q-5 -4 0 -8 32 -19 32 -56Z"
          fill="#dfedda"
          fillOpacity=".76"
          stroke="#e1d7b6"
          strokeWidth="4"
        />
        <path
          className="upper-sand"
          d="M-30 -42h60Q23 -19 0 -6q-20 -12 -30 -36"
          fill="#e89b3e"
        />
        <path
          className="sandfall"
          d="M0 -5v46"
          stroke="#df9739"
          strokeWidth="3"
          strokeDasharray="3 3"
        />
        <path
          className="lower-sand"
          d="M-34 53Q-19 50 0 31q23 19 34 22Z"
          fill="#db923a"
        />
        <path
          d="M-44 -61h88m-88 122h88"
          stroke="#4d3c2b"
          strokeWidth="9"
          strokeLinecap="round"
        />
      </g>
      <Traveller x={317} y={179} size={0.62} />
    </>
  )
}
export function Tree() {
  return (
    <>
      <Landscape />
      <ellipse cx="241" cy="172" rx="55" ry="7" fill="#6a7253" />
      <g className="tree-grow">
        <path
          d="M239 173q4 -44 -4 -96m6 60 -23 -23m21 8 28 -27"
          fill="none"
          stroke="#77503b"
          strokeWidth="9"
          strokeLinecap="round"
        />
        <g fill="#456749">
          <circle cx="218" cy="94" r="25" />
          <circle cx="258" cy="82" r="30" />
          <circle cx="231" cy="63" r="31" />
        </g>
        <g fill="#739063">
          <circle cx="208" cy="75" r="18" />
          <circle cx="237" cy="52" r="21" />
        </g>
        <g fill="#e7ae55">
          <circle cx="224" cy="83" r="4" />
          <circle cx="248" cy="61" r="5" />
          <circle cx="268" cy="88" r="4" />
        </g>
      </g>
      <Traveller x={176} y={180} size={0.68} />
    </>
  )
}
export function Promises() {
  return (
    <>
      <Landscape />
      <g className="carry">
        <Traveller x={198} y={167} size={0.98} />
        <path
          d="M171 127q28 -14 61 -8"
          fill="none"
          stroke="#634833"
          strokeWidth="4"
        />
        {[168, 230].map((x, i) => (
          <g key={x} className={i ? 'balance-right' : 'balance-left'}>
            <path d={`M${x} 122v23`} stroke="#5c4e3b" strokeWidth="2" />
            <rect
              x={x - 10}
              y="142"
              width="20"
              height="20"
              rx="5"
              fill={i ? '#c7a6bf' : '#e5a045'}
            />
          </g>
        ))}
      </g>
    </>
  )
}
export function Future() {
  return (
    <>
      <Landscape />
      <ellipse cx="323" cy="135" rx="48" ry="64" fill="#ffe3a4" opacity=".45" />
      <Traveller x={321} y={162} size={1.23} coat="#f2cb86" className="hold" />
      <Traveller
        x={141}
        y={179}
        size={0.78}
        coat="#bfa4c5"
        className="approach"
      />
      <path
        d="M162 181q70 -25 138 -16"
        fill="none"
        stroke="#f8d992"
        strokeWidth="3"
        strokeDasharray="4 6"
      />
    </>
  )
}
