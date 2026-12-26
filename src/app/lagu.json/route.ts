import { getCatalog } from "@/lib/catalog";

export const dynamic = "force-static";
export const revalidate = 3600;

/** The rows and the search index, as a plain file. */
export async function GET() {
  const { rows, search } = await getCatalog();
  return Response.json({ rows, search });
}
