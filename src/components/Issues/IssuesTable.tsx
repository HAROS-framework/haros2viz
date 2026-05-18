import { Fragment } from 'react';
import {
  createColumnHelper,
  flexRender,
  getCoreRowModel,
  useReactTable,
} from '@tanstack/react-table';
import type { Issue } from '../../types/layer6';
import SeverityTag from '../SeverityTag';
import IssueCard from './IssueCard';

const columnHelper = createColumnHelper<Issue>();

type Props = {
  issues: Issue[];
  expandedIssueIds: Set<string>;
  onToggleExpand: (issueId: string) => void;
};

export default function IssuesTable({ issues, expandedIssueIds, onToggleExpand }: Props) {
  const columns = [
    columnHelper.display({
      id: 'expand',
      header: '',
      cell: ({ row }) => (
        <button
          type="button"
          className={`expand-toggle ${expandedIssueIds.has(row.id) ? 'open' : ''}`}
          onClick={(event) => {
            event.stopPropagation();
            onToggleExpand(row.id);
          }}
          aria-label={expandedIssueIds.has(row.id) ? 'Collapse issue details' : 'Expand issue details'}
        >
          ▶
        </button>
      ),
    }),
    columnHelper.accessor('severity', {
      header: 'Severity',
      cell: ({ getValue }) => (
        <SeverityTag severity={getValue()} />
      ),
    }),
    columnHelper.accessor('category', {
      header: 'Category',
      cell: ({ getValue }) => <span>{getValue()}</span>,
    }),
    columnHelper.display({
      id: 'scope',
      header: 'Scope',
      cell: ({ row }) => (
        <span>{row.original.execution_configuration_id ?? 'Global'}</span>
      ),
    }),
    columnHelper.accessor('description', {
      header: 'Description',
      cell: ({ getValue }) => <span>{getValue()}</span>,
    }),
    columnHelper.accessor('location', {
      header: 'Location',
      cell: ({ getValue }) => {
        const location = getValue();
        return location ? `${location.file_path}:${location.line_start}` : '—';
      },
    }),
    columnHelper.accessor('analysis_tool', {
      header: 'Tool',
      cell: ({ getValue }) => <span>{getValue()}</span>,
    }),
  ];

  const table = useReactTable({
    data: issues,
    columns,
    getCoreRowModel: getCoreRowModel(),
    getRowId: (row) => row.id,
  });

  return (
    <div className="issues-table-wrapper">
      <table className="issues-table">
        <thead>
          {table.getHeaderGroups().map((headerGroup) => (
            <tr key={headerGroup.id}>
              {headerGroup.headers.map((header) => (
                <th key={header.id} colSpan={header.colSpan}>
                  {header.isPlaceholder
                    ? null
                    : flexRender(header.column.columnDef.header, header.getContext())}
                </th>
              ))}
            </tr>
          ))}
        </thead>
        <tbody>
          {table.getRowModel().rows.map((row) => (
            <Fragment key={row.id}>
              <tr
                className="issue-row"
                onClick={() => onToggleExpand(row.id)}
                role="button"
                tabIndex={0}
                onKeyDown={(event) => {
                  if (event.key === 'Enter' || event.key === ' ') {
                    event.preventDefault();
                    onToggleExpand(row.id);
                  }
                }}
              >
                {row.getVisibleCells().map((cell) => (
                  <td key={cell.id}>{flexRender(cell.column.columnDef.cell, cell.getContext())}</td>
                ))}
              </tr>

              {expandedIssueIds.has(row.id) ? (
                <tr className="issue-detail-row">
                  <td colSpan={row.getVisibleCells().length}>
                    <IssueCard issue={row.original} />
                  </td>
                </tr>
              ) : null}
            </Fragment>
          ))}
        </tbody>
      </table>
    </div>
  );
}
