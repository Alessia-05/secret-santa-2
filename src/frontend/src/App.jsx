import { useEffect, useState } from "react";

// Placeholder page: checks that the frontend can reach the backend.
export default function App() {
  const [status, setStatus] = useState("checking...");

  useEffect(() => {
    fetch("/api/health")
      .then((response) => response.json())
      .then((data) => setStatus(data.status))
      .catch(() => setStatus("backend not reachable"));
  }, []);

  return (
    <main>
      <h1>Secret Santa</h1>
      <p>Backend status: {status}</p>
    </main>
  );
}
