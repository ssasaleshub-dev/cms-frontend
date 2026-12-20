import { useState } from 'react'
import { Link } from 'react-router'
import { query } from '../api'
import type { Agent, Page } from '../api'
import { Badge, Button, Cell, ErrorMessage, Filters, LinkButton, PageHeader, Pager, Table } from '../components/ui'
import { useDebounced, useLoad } from '../hooks'
import AgentForm from './AgentForm'

export default function Agents() {
  const [search, setSearch] = useState('')
  const [page, setPage] = useState(0)
  const [editing, setEditing] = useState<Agent | 'new'>()
  const q = useDebounced(search)
  const { data, error, reload } = useLoad<Page<Agent>>(`/agents${query({ q, page })}`)

  return (
    <>
      <PageHeader title="Agents">
        <Button onClick={() => setEditing('new')}>Add agent</Button>
      </PageHeader>
      <Filters
        search={search}
        onSearch={(v) => {
          setSearch(v)
          setPage(0)
        }}
        placeholder="Search name, company, email or phone"
      />
      <ErrorMessage>{error}</ErrorMessage>
      <Table
        columns={['Agent', 'Contact', 'Commission rate', 'Status', 'Actions']}
        loading={!data}
        empty={q ? 'No agents match your search.' : 'No agents yet. Add the people who refer students to you.'}
      >
        {(data?.items ?? []).map((a) => (
          <tr key={a.id}>
            <Cell
              main={
                <Link to={`/agents/${a.id}`} className="font-medium text-brand-700 hover:underline">
                  {a.name}
                </Link>
              }
              sub={a.company}
            />
            <Cell main={a.email ?? a.phone} sub={a.email && a.phone} />
            <Cell main={<span className="tabular-nums">{a.commissionRate}%</span>} />
            <Cell main={<Badge status={a.active ? 'ACTIVE' : 'INACTIVE'} />} />
            <Cell
              main={
                <LinkButton aria-label={`Edit ${a.name}`} onClick={() => setEditing(a)}>
                  Edit
                </LinkButton>
              }
            />
          </tr>
        ))}
      </Table>
      {data && <Pager {...data} onPage={setPage} />}
      {editing && (
        <AgentForm
          agent={editing === 'new' ? undefined : editing}
          onClose={() => setEditing(undefined)}
          onSaved={() => {
            setEditing(undefined)
            reload()
          }}
        />
      )}
    </>
  )
}
