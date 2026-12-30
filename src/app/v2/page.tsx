import { redirect } from "next/navigation";

export default async function V2RedirectPage({
  searchParams,
}: {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  const resolved = await searchParams;
  const query = new URLSearchParams();
  for (const [key, value] of Object.entries(resolved)) {
    if (Array.isArray(value)) {
      for (const item of value) {
        if (item !== undefined) query.append(key, item);
      }
    } else if (value !== undefined) {
      query.set(key, value);
    }
  }
  const qs = query.toString();
  redirect(qs ? `/?${qs}` : "/");
}
