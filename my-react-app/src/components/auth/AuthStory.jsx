import { useId } from 'react'
import './auth-story.css'
export default function AuthStory() {
  const id = useId()
  return <div className="auth-story" aria-hidden="true"><svg viewBox="0 0 560 410" fill="none">
    <defs><radialGradient id={id}><stop stopColor="#e9bb73" stopOpacity=".23"/><stop offset="1" stopColor="#e9bb73" stopOpacity="0"/></radialGradient></defs>
    <ellipse cx="280" cy="220" rx="245" ry="175" fill={`url(#${id})`}/>
    <circle cx="280" cy="190" r="145" stroke="#b9caab" strokeOpacity=".12"/><circle cx="280" cy="190" r="116" stroke="#b9caab" strokeOpacity=".08"/>
    <ellipse cx="280" cy="342" rx="175" ry="15" fill="#111e17" opacity=".4"/>
    <g className="story-book"><path d="M112 269Q190 236 280 267Q370 236 448 269L434 329Q359 301 280 331Q200 301 126 329Z" fill="#bb985f"/><path d="M115 259Q193 225 280 257L280 318Q205 287 125 316Z" fill="#f5edda"/><path d="M280 257Q367 225 445 259L435 316Q355 287 280 318Z" fill="#dfd8be"/><path d="M280 257V318" stroke="#9e9f82" strokeWidth="2"/>
      <g className="story-ink" stroke="#78917b" strokeWidth="3" strokeLinecap="round"><path pathLength="1" d="M145 264Q201 249 249 269M142 277Q195 263 247 281M140 289Q182 280 215 291"/><path pathLength="1" d="M312 269Q362 252 410 265M312 281Q361 268 416 278M312 293Q344 284 380 288"/></g>
      <path className="story-cover" d="M280 257Q193 225 115 259L125 316Q205 287 280 318Z" fill="#45634e" stroke="#b1bd94" strokeWidth="2"/>
      <path d="M284 318L292 349L301 338L309 342L303 312" fill="#e8ae58"/>
    </g>
    <g className="story-plant"><path d="M281 256Q276 200 291 141" stroke="#b4c69e" strokeWidth="4" strokeLinecap="round"/><path d="M281 216Q244 217 240 187Q271 181 281 216Z" fill="#8ba784"/><path d="M283 194Q321 193 325 164Q295 160 283 194Z" fill="#b5c999"/><path d="M289 165Q264 156 269 132Q293 135 289 165Z" fill="#d1d6a2"/></g>
    <g className="story-symbols" stroke="#d9bb80" strokeWidth="2"><g className="story-star"><path d="M389 138L395 152L410 157L395 162L389 177L383 162L368 157L383 152Z"/></g><g className="story-steps"><path d="M163 195V179H179V163H195V147H211"/><path d="M203 147H211V155"/></g><circle cx="354" cy="94" r="4" fill="#d9bb80"/><circle cx="205" cy="110" r="3" fill="#d9bb80"/></g>
    <g className="story-dust" fill="#e7cb94"><circle cx="133" cy="152" r="2"/><circle cx="430" cy="207" r="2"/><circle cx="337" cy="128" r="2"/><circle cx="226" cy="215" r="1.5"/></g>
  </svg><span className="story-caption">ONE PAGE. A LITTLE GROWTH. EVERY DAY.</span></div>
}
