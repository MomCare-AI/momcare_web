/**
 * A line of text whose words rise into place one after another. The words stay
 * ordinary text with real spaces between them, so it reads, copies and
 * translates like any other line; the motion is CSS only and is off for anyone
 * who asks for less of it.
 */
export function RiseText({ children }: { children: string }) {
  return children.split(" ").map((word, i) => (
    <span key={`${i}-${word}`}>
      {i > 0 && " "}
      <span className="mc-rise" style={{ animationDelay: `${i * 55}ms` }}>
        {word}
      </span>
    </span>
  ));
}
