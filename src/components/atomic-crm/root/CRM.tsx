import type {
  CoreAdminProps,
  AuthProvider,
  DashboardComponent,
  LayoutComponent,
} from "ra-core";
import { CustomRoutes, localStorageStore, Resource } from "ra-core";
import { lazy, useEffect, useMemo } from "react";
import { Navigate, Route } from "react-router";
import { Admin } from "@/components/admin/admin";
import { ForgotPasswordPage } from "@/components/supabase/forgot-password-page";
import { SetPasswordPage } from "@/components/supabase/set-password-page";
import { OAuthConsentPage } from "@/components/supabase/oauth-consent-page";

import contacts from "../contacts";
import deals from "../deals";
import { SignupPage } from "../login/SignupPage";
import { ConfirmationRequired } from "../login/ConfirmationRequired";
import { ImportPage } from "../misc/ImportPage";
import { ChangelogPage } from "../misc/ChangelogPage";
import {
  getAuthProvider as defaultAuthProviderBuilder,
  getDataProvider as defaultDataProviderBuilder,
} from "../providers/supabase";
import sales from "../sales";
import { ProfilePage } from "../settings/ProfilePage";
import { SettingsPage } from "../settings/SettingsPage";
import {
  CONFIGURATION_STORE_KEY,
  type ConfigurationContextValue,
} from "./ConfigurationContext";
import type { CrmDataProvider } from "../providers/types";
import {
  defaultCompanySectors,
  defaultCurrency,
  defaultDarkModeLogo,
  defaultDealCategories,
  defaultDealPipelineStatuses,
  defaultDealStages,
  defaultLightModeLogo,
  defaultNoteStatuses,
  defaultTaskTypes,
  defaultTitle,
} from "./defaultConfiguration";
import { ddcI18nProvider as defaulti18nProvider } from "@/ddc/i18n/i18nProvider";
import { StartPage } from "../login/StartPage.tsx";
import { DdcLayout } from "@/ddc/layout/DdcLayout";
import { WorkCenter } from "@/ddc/features/WorkCenter";
import { Coverage } from "@/ddc/desktop/Coverage";
import { DdcDashboard } from "@/ddc/features/DdcDashboard";
import { FieldVisitPage } from "@/ddc/features/field/FieldVisitPage";
import { PartCatalogPage } from "@/ddc/features/field/PartCatalogPage";
import { WorkspacePageView } from "@/ddc/pages/WorkspacePageView";
import { VisitsHub } from "@/ddc/features/visits/VisitsHub";
import { ErpAdminPage } from "@/ddc/features/ErpAdminPage";
import { PermissionsPage } from "@/ddc/features/PermissionsPage";
import { SettingsHub } from "@/ddc/features/settings/SettingsHub";
import { CRM_SETTINGS_PATH } from "@/ddc/features/settings/settingsLinks";
import { LanAccountsPage } from "@/ddc/features/LanAccountsPage";
import { lanAccountsEnabled } from "@/ddc/providers/lanAuth";
import { remoteWorkspaceEnabled } from "@/ddc/providers/remoteWorkspace";
import { DdcContactList } from "@/ddc/features/contacts/DdcContactList";
import { DdcContactShow } from "@/ddc/features/contacts/DdcContactShow";
import {
  ddcResourceElements,
  ddcSupportResources,
} from "@/ddc/resources/ddcResources";

const defaultStore = localStorageStore(undefined, "CRM");
const FulfillmentPage = lazy(() =>
  import("@/ddc/features/fulfillment/FulfillmentPage").then((module) => ({
    default: module.FulfillmentPage,
  })),
);

export type CRMProps = {
  dataProvider?: CrmDataProvider;
  authProvider?: AuthProvider;
  i18nProvider?: CoreAdminProps["i18nProvider"];
  disableTelemetry?: boolean;
  store?: CoreAdminProps["store"];
  dashboard?: DashboardComponent;
  layout?: LayoutComponent;
} & Partial<ConfigurationContextValue>;

