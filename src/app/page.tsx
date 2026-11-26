import { CreateRoomForm } from "@/components/create-room-form";
import { HowToPlay } from "@/components/how-to-play";

export default function Home() {
  return (
    <main className="mx-auto flex w-full max-w-md flex-1 flex-col gap-6 px-4 py-8 sm:py-12">
      <header className="flex flex-col gap-2">
        <h1 className="text-3xl font-bold tracking-tight">Schools</h1>
        <p className="text-zinc-600 dark:text-zinc-400">
          Set up a room for your group. As the host you run the game from your
          phone; you are not a player.
        </p>
      </header>
      <HowToPlay />
      <CreateRoomForm />
    </main>
  );
}
