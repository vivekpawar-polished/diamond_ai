// Renders matching diamonds in a table
export function StoneTable({ stones }) {
  if (!stones?.length) return null;
  return (
    <table className="stone-table">
      <thead>
        <tr>
          <th>Shape</th><th>Carat</th><th>Color</th><th>Clarity</th><th>Price</th>
        </tr>
      </thead>
      <tbody>
        {stones.map((s) => (
          <tr key={s.id}>
            <td className="capitalize">{s.shape}</td>
            <td>{s.carat} ct</td>
            <td>{s.color}</td>
            <td>{s.clarity}</td>
            <td>Rs {s.price_inr.toLocaleString("en-IN")}</td>
          </tr>
        ))}
      </tbody>
    </table>
  );
}
