import { prisma } from "@/lib/prisma";
import { redirectIfAuthenticated } from "@/lib/auth-guard";
import { sortEventsByDateDesc } from "@/lib/validation";
import HomeClient from "./HomeClient";

export const dynamic = "force-dynamic";

export default async function Home() {
  await redirectIfAuthenticated();

  let events: { id: string; name: string; date: Date | null; createdAt: Date }[] = [];
  try {
    events = await prisma.event.findMany({
      select: {
        id: true,
        name: true,
        date: true,
        createdAt: true,
      },
      orderBy: { createdAt: "desc" },
    });
  } catch (err) {
    console.warn("Landing page failed to load support events:", err);
  }

  const serializedEvents = sortEventsByDateDesc(events).map((ev) => ({
    id: ev.id,
    name: ev.name,
    date: ev.date ? ev.date.toISOString() : null,
  }));

  return <HomeClient events={serializedEvents} />;
}