/**
 * CRM Component
 *
 * This component sets up and renders the main CRM application using `ra-core`. It provides
 * default configurations and themes but allows for customization through props. The component
 * seeds the store with any custom prop values for backwards compatibility.
 *
 * @param {LabeledValue[]} companySectors - The list of company sectors used in the application.
 * @param {string} currency - The ISO 4217 currency code used to format monetary values (e.g. "USD", "EUR", "GBP").
 * @param {RaThemeOptions} darkTheme - The theme to use when the application is in dark mode.
 * @param {LabeledValue[]} dealCategories - The categories of deals used in the application.
 * @param {string[]} dealPipelineStatuses - The statuses of deals in the pipeline used in the application.
 * @param {DealStage[]} dealStages - The stages of deals used in the application.
 * @param {RaThemeOptions} lightTheme - The theme to use when the application is in light mode.
 * @param {string} darkModeLogo - Logo shown in dark mode and on the auth pages. Must be an imported asset, an absolute URL, or a data URI — never a route-relative path like "./logos/x.svg", which breaks on nested routes such as /oauth/consent (issue #291).
 * @param {string} lightModeLogo - Logo shown in light mode. Same rule as darkModeLogo: imported asset, absolute URL, or data URI only.
 * @param {NoteStatus[]} noteStatuses - The statuses of notes used in the application.
 * @param {LabeledValue[]} taskTypes - The types of tasks used in the application.
 * @param {string} title - The title of the CRM application.
 *
 * @returns {JSX.Element} The rendered CRM application.
 *
 * @example
 * // Basic usage of the CRM component
 * import { CRM } from '@/components/atomic-crm/dashboard/CRM';
 *
 * const App = () => (
 *     <CRM
 *         darkModeLogo="https://example.com/logo-dark.svg"
 *         lightModeLogo="https://example.com/logo-light.svg"
 *         title="My Custom CRM"
 *         lightTheme={{
 *             ...defaultTheme,
 *             palette: {
 *                 primary: { main: '#0000ff' },
 *             },
 *         }}
 *     />
 * );
 *
 * export default App;
 */
