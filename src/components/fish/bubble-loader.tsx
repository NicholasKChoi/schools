const BUBBLE_DELAYS_S = [0, 0.2, 0.4];

export function BubbleLoader() {
  return (
    <span aria-hidden="true" className="mr-1.5 inline-flex gap-1 align-middle">
      {BUBBLE_DELAYS_S.map((delay) => (
        <i
          key={delay}
          className="size-2 rounded-full border-2 border-teal motion-safe:animate-rise"
          style={{ animationDelay: `${delay}s` }}
        />
      ))}
    </span>
  );
}

export function LoadingStatus({ label }: { label: string }) {
  return (
    <p role="status">
      <BubbleLoader />
      {label}
    </p>
  );
}
