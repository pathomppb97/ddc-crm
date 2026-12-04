/** Enable the ERP workspace explicitly when the integration phase begins. */
export const ERP_ENABLED = import.meta.env.VITE_ENABLE_ERP === "true";

/** Opt in to live ERP reads separately from the CRM remote workspace. */
export const ERP_READ_ENABLED = import.meta.env.VITE_ENABLE_ERP_READ === "true";

/** Keep ERP contracts and stored data while hiding their application surfaces. */
export const isResourceEnabled = (name: string) =>
  ERP_ENABLED || !name.startsWith("erp_");

export const requireErpEnabled = () => {
  if (!ERP_ENABLED) throw new Error("ERP integration is disabled");
};