export const CRM = ({
  companySectors = defaultCompanySectors,
  currency = defaultCurrency,
  dealCategories = defaultDealCategories,
  dealPipelineStatuses = defaultDealPipelineStatuses,
  dealStages = defaultDealStages,
  darkModeLogo = defaultDarkModeLogo,
  lightModeLogo = defaultLightModeLogo,
  noteStatuses = defaultNoteStatuses,
  taskTypes = defaultTaskTypes,
  title = defaultTitle,
  dataProvider = defaultDataProviderBuilder(),
  authProvider = defaultAuthProviderBuilder(),
  i18nProvider = defaulti18nProvider,
  store = defaultStore,
  disableTelemetry,
  ...rest
}: CRMProps) => {
  useEffect(() => {
    if (
      disableTelemetry ||
      process.env.NODE_ENV !== "production" ||
      typeof window === "undefined" ||
      typeof window.location === "undefined" ||
      typeof Image === "undefined"
    ) {
      return;
    }
    const img = new Image();
    img.src = `https://atomic-crm-telemetry.marmelab.com/atomic-crm-telemetry?domain=${window.location.hostname}`;
  }, [disableTelemetry]);

  // Seed the store with CRM prop values if not already stored
  // (backwards compatibility for prop-based config)
  useEffect(() => {
    if (!store.getItem(CONFIGURATION_STORE_KEY)) {
      store.setItem(CONFIGURATION_STORE_KEY, {
        companySectors,
        currency,
        dealCategories,
        dealPipelineStatuses,
        dealStages,
        noteStatuses,
        taskTypes,
        title,
        darkModeLogo,
        lightModeLogo,
      } satisfies ConfigurationContextValue);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [store]);

  // on login, pre-fetch the configuration to avoid a flickering
  // when accessing the app for the first time
  const wrappedAuthProvider = useMemo<AuthProvider>(
    () => ({
      ...authProvider,
      login: async (params: any) => {
        const result = await authProvider.login(params);
        try {
          const config = await dataProvider.getConfiguration();
          if (Object.keys(config).length > 0) {
            store.setItem(CONFIGURATION_STORE_KEY, config);
          }
        } catch {
          // Non-critical: config will load via useConfigurationLoader
        }
        return result;
      },
      handleCallback: async (params: any) => {
        if (!authProvider.handleCallback) {
          throw new Error(
            "handleCallback is not implemented in the authProvider",
          );
        }
        const result = await authProvider.handleCallback(params);
        try {
          const config = await dataProvider.getConfiguration();
          if (Object.keys(config).length > 0) {
            store.setItem(CONFIGURATION_STORE_KEY, config);
          }
        } catch {
          // Non-critical: config will load via useConfigurationLoader
        }
        return result;
      },
      logout: async (params: any) => {
        try {
          store.removeItem(CONFIGURATION_STORE_KEY);
        } catch {
          // Ignore
        }
        return authProvider.logout(params);
      },
    }),
    [authProvider, dataProvider, store],
  );

  // Unified Desktop + Mobile responsive DDC CRM shell:
  // Keeps every DDC module and the Mobile-First Field Sales flow available on all screens.
  return (
    <DesktopAdmin
      dataProvider={dataProvider}
      authProvider={wrappedAuthProvider}
      i18nProvider={i18nProvider}
      store={store}
      loginPage={StartPage}
      requireAuth
      disableTelemetry
      {...rest}
    />
  );
};

const ManageAccounts = () => <Navigate to="/lan-account?manage=1" replace />;

const DesktopAdmin = (
  props: CoreAdminProps & {
    dashboard?: DashboardComponent;
    layout?: LayoutComponent;
  },
) => {
  return (
    <Admin
      layout={props.layout ?? DdcLayout}
      dashboard={props.dashboard ?? DdcDashboard}
      {...props}
    >
      <CustomRoutes noLayout>
        {!lanAccountsEnabled && (
          <Route path={SignupPage.path} element={<SignupPage />} />
        )}
        {!lanAccountsEnabled && (
          <Route
            path={ConfirmationRequired.path}
            element={<ConfirmationRequired />}
          />
        )}
        {!lanAccountsEnabled && (
          <Route path={SetPasswordPage.path} element={<SetPasswordPage />} />
        )}
        {!lanAccountsEnabled && (
          <Route
            path={ForgotPasswordPage.path}
            element={<ForgotPasswordPage />}
          />
        )}
        <Route path={OAuthConsentPage.path} element={<OAuthConsentPage />} />
      </CustomRoutes>

      <CustomRoutes>
        {remoteWorkspaceEnabled && (
          <Route path="/work" element={<WorkCenter />} />
        )}
        {remoteWorkspaceEnabled && (
          <Route path="/fulfillment" element={<FulfillmentPage />} />
        )}
        {lanAccountsEnabled && (
          <Route path="/lan-account" element={<LanAccountsPage />} />
        )}
        <Route path="/coverage" element={<Coverage />} />
        <Route path="/analytics" element={<DdcDashboard />} />
        <Route path="/reports" element={<DdcDashboard />} />
        <Route path={FieldVisitPage.path} element={<FieldVisitPage />} />
        <Route
          path="/timeline"
          element={<VisitsHub defaultView="timeline" />}
        />
        <Route path={PartCatalogPage.path} element={<PartCatalogPage />} />
        <Route path="/pages/:slug" element={<WorkspacePageView />} />
        <Route path={ProfilePage.path} element={<ProfilePage />} />
        <Route path={SettingsHub.path} element={<SettingsHub />} />
        <Route path={CRM_SETTINGS_PATH} element={<SettingsPage />} />
        <Route path={ImportPage.path} element={<ImportPage />} />
        <Route path={ChangelogPage.path} element={<ChangelogPage />} />
        <Route path={VisitsHub.path} element={<VisitsHub />} />
        <Route path={ErpAdminPage.path + "/*"} element={<ErpAdminPage />} />
        <Route path={PermissionsPage.path} element={<PermissionsPage />} />
      </CustomRoutes>
      <Resource name="deals" {...deals} />
      <Resource
        name="contacts"
        {...contacts}
        list={DdcContactList}
        show={DdcContactShow}
      />
      {ddcResourceElements()}
      {ddcSupportResources}
      <Resource name="contact_notes" />
      <Resource name="deal_notes" />
      <Resource name="tasks" />
      <Resource
        name="sales"
        {...(remoteWorkspaceEnabled
          ? {
              list: ManageAccounts,
              create: ManageAccounts,
              show: ManageAccounts,
              edit: ManageAccounts,
              recordRepresentation: (record: Record<string, unknown>) =>
                [record.first_name, record.last_name]
                  .filter(Boolean)
                  .join(" ")
                  .trim() || String(record.username || "#" + record.id),
            }
          : sales)}
      />
      <Resource name="tags" />
    </Admin>
  );
};
