import { getCatalog } from "@/lib/catalog";

export const dynamic = "force-static";
export const revalidate = 3600;

/** The search index, as a plain file. */
export async function GET() {
  const { search } = await getCatalog();
  return Response.json({ search });
}
