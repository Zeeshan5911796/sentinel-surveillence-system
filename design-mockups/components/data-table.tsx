/**
 * DataTable — light wrapper around shadcn Table with consistent spacing + header styling.
 *
 * Usage:
 * ```tsx
 * <DataTable
 *   columns={[
 *     { key: 'type',       label: 'Type',        width: 150 },
 *     { key: 'confidence', label: 'Confidence',  width: 120 },
 *     { key: 'timestamp',  label: 'Detected at'            },
 *     { key: 'email',      label: 'Email'                  },
 *     { key: 'actions',    label: '',            align: 'right' },
 *   ]}
 *   data={events}
 *   renderRow={(row) => <EventRow key={row.id} {...row} />}
 *   emptyState={<EmptyEvents />}
 *   loading={false}
 * />
 * ```
 *
 * The component does NOT own pagination — pass paginated data in.
 * Sort state is also external; pass sortKey/sortDir and an onSort handler.
 */

import React, { ReactNode } from 'react';
import {
  Table,
  TableBody,
  TableHead,
  TableHeader,
  TableRow,
} from '@/components/ui/table';
import { Skeleton } from '@/components/ui/skeleton';

// ── Types ───────────────────────────────────────────────────────

export interface DataTableColumn {
  key: string;
  label: string;
  width?: number;
  align?: 'left' | 'center' | 'right';
  /** If true, show a sort indicator and call onSort when clicked */
  sortable?: boolean;
}

interface DataTableProps<TRow> {
  columns: DataTableColumn[];
  data: TRow[];
  renderRow: (row: TRow, index: number) => ReactNode;
  emptyState?: ReactNode;
  loading?: boolean;
  loadingRows?: number;
  /** Currently sorted column key */
  sortKey?: string;
  /** Sort direction */
  sortDir?: 'asc' | 'desc';
  onSort?: (key: string) => void;
  /** Extra style for the outer container */
  style?: React.CSSProperties;
}

// ── Component ───────────────────────────────────────────────────

export function DataTable<TRow>({
  columns,
  data,
  renderRow,
  emptyState,
  loading = false,
  loadingRows = 5,
  sortKey,
  sortDir,
  onSort,
  style,
}: DataTableProps<TRow>) {
  const showEmpty = !loading && data.length === 0;

  return (
    <div
      style={{
        background: 'var(--card)',
        border: '1px solid var(--border)',
        borderRadius: 12,
        overflow: 'hidden',
        ...style,
      }}
    >
      <Table>
        <TableHeader>
          <TableRow
            style={{
              background: 'var(--surface-inset)',
              borderBottom: '1px solid var(--border)',
            }}
          >
            {columns.map((col) => (
              <TableHead
                key={col.key}
                onClick={col.sortable && onSort ? () => onSort(col.key) : undefined}
                style={{
                  width: col.width,
                  textAlign: col.align ?? 'left',
                  fontSize: 11,
                  fontWeight: 600,
                  textTransform: 'uppercase',
                  letterSpacing: '0.07em',
                  color: 'var(--foreground-muted)',
                  padding: '10px 20px',
                  cursor: col.sortable ? 'pointer' : 'default',
                  userSelect: 'none',
                  whiteSpace: 'nowrap',
                }}
              >
                {col.label}
                {col.sortable && sortKey === col.key && (
                  <SortIndicator dir={sortDir ?? 'asc'} />
                )}
              </TableHead>
            ))}
          </TableRow>
        </TableHeader>
        <TableBody>
          {loading ? (
            // Skeleton rows
            Array.from({ length: loadingRows }).map((_, i) => (
              <TableRow key={i} style={{ borderBottom: '1px solid var(--border-subtle)' }}>
                {columns.map((col) => (
                  <td key={col.key} style={{ padding: '12px 20px' }}>
                    <Skeleton style={{ height: 16, width: '70%', borderRadius: 4 }} />
                  </td>
                ))}
              </TableRow>
            ))
          ) : showEmpty ? (
            <tr>
              <td colSpan={columns.length}>
                {emptyState ?? (
                  <div
                    style={{
                      padding: '40px 20px',
                      textAlign: 'center',
                      fontSize: 13,
                      color: 'var(--foreground-subtle)',
                    }}
                  >
                    No data
                  </div>
                )}
              </td>
            </tr>
          ) : (
            data.map((row, i) => renderRow(row, i))
          )}
        </TableBody>
      </Table>
    </div>
  );
}

// ── Sort indicator ──────────────────────────────────────────────

function SortIndicator({ dir }: { dir: 'asc' | 'desc' }) {
  return (
    <span style={{ marginLeft: 5, display: 'inline-flex', verticalAlign: 'middle' }}>
      {dir === 'asc' ? (
        <svg width={10} height={10} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={2}>
          <polyline points="18 15 12 9 6 15" />
        </svg>
      ) : (
        <svg width={10} height={10} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={2}>
          <polyline points="6 9 12 15 18 9" />
        </svg>
      )}
    </span>
  );
}
