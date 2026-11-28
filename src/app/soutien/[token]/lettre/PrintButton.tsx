"use client";

export default function PrintButton({ label }: { label: string }) {
  return (
    <button className="secondary no-print" type="button" onClick={() => window.print()}>
      {label}
    </button>
  );
}
