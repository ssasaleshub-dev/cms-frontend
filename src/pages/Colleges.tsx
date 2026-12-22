import { useState } from 'react'
import { api } from '../api'
import type { College, Course } from '../api'
import { ActiveBadge, Button, Card, ErrorMessage, Field, FormModal, LinkButton, PageHeader, SelectField, TextLink } from '../components/ui'
import { useLoad, useSubmit } from '../hooks'

type Dialog =
  | { kind: 'college'; college?: College }
  | { kind: 'course'; college: College; course?: Course }

export default function Colleges() {
  const { data, error, reload } = useLoad<College[]>('/colleges')
  const [dialog, setDialog] = useState<Dialog>()

  return (
    <>
      <PageHeader title="Colleges and courses">
        <Button onClick={() => setDialog({ kind: 'college' })}>+ Add college</Button>
      </PageHeader>
      <ErrorMessage>{error}</ErrorMessage>
      {data?.length === 0 && (
        <p className="text-slate-500">No colleges yet. Add the colleges you send students to, then their courses.</p>
      )}
      <div className="grid gap-4 lg:grid-cols-2">
        {data?.map((c) => (
          <Card
            key={c.id}
            title={c.name}
            action={
              <div className="flex items-center gap-3">
                <ActiveBadge active={c.active} />
                <LinkButton aria-label={`Edit ${c.name}`} onClick={() => setDialog({ kind: 'college', college: c })}>
                  Edit
                </LinkButton>
              </div>
            }
          >
            <p className="text-sm text-slate-600">
              {[c.city, c.contactPerson, c.phone].filter(Boolean).join(', ') || 'No contact details'}
            </p>
            <p className="mt-1 text-sm">
              <TextLink to={`/students?collegeId=${c.id}`}>Admissions</TextLink>
              <span className="text-slate-400"> · </span>
              <TextLink to={`/payments?collegeId=${c.id}`}>Payments</TextLink>
            </p>
            <div className="mt-4">
              <p className="mb-2 text-sm font-medium">Courses</p>
              <ul className="flex flex-wrap gap-2">
                {c.courses.map((course) => (
                  <li key={course.id}>
                    <button
                      type="button"
                      onClick={() => setDialog({ kind: 'course', college: c, course })}
                      className={`rounded-full border px-3 py-1 text-sm hover:bg-slate-50 ${course.active ? 'border-slate-300' : 'border-dashed border-slate-300 text-slate-400 line-through'}`}
                      aria-label={`Edit course ${course.name}`}
                    >
                      {course.name}
                    </button>
                  </li>
                ))}
                <li>
                  <button
                    type="button"
                    onClick={() => setDialog({ kind: 'course', college: c })}
                    className="rounded-full border border-dashed border-brand-600 px-3 py-1 text-sm font-medium text-brand-700 hover:bg-brand-100/40"
                  >
                    + Add course
                  </button>
                </li>
              </ul>
            </div>
          </Card>
        ))}
      </div>
      {dialog && (
        <EditDialog
          dialog={dialog}
          onClose={() => setDialog(undefined)}
          onSaved={() => {
            setDialog(undefined)
            reload()
          }}
        />
      )}
    </>
  )
}

function EditDialog({ dialog, onClose, onSaved }: { dialog: Dialog; onClose: () => void; onSaved: () => void }) {
  const { busy, error, fields, submit } = useSubmit()
  const item = dialog.kind === 'college' ? dialog.college : dialog.course

  function send(data: FormData) {
    const body = { ...Object.fromEntries(data), active: data.get('active') === 'true' }
    if (dialog.kind === 'college') {
      return dialog.college
        ? api(`/colleges/${dialog.college.id}`, { method: 'PUT', body })
        : api('/colleges', { method: 'POST', body })
    }
    return dialog.course
      ? api(`/courses/${dialog.course.id}`, { method: 'PUT', body })
      : api(`/colleges/${dialog.college.id}/courses`, { method: 'POST', body })
  }

  const title =
    dialog.kind === 'college'
      ? dialog.college
        ? `Edit ${dialog.college.name}`
        : 'Add college'
      : dialog.course
        ? `Edit ${dialog.course.name}`
        : `Add a course at ${dialog.college.name}`

  return (
    <FormModal
      title={title}
      busy={busy}
      error={error}
      onClose={onClose}
      onSubmit={async (data) => {
        if (await submit(() => send(data))) onSaved()
      }}
    >
      <Field
        label={dialog.kind === 'college' ? 'College name' : 'Course name'}
        name="name"
        required
        maxLength={160}
        defaultValue={item?.name}
        error={fields.name}
        wide
      />
      {dialog.kind === 'college' && (
        <>
          <Field label="City" name="city" maxLength={80} defaultValue={dialog.college?.city ?? ''} error={fields.city} />
          <Field
            label="Contact person"
            name="contactPerson"
            maxLength={120}
            defaultValue={dialog.college?.contactPerson ?? ''}
            error={fields.contactPerson}
          />
          <Field label="Phone" name="phone" type="tel" maxLength={20} defaultValue={dialog.college?.phone ?? ''} error={fields.phone} />
        </>
      )}
      <SelectField
        label="Status"
        name="active"
        defaultValue={String(item?.active ?? true)}
        hint="Inactive ones are kept for old records but cannot be chosen for new admissions"
      >
        <option value="true">Active</option>
        <option value="false">Inactive</option>
      </SelectField>
    </FormModal>
  )
}
