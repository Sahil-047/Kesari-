import { Skeleton } from "antd";

/**
 * Shown in a table's body during its first load, instead of the "No data"
 * picture flashing up and then jumping to rows.
 */
export default function TableSkeleton({ rows = 6 }: { rows?: number }) {
  return (
    <div className="studio-table-skeleton" aria-busy="true" aria-label="Loading">
      <Skeleton active title={false} paragraph={{ rows, width: "100%" }} />
    </div>
  );
}

/** Table `loading` that only shows a spinner over existing rows, after a short delay. */
export const tableLoading = (loading: boolean, rows: number) => ({ spinning: loading && rows > 0, delay: 200 });
