//src/components/Stars.jsx
export default function Stars({ rating, size = 12 }) {
  return (
    <span style={{ color: "#f0a500", fontSize: size }}>
      {"★".repeat(Math.floor(rating))}
      {"☆".repeat(5 - Math.floor(rating))}
    </span>
  );
}
