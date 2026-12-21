import { Droppable } from "@hello-pangea/dnd";

import { useConfigurationContext } from "../root/ConfigurationContext";
import type { Deal } from "../types";
import { findDealLabel } from "./dealUtils";
import { DealCard } from "./DealCard";
import { useDealStages } from "@/ddc/features/pipelineStages";
import { useDesktop } from "@/ddc/desktop/useDesktop";
import { SalesStage } from "@/ddc/desktop/SalesPipeline";

export const DealColumn = ({
  stage,
  deals,
}: {
  stage: string;
  deals: Deal[];
}) => {
  // Unknown amounts are left out of the column total, never counted as 0
  const totalAmount = deals.reduce((sum, deal) => sum + (deal.amount ?? 0), 0);
  const { currency } = useConfigurationContext();
  const dealStages = useDealStages();
  const desktop = useDesktop();
  return (
    <div className="flex-1 pb-8">
      {desktop ? (
        <SalesStage
          stage={stage}
          name={findDealLabel(dealStages, stage) ?? stage}
          deals={deals}
        />
      ) : (
        <div className="flex flex-col items-center">
          <h3 className="text-base font-medium">
            {findDealLabel(dealStages, stage)}
          </h3>
          <p className="text-sm text-muted-foreground">
            {totalAmount.toLocaleString("en-US", {
              notation: "compact",
              style: "currency",
              currency,
              currencyDisplay: "narrowSymbol",
              minimumSignificantDigits: 3,
            })}
          </p>
        </div>
      )}
      <Droppable droppableId={stage}>
        {(droppableProvided, snapshot) => (
          <div
            ref={droppableProvided.innerRef}
            {...droppableProvided.droppableProps}
            className={`flex flex-col rounded-2xl mt-2 gap-2 ${
              snapshot.isDraggingOver ? "bg-muted" : ""
            }`}
          >
            {deals.map((deal, index) => (
              <DealCard key={deal.id} deal={deal} index={index} />
            ))}
            {droppableProvided.placeholder}
          </div>
        )}
      </Droppable>
    </div>
  );
};
