import type {
  HTMLAttributes,
  ReactNode,
  TableHTMLAttributes,
  TdHTMLAttributes,
  ThHTMLAttributes,
} from 'react';

interface EnhancedTableProps extends TableHTMLAttributes<HTMLTableElement> {
  children: ReactNode;
  stickyHeader?: boolean;
}

export function EnhancedTable({
  children,
  className = '',
  stickyHeader = false,
  ...rest
}: EnhancedTableProps) {
  return (
    <div className="ui-table-wrap">
      <table
        className={`w-full min-w-full md:min-w-[720px] ${stickyHeader ? 'ui-table-sticky' : ''} ${className}`}
        {...rest}
      >
        {children}
      </table>
    </div>
  );
}

interface EnhancedTableRowProps extends HTMLAttributes<HTMLTableRowElement> {
  index?: number;
  children: ReactNode;
}

export function EnhancedTableRow({
  children,
  className = '',
  onClick,
  index: _index,
  ...rest
}: EnhancedTableRowProps) {
  return (
    <tr
      className={`ui-table-row ${onClick ? 'cursor-pointer' : ''} ${className}`}
      onClick={onClick}
      {...rest}
    >
      {children}
    </tr>
  );
}

interface EnhancedTableCellProps extends TdHTMLAttributes<HTMLTableCellElement> {
  children?: ReactNode;
}

export function EnhancedTableCell({ children, className = '', ...rest }: EnhancedTableCellProps) {
  return (
    <td className={`px-4 py-4 align-middle md:px-6 ${className}`} {...rest}>
      {children}
    </td>
  );
}

interface EnhancedTableHeaderCellProps extends ThHTMLAttributes<HTMLTableCellElement> {
  children?: ReactNode;
}

export function EnhancedTableHeaderCell({
  children,
  className = '',
  ...rest
}: EnhancedTableHeaderCellProps) {
  return (
    <th
      className={`px-4 py-3 text-left text-xs font-semibold uppercase tracking-wide text-[color:var(--text-secondary)] md:px-6 ${className}`}
      {...rest}
    >
      {children}
    </th>
  );
}
