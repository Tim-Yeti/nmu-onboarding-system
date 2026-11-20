export async function loadAirtableRegions(email: string | null | undefined) {
  const token = process.env.AIRTABLE_TOKEN?.trim();
  const baseId = process.env.AIRTABLE_BASE_ID?.trim();
  const members = (process.env.AIRTABLE_TEAM_EMAILS ?? "")
    .split(",")
    .map((member) => member.trim().toLowerCase());
  if (!token || !baseId || !email || !members.includes(email.toLowerCase())) return null;

  const names: string[] = [];
  const url = new URL(`https://api.airtable.com/v0/${encodeURIComponent(baseId)}/Region`);
  url.searchParams.append("fields[]", "Name");
  try {
    do {
      const response = await fetch(url, {
        headers: { Authorization: `Bearer ${token}` },
        cache: "no-store",
        signal: AbortSignal.timeout(5000),
      });
      if (!response.ok) return { status: "unavailable" } as const;
      const page: { records: { fields: { Name?: string } }[]; offset?: string } = await response.json();
      for (const record of page.records) {
        if (record.fields.Name) names.push(record.fields.Name);
      }
      if (!page.offset) break;
      url.searchParams.set("offset", page.offset);
    } while (true);
    return { status: "ready", names } as const;
  } catch {
    return { status: "unavailable" } as const;
  }
}
