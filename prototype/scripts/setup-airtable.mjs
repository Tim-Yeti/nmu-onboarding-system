// Run with Node's --env-file option. Secrets stay in the environment.
const base = process.env.AIRTABLE_BASE_ID;
const token = process.env.AIRTABLE_TOKEN;
const admins = (process.env.AIRTABLE_ADMIN_EMAILS || "")
  .split(",")
  .map((value) => value.trim().toLowerCase())
  .filter(Boolean);
if (!base || !token || !admins.length)
  throw Error(
    "Set AIRTABLE_BASE_ID, AIRTABLE_TOKEN and AIRTABLE_ADMIN_EMAILS.",
  );
const pause = () => new Promise((resolve) => setTimeout(resolve, 240));
async function api(path, init = {}) {
  await pause();
  const response = await fetch(`https://api.airtable.com/v0/${path}`, {
    ...init,
    headers: {
      Authorization: `Bearer ${token}`,
      "Content-Type": "application/json",
    },
  });
  if (!response.ok)
    throw Error(
      `Airtable setup failed (${response.status}) at ${path.split("?")[0]}`,
    );
  return response.json();
}
const schema = await api(`meta/bases/${base}/tables`);
let tables = schema.tables;
const text = (name) => ({ name, type: "singleLineText" });
const meta = [
  text("Workspace ID"),
  { name: "Workspace Data", type: "multilineText" },
  {
    name: "Workspace Deleted",
    type: "checkbox",
    options: { icon: "check", color: "greenBright" },
  },
];
let extra = tables.find((table) => table.name === "Workspace Records");
if (!extra) {
  extra = await api(`meta/bases/${base}/tables`, {
    method: "POST",
    body: JSON.stringify({
      name: "Workspace Records",
      fields: [text("Name"), text("Type"), ...meta],
    }),
  });
  tables.push(extra);
}
for (const name of [
  "Users",
  "Session",
  "Work",
  "Template List",
  "Steps",
  "Site",
  "Region",
  "Roles",
]) {
  const table = tables.find((table) => table.name === name);
  if (!table) throw Error(`Missing required table: ${name}`);
  const fields = [...meta];
  if (name === "Users") fields.push(text("Workspace Access"));
  if (name === "Session" || name === "Work")
    fields.push(text("Workspace Name"));
  if (name === "Work")
    fields.push(
      text("Task ID"),
      text("Workspace Status"),
      {
        name: "Workspace Due",
        type: "date",
        options: { dateFormat: { name: "iso", format: "YYYY-MM-DD" } },
      },
      {
        name: "Workspace Owner",
        type: "multipleRecordLinks",
        options: {
          linkedTableId: tables.find((table) => table.name === "Users").id,
        },
      },
    );
  for (const field of fields)
    if (!table.fields.some((existing) => existing.name === field.name)) {
      await api(`meta/bases/${base}/tables/${table.id}/fields`, {
        method: "POST",
        body: JSON.stringify(field),
      });
      console.log(`Added ${name}.${field.name}`);
    }
}
async function records(table) {
  const result = [];
  let offset = "";
  do {
    const page = await api(
      `${base}/${encodeURIComponent(table)}?pageSize=100${offset ? "&offset=" + encodeURIComponent(offset) : ""}`,
    );
    result.push(...page.records);
    offset = page.offset || "";
  } while (offset);
  return result;
}
const users = await records("Users");
for (const email of admins) {
  const row = users.find(
    (row) => row.fields["Email Address"]?.toLowerCase() === email,
  );
  const data = row?.fields["Workspace Data"]
    ? JSON.parse(row.fields["Workspace Data"])
    : {};
  const id = row?.fields["Workspace ID"] || row?.id || crypto.randomUUID();
  const name = data.name || email.split("@")[0];
  const fields = {
    "Email Address": email,
    "First Name": name,
    Status: "Active",
    "Workspace Access": "Admin",
    "Workspace ID": id,
    "Workspace Data": JSON.stringify({
      ...data,
      id,
      name,
      email,
      initials: name.slice(0, 2).toUpperCase(),
      role: "Program Manager",
      access: "Admin",
      organizationType: "NMU",
      organizationName: "NMU",
      projectAccess: "all",
      active: true,
    }),
  };
  await api(`${base}/Users${row ? "/" + row.id : ""}`, {
    method: row ? "PATCH" : "POST",
    body: JSON.stringify({ fields, typecast: true }),
  });
  console.log("Configured an administrator.");
}
// Normalize imported step keys without changing native descriptions or relationships.
for (const row of await records("Steps")) {
  if (row.fields["Workspace ID"]) continue;
  const template = row.fields.Template?.[0];
  if (template)
    await api(`${base}/Steps/${row.id}`, {
      method: "PATCH",
      body: JSON.stringify({
        fields: {
          "Workspace ID": `${template}__${row.id}`,
          "Workspace Data": JSON.stringify({ id: row.id }),
        },
      }),
    });
}
console.log("Schema setup complete. Existing sample records remain available.");
const updated = (await api(`meta/bases/${base}/tables`)).tables;
const work = updated.find((table) => table.name === "Work");
let files = updated.find((table) => table.name === "Workspace Files");
if (!files)
  files = await api(`meta/bases/${base}/tables`, {
    method: "POST",
    body: JSON.stringify({
      name: "Workspace Files",
      fields: [
        text("Name"),
        {
          name: "Task",
          type: "multipleRecordLinks",
          options: { linkedTableId: work.id },
        },
        { name: "File", type: "multipleAttachments" },
      ],
    }),
  });
if (!files.fields.some((field) => field.name === "Task Key"))
  await api(`meta/bases/${base}/tables/${files.id}/fields`, {
    method: "POST",
    body: JSON.stringify({
      name: "Task Key",
      type: "multipleLookupValues",
      options: {
        recordLinkFieldId: files.fields.find((field) => field.name === "Task")
          .id,
        fieldIdInLinkedTable: work.fields.find(
          (field) => field.name === "Task ID",
        ).id,
      },
    }),
  });
const workRows = await records("Work");
const missingKeys = workRows.filter((row) => !row.fields["Task ID"]);
for (let index = 0; index < missingKeys.length; index += 10)
  await api(`${base}/${work.id}`, {
    method: "PATCH",
    body: JSON.stringify({
      records: missingKeys
        .slice(index, index + 10)
        .map((row) => ({
          id: row.id,
          fields: { "Task ID": row.fields["Workspace ID"] || row.id },
        })),
    }),
  });
console.log(
  JSON.stringify({
    AIRTABLE_TASKS_TABLE_ID: work.id,
    AIRTABLE_ATTACHMENTS_TABLE_ID: files.id,
    AIRTABLE_ATTACHMENT_FILE_FIELD_ID: files.fields.find(
      (field) => field.name === "File",
    ).id,
  }),
);
