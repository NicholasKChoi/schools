import { Suspense } from "react";
import { RoomScreen } from "@/components/room/room-screen";

async function Room({ params }: { params: PageProps<"/r/[roomId]">["params"] }) {
  const { roomId } = await params;
  return <RoomScreen roomId={roomId} />;
}

export default function RoomPage({ params }: PageProps<"/r/[roomId]">) {
  return (
    <main className="mx-auto flex w-full max-w-md flex-1 flex-col gap-6 px-4 py-8 sm:py-12">
      <Suspense fallback={<p role="status">Loading room…</p>}>
        <Room params={params} />
      </Suspense>
    </main>
  );
}
