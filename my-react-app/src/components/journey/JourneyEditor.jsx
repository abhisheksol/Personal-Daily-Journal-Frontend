import { useRef, useState } from 'react'
import Dialog from '../ui/Dialog'
import { useGrowth } from '../../context/GrowthContext'
import { growthApi } from '../../api/growthApi'
import { getApiError } from '../../api/axiosClient'
import { useToast } from '../ui/Toast'
import { fromIST, instant, istInput } from '../../utils/taskTime'

const names = {
  ambitions: 'ambition',
  goals: 'goal',
  taskGroups: 'task group',
  tasks: 'task',
  images: 'image',
}
export default function JourneyEditor({ action, close, saved }) {
  const { kind, record, parent = {}, remove } = action
  const { ambitions, goals, taskGroups, status, refresh } = useGrowth()
  const toast = useToast()
  const [busy, setBusy] = useState(false)
  const lock = useRef(false)
  const [error, setError] = useState('')
  const [goal, setGoal] = useState(String(record?.goal ?? parent.goal ?? ''))
  const [initialDeadline] = useState(() => {
    if (!record) return istInput(Date.now() + 3600000)
    if (!record.deadline) return ''
    const timestamp = instant(record.deadline)
    return Number.isFinite(timestamp) ? istInput(timestamp) : record.deadline + 'T00:00'
  })
  const [numeric, setNumeric] = useState(false)
  const title = (remove ? 'Delete ' : record ? 'Edit ' : 'Add ') + names[kind]
  const groups = taskGroups.filter((group) => String(group.goal) === goal)
  const dependencies = {
    goals: ['ambitions'],
    taskGroups: ['goals', 'taskGroups'],
    tasks: ['goals', 'taskGroups'],
  }
  const waiting = remove
    ? []
    : (dependencies[kind] || []).filter((key) => status[key] !== 'ready')
  async function submit(event) {
    event.preventDefault()
    if (lock.current || waiting.length) return
    const fields = new FormData(event.currentTarget)
    const value = (name) => String(fields.get(name) ?? '').trim()
    let payload
    if (!remove) {
      if (kind !== 'images' && !value('title'))
        return setError('Enter a title.')
      switch (kind) {
        case 'ambitions':
          payload = {
            title: value('title'),
            description: value('description'),
            motivation: value('motivation'),
            status: value('status'),
            reminder_enabled: fields.has('reminder_enabled'),
            achivement_date: value('achivement_date') || null,
          }
          break
        case 'goals':
          if (!fields.getAll('ambition').length)
            return setError('Choose at least one ambition.')
          if (
            numeric &&
            Number(value('target_value')) === Number(value('initial_value'))
          )
            return setError('Choose a target different from the initial value.')
          payload = {
            title: value('title'),
            description: value('description'),
            ambition: fields.getAll('ambition'),
            progress_type: numeric ? 'NUMERIC' : 'TASK_BASED',
            initial_value: numeric ? value('initial_value') : null,
            current_value: numeric ? value('current_value') : null,
            target_value: numeric ? value('target_value') : null,
            unit: value('unit'),
            completion_date: null,
          }
          break
        case 'taskGroups':
          payload = {
            title: value('title'),
            description: value('description'),
            goal,
            position: groups.reduce(
              (n, item) => Math.max(n, item.position + 1),
              0,
            ),
          }
          break
        case 'tasks': {
          const input = value('deadline')
          const changed = !record || input !== initialDeadline
          const deadline = input ? fromIST(...input.split('T')) : null
          if (changed && deadline && Date.parse(deadline) <= Date.now())
            return setError('Choose a deadline in the future in India Standard Time.')
          payload = {
            title: value('title'),
            goal,
            task_group: value('task_group') || null,
            ...(changed ? { deadline } : {}),
            estimated_time: value('estimated_time') || null,
          }
          if (!record)
            Object.assign(payload, {
              original_deadline: payload.deadline,
              completion_date: null,
            })
          break
        }
        case 'images':
          payload = record
            ? { caption: value('caption') }
            : {
                ambition: parent.ambition,
                image_url: value('image_url'),
                caption: value('caption'),
                is_cover_image: parent.first,
              }
          break
      }
    }
    lock.current = true
    setBusy(true)
    setError('')
    try {
      let result
      if (remove) await growthApi[kind].remove(record.id)
      else if (record) result = await growthApi[kind].patch(record.id, payload)
      else result = await growthApi[kind].create(payload)
      if (kind === 'ambitions' && !record && value('image_url')) {
        try {
          await growthApi.images.create({
            ambition: result.id,
            image_url: value('image_url'),
            caption: value('caption'),
            is_cover_image: true,
          })
        } catch {
          toast('Ambition saved. Open its images to retry the upload.', 'error')
        }
      }
      await refresh(
        remove && ['ambitions', 'taskGroups'].includes(kind)
          ? undefined
          : kind === 'images'
            ? 'ambitions'
            : kind,
      )
      toast(remove ? 'Deleted.' : 'Changes saved.')
      saved(result)
    } catch (err) {
      setError(
        getApiError(err, 'Could not save your changes. Please try again.'),
      )
    } finally {
      lock.current = false
      setBusy(false)
    }
  }
  return (
    <Dialog title={title} busy={busy} onClose={close}>
      <form className="journey-form" onSubmit={submit}>
        {remove ? (
          <p>
            Delete “{record.title || record.caption || 'this image'}”?{' '}
            {kind === 'taskGroups' && 'Its tasks will also be deleted.'} This
            action is permanent.
          </p>
        ) : (
          <>
            {kind !== 'images' && (
              <label>
                Title
                <input
                  name="title"
                  required
                  maxLength={255}
                  defaultValue={record?.title}
                />
              </label>
            )}
            {['ambitions', 'goals', 'taskGroups'].includes(kind) && (
              <label>
                Description
                <textarea
                  required
                  name="description"
                  defaultValue={record?.description}
                />
              </label>
            )}
            {kind === 'ambitions' && (
              <>
                <label>
                  Motivation
                  <textarea
                    required
                    name="motivation"
                    defaultValue={record?.motivation}
                  />
                </label>
                <label>
                  Status
                  <select
                    name="status"
                    defaultValue={record?.status || 'PENDING'}
                  >
                    {[
                      'PENDING',
                      'IN_PROGRESS',
                      'COMPLETED',
                      'CANCELLED',
                      'PROCESSING',
                    ].map((s) => (
                      <option key={s} value={s}>
                        {s.toLowerCase().replace('_', ' ')}
                      </option>
                    ))}
                  </select>
                </label>
                <label>
                  Hoped-for date
                  <input
                    type="date"
                    name="achivement_date"
                    defaultValue={record?.achivement_date}
                  />
                </label>
                <label className="choice">
                  <input
                    type="checkbox"
                    name="reminder_enabled"
                    defaultChecked={record?.reminder_enabled}
                  />
                  Enable reminders
                </label>
              </>
            )}
            {(kind === 'images' || (kind === 'ambitions' && !record)) && (
              <>
                {!record && (
                  <label>
                    Image URL{kind === 'ambitions' && ' (optional)'}
                    <input
                      type="url"
                      pattern="https?://.+"
                      name="image_url"
                      maxLength={500}
                      required={kind === 'images'}
                    />
                  </label>
                )}
                <label>
                  Image caption
                  <input
                    name="caption"
                    maxLength={255}
                    defaultValue={record?.caption}
                  />
                </label>
              </>
            )}
            {kind === 'goals' && (
              <>
                <fieldset>
                  <legend>Connected ambitions</legend>
                  {ambitions.map((a) => (
                    <label className="choice" key={a.id}>
                      <input
                        type="checkbox"
                        name="ambition"
                        value={a.id}
                        defaultChecked={
                          String(a.id) === String(parent.ambition)
                        }
                      />
                      {a.title}
                    </label>
                  ))}
                </fieldset>
                <label>
                  Measure progress by
                  <select
                    onChange={(e) => setNumeric(e.target.value === 'NUMERIC')}
                  >
                    <option value="TASK_BASED">Completed tasks</option>
                    <option value="NUMERIC">Numeric target</option>
                  </select>
                </label>
                {numeric && (
                  <div className="field-pair">
                    {['initial_value', 'current_value', 'target_value'].map(
                      (name) => (
                        <label key={name}>
                          {name.replace('_', ' ')}
                          <input
                            required
                            type="number"
                            step=".01"
                            name={name}
                          />
                        </label>
                      ),
                    )}
                    <label>
                      Unit
                      <input name="unit" maxLength={50} />
                    </label>
                  </div>
                )}
              </>
            )}
            {['tasks', 'taskGroups'].includes(kind) && (
              <label>
                Goal
                <select
                  aria-label="Goal"
                  required
                  value={goal}
                  onChange={(e) => setGoal(e.target.value)}
                >
                  <option value="">Choose a goal</option>
                  {goals.map((g) => (
                    <option key={g.id} value={g.id}>
                      {g.title}
                    </option>
                  ))}
                </select>
              </label>
            )}
            {kind === 'tasks' && (
              <>
                <label>
                  Task group
                  <select
                    aria-label="Task group"
                    key={goal}
                    name="task_group"
                    defaultValue={record?.task_group ?? parent.group ?? ''}
                  >
                    <option value="">Directly under goal</option>
                    {groups.map((g) => (
                      <option key={g.id} value={g.id}>
                        {g.title}
                      </option>
                    ))}
                  </select>
                </label>
                <label>
                  Deadline (IST, UTC+05:30)
                  <input
                    type="datetime-local"
                    name="deadline"
                    defaultValue={initialDeadline}
                  />
                </label>
                <label>
                  Estimated duration (hours:minutes:seconds)
                  <input
                    name="estimated_time"
                    placeholder="01:00:00"
                    pattern="([0-9]+ )?[0-9]+:[0-5][0-9]:[0-5][0-9](\.[0-9]+)?"
                    defaultValue={record?.estimated_time ?? '01:00:00'}
                  />
                </label>
              </>
            )}
          </>
        )}
        {waiting.map((key) => (
          <div key={key} role="status">
            {status[key] === 'error' ? (
              <>
                <p>
                  Could not load {key === 'taskGroups' ? 'task groups' : key}{' '}
                  for this form.
                </p>
                <button
                  type="button"
                  className="button button-secondary"
                  onClick={() => refresh(key)}
                >
                  Retry
                </button>
              </>
            ) : (
              'Loading form options...'
            )}
          </div>
        ))}
        {error && (
          <p role="alert" className="form-error">
            {error}
          </p>
        )}
        <footer>
          <button
            type="button"
            className="button button-secondary"
            disabled={busy}
            onClick={close}
          >
            Cancel
          </button>
          <button
            className={'button button-' + (remove ? 'danger' : 'primary')}
            disabled={busy || waiting.length > 0}
          >
            {busy ? 'Saving…' : remove ? 'Delete' : 'Save'}
          </button>
        </footer>
      </form>
    </Dialog>
  )
}
