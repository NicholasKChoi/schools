export function HowToPlay() {
  return (
    <details className="rounded-lg border border-rule px-3 py-2">
      <summary className="cursor-pointer font-medium">How to play</summary>
      <ul className="mt-2 flex list-disc flex-col gap-1 pl-5 text-ink-soft">
        <li>Everyone answers the same prompt.</li>
        <li>
          Match someone and you joined a school. You got schooled.
        </li>
        <li>No answer counts as schooled too.</li>
        <li>
          The host creates the room, shares the link, and advances the prompts.
          The host runs the game and is not a player.
        </li>
      </ul>
    </details>
  );
}
