/** A bare number is a measurement in inches. */
const inches = (v: string) => (/^[\d.]+(?:\s*[-–]\s*[\d.]+)?$/.test(v) ? `${v}″` : v);

/** Indicative body measurements from the Studio, on the product page and under Client Care. The first row holds the column names. */
export default function SizeTable({ table, menswear, className = "" }: { table: string[][]; menswear: boolean; className?: string }) {
  const [head = [], ...rows] = table;
  return (
    <table className={`w-full text-left text-body tabular-nums ${className}`}>
      <caption className="sr-only">{menswear ? "Menswear" : "Womenswear"}, body measurements in inches</caption>
      <thead>
        <tr>
          {head.map((h, i) => (
            <th key={i} scope="col" className="px-4 pb-3 text-ui font-normal text-ink-muted">
              {h}
            </th>
          ))}
        </tr>
      </thead>
      <tbody>
        {rows.map((r, n) => (
          <tr key={n} className="odd:bg-champagne/45">
            <th scope="row" className="px-4 py-3.5 font-normal text-burgundy">
              {r[0]}
            </th>
            {r.slice(1).map((v, i) => (
              <td key={i} className="px-4 py-3.5">
                {inches(v)}
              </td>
            ))}
          </tr>
        ))}
      </tbody>
    </table>
  );
}
