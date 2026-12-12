export function MethodNote({ children }: { children: string }) {
  return (
    <details className="method-note">
      <summary>How this is counted</summary>
      <p>{children}</p>
    </details>
  );
}
