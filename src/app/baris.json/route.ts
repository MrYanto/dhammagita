import { getFullRows } from "@/lib/catalog";

export const dynamic = "force-static";
export const revalidate = 3600;

/** Every row with its full list of songs, for tools that read the site. */
export async function GET() {
  return Response.json({ rows: await getFullRows() });
}
