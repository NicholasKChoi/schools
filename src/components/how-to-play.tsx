export function HowToPlay() {
  return (
    <details className="rounded-lg border border-zinc-300 px-3 py-2 dark:border-zinc-700">
      <summary className="cursor-pointer font-medium">How to play</summary>
      <ul className="mt-2 flex list-disc flex-col gap-1 pl-5 text-zinc-600 dark:text-zinc-400">
        <li>Everyone answers the same prompt.</li>
        <li>
          If your answer matches someone else&apos;s, you got schooled and you
          drink.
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
