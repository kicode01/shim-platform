import { prisma } from "@/lib/prisma";

/**
 * Resolves an existing Event owned by `issuerId` (or any Event if `isAdmin`)
 * by ID or name, or creates a dedicated event owned by `issuerId`.
 * Scopes fallback "Event Description" per organizer so unlinked issuances
 * never leak across different organizers' dashboards or event lists.
 */
export async function resolveEventIdForCertificate({
  eventInput,
  issuerId,
  isAdmin,
}: {
  eventInput?: string | null;
  issuerId: string;
  isAdmin: boolean;
}): Promise<string> {
  const trimmed = typeof eventInput === "string" ? eventInput.trim() : "";

  if (trimmed) {
    const existingEvent = await prisma.event.findFirst({
      where: isAdmin
        ? { OR: [{ id: trimmed }, { name: trimmed }] }
        : {
            organizerId: issuerId,
            OR: [{ id: trimmed }, { name: trimmed }],
          },
      select: { id: true },
    });

    if (existingEvent) {
      return existingEvent.id;
    }

    const createdEvent = await prisma.event.create({
      data: { name: trimmed, organizerId: issuerId },
      select: { id: true },
    });
    return createdEvent.id;
  }

  const fallbackEvent = await prisma.event.findFirst({
    where: {
      name: "Event Description",
      organizerId: issuerId,
    },
    select: { id: true },
  });

  if (fallbackEvent) {
    return fallbackEvent.id;
  }

  const createdFallback = await prisma.event.create({
    data: { name: "Event Description", organizerId: issuerId },
    select: { id: true },
  });
  return createdFallback.id;
}
