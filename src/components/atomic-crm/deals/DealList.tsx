import { DesignSlots } from "@/ddc/pages/pageDesign";
import { useDesktop } from "@/ddc/desktop/useDesktop";
import { useText } from "@/ddc/features/fulfillment/presentation";
import "@/ddc/desktop/SalesPipeline.css";
import type { ReactNode } from "react";
import type { InputProps } from "ra-core";
import {
  useCanAccess,
  CanAccess,
  useGetIdentity,
  useListContext,
  useTranslate,
} from "ra-core";
import { matchPath, useLocation } from "react-router";
import { AutocompleteArrayInput } from "@/components/admin/autocomplete-array-input";
import { AutocompleteInput } from "@/components/admin/autocomplete-input";
import { CreateButton } from "@/components/admin/create-button";
import { ExportButton } from "@/components/admin/export-button";
import { List } from "@/components/admin/list";
import { ReferenceInput } from "@/components/admin/reference-input";
import { FilterButton } from "@/components/admin/filter-form";
import { SearchInput } from "@/components/admin/search-input";

import { DataImportButton } from "../dataImport/DataImportButton";
import { useConfigurationContext } from "../root/ConfigurationContext";
import { TopToolbar } from "../layout/TopToolbar";
import { AccountManagerInput } from "../sales/AccountManagerInput";
import { DealArchivedList } from "./DealArchivedList";
import { DealCreate } from "./DealCreate";
import { DealEdit } from "./DealEdit";
import { DealEmpty } from "./DealEmpty";
import { DealListContent } from "./DealListContent";
import { DealShow } from "./DealShow";
import { OnlyMineInput } from "./OnlyMineInput";
import {
  PipelineSelector,
  PipelineStagesProvider,
  useSelectedPipeline,
} from "@/ddc/features/pipelineStages";

const DealList = () => {
  const desktop = useDesktop();
  const t = useText();
  const { identity } = useGetIdentity();
  const { dealCategories } = useConfigurationContext();
  const translate = useTranslate();
  const { canAccess: canAccessSalesList, isPending } = useCanAccess({
    resource: "sales",
    action: "list",
  });

  const { selected: pipelineId } = useSelectedPipeline();
  if (!identity) return null;

  const dealFilters = [
    <SearchInput source="q" alwaysOn />,
    <ReferenceInput source="company_id" reference="companies">
      <AutocompleteInput
        label={false}
        placeholder={translate("resources.deals.fields.company_id")}
      />
    </ReferenceInput>,
    <WrapperField
      source="categories@ov"
      label="resources.deals.fields.categories"
    >
      <AutocompleteArrayInput
        source="categories@ov"
        label={false}
        placeholder={translate("resources.deals.fields.categories")}
        // deals having any of the selected categories
        parse={(values: string[]) =>
          values?.length
            ? `{${values.map((value) => `"${value}"`).join(",")}}`
            : undefined
        }
        format={(value?: string) => value?.match(/[^{}",]+/g) ?? []}
        choices={dealCategories}
        optionText="label"
        optionValue="value"
      />
    </WrapperField>,
    ...(isPending
      ? []
      : [
          canAccessSalesList ? (
            <AccountManagerInput source="sales_id" alwaysOn />
          ) : (
            <OnlyMineInput source="sales_id" alwaysOn />
          ),
        ]),
  ];

  return (
    <PipelineStagesProvider pipelineId={pipelineId}>
      <section className={desktop ? "sales-pipeline" : "contents"}>
        <List
          disableBreadcrumb={desktop}
          title={
            desktop ? (
              <span className="ag-title">
                {t("โอกาสการขาย", "Sales pipeline")}
              </span>
            ) : undefined
          }
          perPage={100}
          filter={{
            "archived_at@is": null,
            ...(pipelineId ? { pipeline_id: pipelineId } : {}),
          }}
          sort={{ field: "index", order: "DESC" }}
          filters={dealFilters}
          actions={<DealActions />}
          pagination={null}
        >
          <DealLayout />
        </List>
      </section>
    </PipelineStagesProvider>
  );
};

const DealLayout = () => {
  const desktop = useDesktop();
  const location = useLocation();
  const matchCreate = matchPath("/deals/create", location.pathname);
  const matchShow = matchPath("/deals/:id/show", location.pathname);
  const matchEdit = matchPath("/deals/:id", location.pathname);

  const { data, isPending, filterValues } = useListContext();
  const hasFilters = filterValues && Object.keys(filterValues).length > 0;

  if (isPending) return null;
  if (!data?.length && !hasFilters && !desktop)
    return (
      <>
        <DealEmpty>
          <DealShow open={!!matchShow} id={matchShow?.params.id} />
          <DealArchivedList />
        </DealEmpty>
      </>
    );

  return (
    <div className="w-full">
      <DesignSlots page="deals">
        <DealListContent />
        <DealArchivedList />
      </DesignSlots>
      {desktop && !data?.length && !hasFilters && !matchCreate && <DealEmpty />}
      <DealCreate open={!!matchCreate} />
      <DealEdit open={!!matchEdit && !matchCreate} id={matchEdit?.params.id} />
      <DealShow open={!!matchShow} id={matchShow?.params.id} />
    </div>
  );
};

const DealActions = () => (
  <TopToolbar className="sales-tools">
    <PipelineSelector />
    <FilterButton />
    <CanAccess resource="deals" action="import">
      <DataImportButton resource="deals" />
    </CanAccess>
    <CanAccess resource="deals" action="export">
      <ExportButton />
    </CanAccess>
    <CanAccess resource="deals" action="create">
      <CreateButton label="resources.deals.action.new" />
    </CanAccess>
  </TopToolbar>
);

/**
 *
 * Used so that label of filters can be inferred for the select display,
 * but not be displayed when showing the input.
 */
const WrapperField = ({ children }: InputProps & { children: ReactNode }) =>
  children;

export default DealList;
