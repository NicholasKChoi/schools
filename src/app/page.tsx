import { CreateRoomForm } from "@/components/create-room-form";
import { Fish } from "@/components/fish/fish";
import { HowToPlay } from "@/components/how-to-play";

export default function Home() {
  return (
    <main className="mx-auto flex w-full max-w-md flex-1 flex-col gap-6 px-4 py-8 sm:py-12">
      <header className="flex flex-col gap-2">
        <h1 className="text-3xl font-bold tracking-tight">
          Schools <Fish color={0} bob />
        </h1>
        <p className="text-lg text-teal-soft">Name what everyone else names. Get schooled.</p>
        <p className="text-ink-soft">
          Set up a room for your group. As the host you run the game from your
          phone; you are not a player.
        </p>
      </header>
      <HowToPlay />
      <CreateRoomForm />
    </main>
  );
}
