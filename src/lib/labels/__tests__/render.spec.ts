import { renderTemplate } from "../render";

test("filters & conditionals", () => {
  const tpl = "^FD{{UPPER:consignee}}^FS{{#phone}}TEL {{phone}}{{/phone}}";
  const out = renderTemplate(tpl, { consignee: "ahmet", phone: "" });
  expect(out.includes("AHMET")).toBe(true);
  expect(out.includes("TEL")).toBe(false);
});

test("date filter", () => {
  const tpl = "{{DATE:now,YYYY-MM-DD}}";
  const now = new Date("2024-05-20T12:00:00Z");
  const out = renderTemplate(tpl, { now });
  expect(out).toBe("2024-05-20");
});
