import { useGetList, useTranslate } from "ra-core";
import { matchPath, useLocation, Link } from "react-router";
import type { ReactNode } from "react";
import { CreateButton } from "@/components/admin/create-button";
import { Progress } from "@/components/ui/progress";

import { DataImportButton } from "../dataImport/DataImportButton";
import { CanAccess } from "ra-core";
import { Kanban } from "lucide-react";
import type { Contact } from "../types";
import { DealCreate } from "./DealCreate";

export const DealEmpty = ({ children }: { children?: ReactNode }) => {
  const translate = useTranslate();
  const location = useLocation();
  const matchCreate = matchPath("/deals/create", location.pathname);

  // get Contact data
  const { data: contacts, isPending: contactsLoading } = useGetList<Contact>(
    "contacts",
    {
      pagination: { page: 1, perPage: 1 },
    },
  );

  if (contactsLoading) return <Progress value={50} />;

  return (
    <div className="ddc-empty ddc-sales-empty">
      <Kanban aria-hidden="true" />
      {contacts && contacts.length > 0 ? (
        <>
          <div className="flex flex-col items-center gap-0">
            <h3 className="text-lg font-bold">
              {translate("resources.deals.empty.title")}
            </h3>
            <p className="text-sm text-center text-muted-foreground mb-4">
              {translate("resources.deals.empty.description")}
            </p>
          </div>
          <div className="flex gap-3 flex-wrap justify-center">
            <CanAccess resource="deals" action="create">
              <CreateButton label="resources.deals.action.create" />
            </CanAccess>
            <CanAccess resource="deals" action="import">
              <DataImportButton resource="deals" />
            </CanAccess>
          </div>
          <DealCreate open={!!matchCreate} />
          {children}
        </>
      ) : (
        <div className="flex flex-col items-center gap-0">
          <h3 className="text-lg font-bold">
            {translate("resources.deals.empty.title")}
          </h3>
          <p className="text-sm text-center text-muted-foreground mb-4">
            {translate("resources.contacts.empty.description")}
            <br />
            <CanAccess resource="contacts" action="create">
              <Link to="/contacts/create" className="hover:underline">
                {translate("resources.contacts.action.add_first")}
              </Link>{" "}
              {translate("resources.deals.empty.before_create")}
            </CanAccess>
          </p>
        </div>
      )}
    </div>
  );
};
