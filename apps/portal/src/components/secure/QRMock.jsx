export function QRMock({ size = 80, seed = 0 }) {
  const pattern = [
    1, 1, 1, 0, 1, 1, 1,
    1, 0, 1, 0, 1, 0, 1,
    1, 0, 1, 1, 1, 0, 1,
    0, 0, 0, 1, 0, 0, 0,
    1, 0, 1, 1, 1, 0, 1,
    1, 0, 1, 0, 1, 0, 1,
    1, 1, 1, 0, 1, 1, 1,
  ];
  const noise = Array.from({ length: 49 }, (_, i) => ((seed * 7 + i * 13) % 3 === 0 ? 1 : 0));
  const merged = pattern.map((v, i) => (v || noise[i] ? 1 : 0));
  const cell = Math.floor((size - 12) / 7);
  return (
    <div
      style={{
        width: size,
        height: size,
        background: "white",
        borderRadius: 6,
        padding: 6,
        display: "grid",
        gridTemplateColumns: `repeat(7, ${cell}px)`,
        gap: 1.5,
        flexShrink: 0,
      }}
    >
      {merged.map((v, i) => (
        <div
          key={i}
          style={{
            background: v ? "#0d1117" : "transparent",
            borderRadius: 1,
          }}
        />
      ))}
    </div>
  );
}
