import { testDataProvider } from "ra-core";
import { expect, it, vi } from "vitest";
import { prepareWorkspaceImport } from "./workspaceImport";
import sample from "./import-workspace-sample.json";

function fixture() {
  const create = vi.fn();
  const salesCreate = vi.fn();
  const employees = [
    { id: 1000001, username: "rep", email: "rep@example.com" },
  ];
  const provider = Object.assign(testDataProvider(), {
    create,
    salesCreate,
    getList: async () => ({ data: employees, total: employees.length }),
    getMany: async (resource: string) => ({
      data: resource === "companies" ? [{ id: 20 }] : [{ id: 30 }],
    }),
  });
  return { provider, create, salesCreate, employees };
}

it("accepts the downloadable template without requiring sales records", async () => {
  const { provider } = fixture();
  const plan = await prepareWorkspaceImport(sample, provider);
  expect(plan.companies).toHaveLength(1);
  expect(plan.contacts).toHaveLength(1);
});

it("matches existing employees and both external and current CRM parent links regardless of section order", async () => {
  const { provider, create, salesCreate } = fixture();
  const plan = await prepareWorkspaceImport(
    {
      tasks: [{ contact_id: 30, sales_id: 1000001 }],
      notes: [{ contact_id: 4, sales_id: 1 }],
      contacts: [
        { id: 4, company_id: 3 },
        { id: 5, company_id: 20 },
      ],
      companies: [{ id: 3, name: "Company", sales_id: 1 }],
      sales: [
        { id: 1, email: " REP@EXAMPLE.COM " },
        { id: 2, username: "rep" },
      ],
    },
    provider,
  );
  expect(plan.salesMap).toMatchObject({
    1: 1000001,
    2: 1000001,
    1000001: 1000001,
  });
  expect(plan.companyMap[20]).toBe(20);
  expect(plan.contactMap[30]).toBe(30);
  expect(create).not.toHaveBeenCalled();
  expect(salesCreate).not.toHaveBeenCalled();
});

it("rejects unknown or ambiguous employee identities before writing anything", async () => {
  const { provider, create, salesCreate, employees } = fixture();
  await expect(
    prepareWorkspaceImport(
      { sales: [{ id: 3, username: "missing" }] },
      provider,
    ),
  ).rejects.toThrow("cannot create accounts");
  employees.push({ id: 1000002, username: "rep2", email: "rep@example.com" });
  await expect(
    prepareWorkspaceImport(
      { sales: [{ id: 3, email: "rep@example.com" }] },
      provider,
    ),
  ).rejects.toThrow("exactly one");
  expect(create).not.toHaveBeenCalled();
  expect(salesCreate).not.toHaveBeenCalled();
});

it("catches missing ownership, orphaned company/contact references and duplicate IDs", async () => {
  const { provider } = fixture();
  await expect(
    prepareWorkspaceImport({ companies: [{ id: 1, sales_id: 404 }] }, provider),
  ).rejects.toThrow("sales_id");
  await expect(
    prepareWorkspaceImport(
      { contacts: [{ id: 2, company_id: 404 }] },
      provider,
    ),
  ).rejects.toThrow("company_id");
  await expect(
    prepareWorkspaceImport(
      { tasks: [{ sales_id: 1000001, contact_id: 404 }] },
      provider,
    ),
  ).rejects.toThrow("contact_id");
  await expect(
    prepareWorkspaceImport({ companies: [{ id: 1 }, { id: "1" }] }, provider),
  ).rejects.toThrow("Duplicate ID");
});
