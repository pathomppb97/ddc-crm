# LAN Demo accounts

The Demo frontend uses Node.js 24 and the Vite Demo configuration for account
authentication. CRM demo records still persist in each browser's IndexedDB.
Accounts, role assignments and sessions live in SQLite on the host. Only the
account API enforces its authorization on the server. Demo record permissions
are handled by the existing browser data provider.

## Run

From `ddc-crm`, run `npm run build:demo` followed by `npm run serve:team`.
Open the network address printed by Vite from the test device. Keep the host
process running. The service uses port 5180 and should be reachable only from
the trusted test network. The default LAN launcher serves HTTP. Use an HTTPS
deployment and a server-backed CRM data provider for real credentials and data.

## Accounts

Open **LAN Demo account** in the CRM user menu to change the signed-in account's
password. The Super Admin can also create accounts, assign a role, reset a
password to the username, and enable or disable an account. New employee
accounts initially use the username as the password. The server invalidates
sessions on reset, a role change, or disabling an account.

To initialize another Demo host, set `DDC_LAN_ADMIN_PASSWORD` in the host's
process environment for the bootstrap command and run
`node demo/lan-accounts.mjs bootstrap admin` from `ddc-crm`. Clear the
environment variable after the command. Bootstrap does not replace an
existing Super Admin.

The default database is `.lan-demo/accounts.sqlite` under `ddc-crm`. Keep
this file outside shared directories and source control. To back it up, stop
the host before copying the database to protected storage. An operator can
set `DDC_LAN_ACCOUNTS_DB` to choose a separate database path.

## Customer directory

The Demo applies the customer directory from
`DDC_Customer_Segmentation_2026.xlsx` to each browser on first open after a
release containing a new workbook version. The import preserves existing CRM
IDs, user-edited names and groups, and other records. It fills missing groups
from workbook evidence, replaces ERP placeholder labels when the workbook
identifies the account, and retains unresolved ERP codes without assigning
them to a group. Unambiguous sugar mill survey records can also fill missing
groups. The previous browser snapshot is kept for an existing workspace.

Rebuild the evidence snapshot with
`python scripts/import-customer-segmentation.py <workbook-path> src/ddc/data/customerSegmentation2026.json`.
Rebuild and serve the Demo afterward. The import attaches workbook row
evidence to customer records and does not create invoices or sales orders.

## Cloudflare remote evaluation

Run a [Cloudflare Quick Tunnel](https://developers.cloudflare.com/tunnel/get-started/quick-tunnels/)
with `--url http://127.0.0.1:5182`. Omitting `--allowed-mail` gives users
one CRM sign-in. Only the standalone login page is available anonymously.
CRM files and data are served after the host validates a remote session.
Use `--allowed-mail` if an additional Cloudflare email check is desired.

Set `DDC_LAN_TUNNEL_ORIGIN` to the exact generated HTTPS origin, without a
trailing slash. Run
`npm exec -- vite preview --config vite.demo.config --host 127.0.0.1 --port 5182 --strictPort`
from `ddc-crm` in that process environment. This preview accepts the configured
hostname and issues Secure CRM session cookies. Keep the connector and this
loopback preview running for the duration of the test. They can be stopped
independently of the LAN listener on port 5180.

Remote accounts require a password of at least 12 characters different from
the username. Users with an initial password can set a new password under
**LAN Demo account** while connected to the LAN. The remote session cookie
uses a separate token namespace from LAN sessions.

Verify that unauthenticated requests for the application bundle, workbook
files, and account-management API return HTTP 401. Check that these resources
remain inaccessible after signing out. A new tunnel hostname opens a separate
browser-local workspace; LAN accounts are shared through the host database,
while browser-local CRM edits stay with their original hostname.
