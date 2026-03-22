import EmptyState from "../../../components/common/EmptyState";

function SimpleTable({ columns, rows, emptyTitle, emptyDescription }) {
  if (!rows.length) {
    return <EmptyState title={emptyTitle} description={emptyDescription} />;
  }

  return (
    <div className="overflow-x-auto">
      <table className="table-shell">
        <thead>
          <tr>
            {columns.map((column) => (
              <th key={column.key} className="table-head">
                {column.label}
              </th>
            ))}
          </tr>
        </thead>
        <tbody className="table-row">
          {rows.map((row, rowIndex) => (
            <tr key={row.id || row._id || rowIndex}>
              {columns.map((column) => (
                <td key={column.key} className="table-cell">
                  {column.render ? column.render(row) : row[column.key]}
                </td>
              ))}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

export default SimpleTable;
