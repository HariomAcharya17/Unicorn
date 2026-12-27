/** A sentence whose words light up one after another while the visitor scrolls. */
export default function Reading({ text, className = "" }: { text: string; className?: string }) {
  const words = text.split(" ");
  return (
    <p className={`reading ${className}`}>
      {words.map((word, i) => (
        <span key={i} style={{ animationRange: `cover ${16 + (i / words.length) * 26}% cover ${22 + (i / words.length) * 26}%` }}>
          {word}{" "}
        </span>
      ))}
    </p>
  );
}
