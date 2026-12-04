import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { requireApiStaffAccess } from "@/lib/auth-guard";
import { validateMeaningfulTitle, validateTemplateDesignContent } from "@/lib/validation";

export async function GET() {
  const { user, error } = await requireApiStaffAccess(["templates", "issue", "events"]);
  if (error) return error;

  try {
    const templates = await prisma.template.findMany({
      where: user.role === "admin" ? {} : { userId: user.id },
      include: {
        _count: {
          select: { certificates: true }
        }
      },
      orderBy: { createdAt: "desc" }
    });

    return NextResponse.json(templates);
  } catch (error) {
    console.error("Error fetching templates:", error);
    return NextResponse.json({ message: "Error fetching templates" }, { status: 500 });
  }
}

export async function POST(req: Request) {
  const { user, error } = await requireApiStaffAccess("templates");
  if (error) return error;

  try {
    const { name, description, designData } = await req.json();

    const nameError = validateMeaningfulTitle(name, "Template name");
    if (nameError) {
      return NextResponse.json({ message: nameError }, { status: 400 });
    }

    const designError = validateTemplateDesignContent(designData);
    if (designError) {
      return NextResponse.json({ message: designError }, { status: 400 });
    }

    let finalName = name.trim();
    const userId = user.id;

    // Fetch existing templates that start with this name to determine if we need a suffix
    const existingTemplates = await prisma.template.findMany({
      where: {
        userId,
        name: {
          startsWith: finalName
        }
      },
      select: { name: true }
    });

    if (existingTemplates.some(t => t.name === finalName)) {
      let counter = 1;
      while (existingTemplates.some(t => t.name === `${finalName} (${counter})`)) {
        counter++;
      }
      finalName = `${finalName} (${counter})`;
    }

    const template = await prisma.template.create({
      data: {
        name: finalName,
        description: description?.trim() || null,
        designData: typeof designData === "string" ? designData : JSON.stringify(designData),
        userId,
      }
    });

    return NextResponse.json(template, { status: 201 });
  } catch (error) {
    console.error("Error creating template:", error);
    return NextResponse.json({ message: "Error creating template" }, { status: 500 });
  }
}
