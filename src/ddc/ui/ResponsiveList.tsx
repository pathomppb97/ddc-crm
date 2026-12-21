import type { Key, ReactNode } from "react";
import { ChevronRight } from "lucide-react";
import { Link } from "react-router";
import "./shared-ui.css";

export interface ListColumn<T> {
  key: string;
  header: string;
  render: (row: T) => ReactNode;
  /** Card title on mobile (the first column when none is marked) */
  primary?: boolean;
  /** Left out of mobile cards */
  hideOnCard?: boolean;
  /** Empty values are left out of mobile cards */
  isEmpty?: (row: T) => boolean;
  align?: "start" | "end";
}

export interface ResponsiveListProps<T> {
  columns: ListColumn<T>[];
  rows: T[];
  rowKey: (row: T) => Key;
  rowHref?: (row: T) => string;
  /** Accessible name of the table and of the card list */
  label: string;
  /** Wraps each row, e.g. in a RecordContextProvider for ra-core fields */
  wrapRow?: (row: T, node: ReactNode) => ReactNode;
  /** Replaces the default desktop table (e.g. a sortable DataTable built from the same columns) */
  desktop?: ReactNode;
  /** Set false when the page renders its own mobile cards */
  cards?: boolean;
  /** Fields shown per card besides the title */
  cardFields?: number;
}

/**
 * One column definition rendered as a table from 768px and as cards below,
 * so desktop and mobile always show the same data.
 */
export function ResponsiveList<T>({
  columns,
  rows,
  rowKey,
  rowHref,
  label,
  wrapRow = (_row, node) => node,
  desktop,
  cards = true,
  cardFields = 4,
}: ResponsiveListProps<T>) {
  const primary = columns.find((c) => c.primary) ?? columns[0];
  const rest = columns.filter((c) => c !== primary && !c.hideOnCard);
  return (
    <div className="ddc-responsive-list" data-slot="responsive-list">
      {cards && (
        <ul className="ddc-record-cards md:hidden" aria-label={label}>
          {rows.map((row) => {
            const title = primary ? primary.render(row) : null;
            const fields = rest
              .filter((c) => !c.isEmpty?.(row))
              .slice(0, cardFields);
            return (
              <li key={rowKey(row)}>
                {wrapRow(
                  row,
                  <article>
                    {rowHref ? (
                      <Link to={rowHref(row)}>
                        <span className="min-w-0">{title}</span>
                        <ChevronRight aria-hidden="true" />
                      </Link>
                    ) : (
                      <div className="ddc-record-cards__title">{title}</div>
                    )}
                    {fields.length > 0 && (
                      <dl>
                        {fields.map((c) => (
                          <div key={c.key}>
                            <dt>{c.header}</dt>
                            <dd>{c.render(row)}</dd>
                          </div>
                        ))}
                      </dl>
                    )}
                  </article>,
                )}
              </li>
            );
          })}
        </ul>
      )}
      <div className="hidden md:block">
        {desktop ?? (
          <table className="ddc-responsive-table" aria-label={label}>
            <thead>
              <tr>
                {columns.map((c) => (
                  <th key={c.key} scope="col" data-align={c.align}>
                    {c.header}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody>
              {rows.map((row) => (
                <tr key={rowKey(row)}>
                  {columns.map((c) => (
                    <td key={c.key} data-align={c.align}>
                      {wrapRow(
                        row,
                        c === primary && rowHref ? (
                          <Link to={rowHref(row)}>{c.render(row)}</Link>
                        ) : (
                          c.render(row)
                        ),
                      )}
                    </td>
                  ))}
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </div>
    </div>
  );
}
