import { useEffect, useState } from 'react'
import { PenLine } from 'lucide-react'
export default function AIWritingLoader({ onCancel }) {
  const [elapsed, setElapsed] = useState(0)
  useEffect(() => { const timer = setInterval(() => setElapsed(n => n + 1), 1000); return () => clearInterval(timer) }, [])
  return <div className="ai-writing-loader"><div className="ink-loading" aria-hidden="true"><PenLine/><i/><i/><i/></div><p role="status">{elapsed >= 12 ? 'Taking a little longer than usual. You can keep writing.' : elapsed >= 6 ? 'Keeping your story, improving its clarity…' : elapsed >= 3 ? 'Refining your words…' : 'Polishing your thoughts…'}</p><button type="button" onClick={onCancel}>Cancel</button></div>
}
