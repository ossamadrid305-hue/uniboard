/** Shows loading / error states for a useFetch result; renders children when data is ready. */
export default function Status({ loading, error, children }) {
  if (error) return <div className="flash error">Could not load data: {error.message}</div>;
  if (loading) return <p className="muted">Loading…</p>;
  return children;
}
