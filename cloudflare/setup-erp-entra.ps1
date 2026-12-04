#requires -Version 5.1
<#
.SYNOPSIS
Inspect or register the DDC CRM service application for Dynamics ERP OData reads.
.DESCRIPTION
Run -AuditOnly (default), then -Register, then -InstallWorkerCredentials as needed.
Use an Azure CLI user session signed in to the DDC tenant. The install step also
requires Wrangler authentication and may publish a new production Worker revision.
Run writes from one administrator workstation at a time. Entra and Cloudflare
do not share a transaction. An ambiguous write requires inspection before retry.
In Finance and Operations, map the printed application ID to a dedicated user
with read privileges via System administration > Setup > Microsoft Entra applications.
https://learn.microsoft.com/dynamics365/fin-ops-core/dev-itpro/data-entities/services-home-page#register-your-external-application
https://learn.microsoft.com/entra/identity-platform/v2-oauth2-client-creds-grant-flow
Microsoft Graph application registration and credential API:
https://learn.microsoft.com/graph/tutorial-applications-basics
https://learn.microsoft.com/graph/api/application-addpassword
https://developers.cloudflare.com/workers/configuration/secrets/
#>
[CmdletBinding(DefaultParameterSetName = 'Audit')]
param(
    [Parameter(ParameterSetName = 'Audit')][switch]$AuditOnly,
    [Parameter(Mandatory, ParameterSetName = 'Register')][switch]$Register,
    [Parameter(Mandatory, ParameterSetName = 'Install')][switch]$InstallWorkerCredentials,
    [string]$AzureCli = 'az'
)
$ErrorActionPreference = 'Stop'
$DebugPreference = 'SilentlyContinue'
$VerbosePreference = 'SilentlyContinue'
$tenantId = 'b9313e4a-150a-4e58-80cc-70b179e603f5'
$resourceAppId = '00000015-0000-0000-c000-000000000000'
$cfAccount = '13f823d1254d04a12dac27f9d73b8394'
# Recognize the existing DDC client without modifying its earlier registration.
$legacyClientId = 'fe1a986e-9821-401d-a348-ec8d69035e43'
$legacyCallback = 'https://ddc-crm.ddc-booth-operations.workers.dev/'
$legacyMcpScope = 'ca7b9cd2-83c3-4428-9317-3ac5aafe84f8'
$appName = 'DDC CRM'
$keyLabel = 'DDC CRM production Worker ERP OAuth'
$repo = Split-Path -Parent $PSScriptRoot
$wantedNames = @('ERP_TENANT_ID', 'ERP_CLIENT_ID', 'ERP_CLIENT_SECRET')

function Invoke-Graph([string]$Method, [string]$Path, $Body) {
    $options = @{
        Uri = 'https://graph.microsoft.com/v1.0/' + $Path
        Method = $Method
        Headers = @{ Authorization = 'Bearer ' + $graphToken }
        MaximumRedirection = 0
        TimeoutSec = 30
    }
    if ($null -ne $Body) {
        $options.ContentType = 'application/json'
        $options.Body = ConvertTo-Json $Body -Depth 10 -Compress
    }
    try { Invoke-RestMethod @options -Verbose:$false -Debug:$false }
    catch {
        $status = if ($_.Exception.Response) { [int]$_.Exception.Response.StatusCode } else { 'unavailable' }
        throw "Microsoft Graph $Method failed (HTTP $status). Run the audit before retrying a write."
    }
}

function Get-One([string]$Collection, [string]$Filter, [string]$Select) {
    $query = '{0}?$filter={1}&$select={2}&$top=2' -f $Collection, [Uri]::EscapeDataString($Filter), $Select
    $page = Invoke-Graph GET $query
    if ($null -eq $page.value) { throw "Microsoft Graph returned an invalid $Collection response." }
    if ($page.value.Count -gt 1 -or $page.'@odata.nextLink') { throw "Ambiguous $Collection match. Review in Microsoft Entra." }
    if ($page.value.Count -eq 1) { return $page.value[0] }
}

function Assert-App($App) {
    $webUrls = @($App.web.redirectUris | Where-Object { $_ })
    $resources = @($App.requiredResourceAccess | Where-Object { $_ })
    $access = @($resources | ForEach-Object { $_.resourceAccess } | Where-Object { $_ })
    $knownRedirect = $App.appId -eq $legacyClientId -and $webUrls.Count -eq 1 -and $webUrls[0] -ceq $legacyCallback
    $knownScope = $App.appId -eq $legacyClientId -and $resources.Count -eq 1 -and
        $resources[0].resourceAppId -eq $resourceAppId -and $access.Count -eq 1 -and
        $access[0].id -eq $legacyMcpScope -and $access[0].type -ceq 'Scope'
    if ($App.displayName -cne $appName -or $App.signInAudience -ne 'AzureADMyOrg' -or
        !($App.appId -as [guid]) -or !($App.id -as [guid]) -or
        ($webUrls.Count -gt 0 -and !$knownRedirect) -or
        $App.web.implicitGrantSettings.enableAccessTokenIssuance -or $App.web.implicitGrantSettings.enableIdTokenIssuance -or
        $App.spa.redirectUris -or $App.publicClient.redirectUris -or $App.isFallbackPublicClient -or
        ($resources.Count -gt 0 -and !$knownScope)) {
        throw 'The DDC CRM application has an unexpected audience, client type, redirect or API permission. Inspect the registration before continuing.'
    }
}

function Invoke-Wrangler([string]$Command, [string]$Payload) {
    # The command consists exclusively of internal constants. Secret data travels on stdin.
    $start = New-Object System.Diagnostics.ProcessStartInfo
    $start.FileName = $nodePath
    $start.Arguments = '"node_modules/wrangler/bin/wrangler.js" ' + $Command + ' --config "wrangler.jsonc"'
    $start.WorkingDirectory = $repo
    $start.UseShellExecute = $false
    $start.CreateNoWindow = $true
    $start.RedirectStandardInput = $true
    $start.RedirectStandardOutput = $true
    $start.RedirectStandardError = $true
    $start.EnvironmentVariables['CLOUDFLARE_ACCOUNT_ID'] = $cfAccount
    $start.EnvironmentVariables['CLOUDFLARE_API_BASE_URL'] = 'https://api.cloudflare.com/client/v4'
    $start.EnvironmentVariables['WRANGLER_WRITE_LOGS'] = 'false'
    $start.EnvironmentVariables['WRANGLER_LOG_SANITIZE'] = 'true'
    $start.EnvironmentVariables['WRANGLER_LOG'] = 'log'
    $start.EnvironmentVariables['WRANGLER_SEND_METRICS'] = 'false'
    $start.EnvironmentVariables['CI'] = 'true'
    $start.EnvironmentVariables.Remove('CLOUDFLARE_ENV')
    $process = New-Object System.Diagnostics.Process
    $process.StartInfo = $start
    try {
        if (!$process.Start()) { throw 'Wrangler did not start.' }
        $output = $process.StandardOutput.ReadToEndAsync()
        $errors = $process.StandardError.ReadToEndAsync()
        if ($Payload) {
            $utf8 = [Text.Encoding]::UTF8.GetBytes($Payload)
            try {
                $pipe = $process.StandardInput.BaseStream
                $pipe.Write($utf8, 0, $utf8.Length)
                $pipe.Close()
            } finally { [Array]::Clear($utf8, 0, $utf8.Length) }
        } else { $process.StandardInput.Close() }
        if (!$process.WaitForExit(90000)) { throw 'Wrangler timed out. Inspect the live state before retrying.' }
        $null = $errors.GetAwaiter().GetResult()
        if ($process.ExitCode -ne 0) { throw 'Wrangler failed. Verify the canonical Worker, account and credentials before retrying.' }
        if (!$Payload) { return $output.GetAwaiter().GetResult() }
    } finally { $process.Dispose() }
}

function Get-WorkerSecretNames {
    $raw = Invoke-Wrangler 'secret list --name ddc-crm --format json'
    if (!$raw -or !$raw.TrimStart().StartsWith('[')) { throw 'Invalid Worker secret inventory.' }
    $rows = ConvertFrom-Json $raw -ErrorAction Stop
    foreach ($row in $rows) {
        if (!$row.name) { throw 'Invalid Worker secret name.' }
        if ($wantedNames -ccontains $row.name) { $row.name }
    }
}

$az = (Get-Command -Name $AzureCli -CommandType Application -ErrorAction SilentlyContinue | Select-Object -First 1).Source
if (!$az) { throw 'Azure CLI is unavailable. Install Microsoft Azure CLI or pass -AzureCli with its full path.' }
$previousAzLog = [Environment]::GetEnvironmentVariable('AZURE_LOGGING_ENABLE_LOG_FILE')
try {
    $env:AZURE_LOGGING_ENABLE_LOG_FILE = 'no'
    $active = & $az account show --only-show-errors --output json 2>$null
    if ($LASTEXITCODE -ne 0) { throw "Sign in first using az login --tenant $tenantId --allow-no-subscriptions." }
    $account = ($active -join "`n") | ConvertFrom-Json
    if ($account.tenantId -ne $tenantId -or $account.environmentName -ne 'AzureCloud' -or $account.user.type -ne 'user') {
        throw 'The active Azure CLI account must be a signed-in user in the DDC public-cloud tenant.'
    }
    $tokenJson = & $az account get-access-token --tenant $tenantId --resource-type ms-graph --only-show-errors --output json 2>$null
    if ($LASTEXITCODE -ne 0) { throw 'Azure CLI could not obtain a Microsoft Graph token for DDC.' }
    try { $identity = ($tokenJson -join "`n") | ConvertFrom-Json }
    catch { throw 'Azure CLI returned an unreadable Graph token response.' }
    $graphToken = $identity.accessToken
    if ($identity.tenant -ne $tenantId -or !$graphToken) { throw 'The Graph sign-in did not return the required DDC tenant.' }
} finally {
    [Environment]::SetEnvironmentVariable('AZURE_LOGGING_ENABLE_LOG_FILE', $previousAzLog)
    $identity = $null
    $tokenJson = $null
}

function Invoke-DdcSetup {
    $resource = Get-One servicePrincipals "appId eq '$resourceAppId'" 'appId,accountEnabled'
    if ($resource.appId -ne $resourceAppId -or !$resource.accountEnabled) {
        throw 'The Microsoft Dynamics ERP service principal is missing or disabled in the DDC tenant.'
    }
    $fields = 'id,appId,displayName,signInAudience,web,spa,publicClient,isFallbackPublicClient,requiredResourceAccess,passwordCredentials'
    $app = Get-One applications "displayName eq '$appName'" $fields
    if (!$app -and $Register) {
        $body = @{
            displayName = $appName; signInAudience = 'AzureADMyOrg'; isFallbackPublicClient = $false
            requiredResourceAccess = @()
        }
        $created = Invoke-Graph POST 'applications' $body
        if (!($created.id -as [guid])) { throw 'Registration outcome unknown. Audit before retrying.' }
        $app = Invoke-Graph GET ('applications/{0}?$select={1}' -f $created.id, $fields)
    }
    if (!$app) {
        if ($InstallWorkerCredentials) { throw 'Register the DDC CRM application before installing credentials.' }
        Write-Output 'DDC tenant and Dynamics ERP principal verified. DDC CRM registration absent.'
        return
    }
    Assert-App $app
    $clientId = $app.appId
    Write-Output "DDC CRM registration verified. Application (client) ID: $clientId"
    $principal = Get-One servicePrincipals "appId eq '$clientId'" 'id,appId,accountEnabled'
    if (!$principal -and $Register) { $principal = Invoke-Graph POST 'servicePrincipals' @{ appId = $clientId } }
    if (!$principal -or $principal.appId -ne $clientId -or !$principal.accountEnabled) {
        if (!$Register -and !$InstallWorkerCredentials) { Write-Output 'Home-tenant service principal missing or disabled.'; return }
        throw 'An enabled home-tenant DDC CRM service principal is required.'
    }
    Write-Output 'Home-tenant service principal verified. In ERP System administration > Setup > Microsoft Entra applications, map the client ID to a dedicated read-only service user.'
    if (!$InstallWorkerCredentials) { return }

    $nodePath = (Get-Command node -CommandType Application -ErrorAction Stop | Select-Object -First 1).Source
    if (!(Test-Path -LiteralPath (Join-Path $repo 'node_modules/wrangler/bin/wrangler.js'))) { throw 'Install the canonical CRM dependencies before running Wrangler.' }
    $configText = Get-Content -LiteralPath (Join-Path $repo 'wrangler.jsonc') -Raw
    if ($configText -notmatch '"name"\s*:\s*"ddc-crm"' -or
        ($configText -match '"account_id"\s*:\s*"([^"]+)"' -and $Matches[1] -ne $cfAccount)) { throw 'Canonical Wrangler configuration mismatch.' }
    $who = ConvertFrom-Json (Invoke-Wrangler 'whoami --json')
    if (!$who.loggedIn -or @($who.accounts | Where-Object { $_.id -eq $cfAccount }).Count -ne 1) { throw 'Wrangler cannot verify the canonical Cloudflare account.' }
    $deploymentJson = Invoke-Wrangler 'deployments list --name ddc-crm --json'
    if (!$deploymentJson.TrimStart().StartsWith('[') -or !(ConvertFrom-Json $deploymentJson)) { throw 'Existing ddc-crm production deployment could not be verified.' }
    $installed = @(Get-WorkerSecretNames)
    if ($installed.Count -eq 3) {
        $valid = @($app.passwordCredentials | Where-Object {
            $_.endDateTime -and [DateTimeOffset]::Parse($_.endDateTime) -gt [DateTimeOffset]::UtcNow
        })
        if (!$valid.Count) { throw 'Worker credentials exist but this Entra application has no unexpired password. Verify the configured application before rotating.' }
        Write-Output 'All three Worker names exist. Their values are write-only. Verify application access by loading ERP data in the CRM dashboard.'
        return
    }
    if ($installed.Count -gt 0) { throw 'Partial Worker credentials exist. Review the existing bindings before changing them.' }
    if (@($app.passwordCredentials | Where-Object { $_.displayName -ceq $keyLabel }).Count) {
        throw 'A previous Worker credential exists in Entra. Inspect it and the Worker bindings before issuing another.'
    }
    try {
        $password = Invoke-Graph POST "applications/$($app.id)/addPassword" @{
            passwordCredential = @{ displayName = $keyLabel; endDateTime = [DateTime]::UtcNow.AddMonths(6).ToString('o') }
        }
        if (!$password.secretText) { throw 'Microsoft did not return a secret value.' }
        $payload = ConvertTo-Json -Compress @{ ERP_TENANT_ID = $tenantId; ERP_CLIENT_ID = $clientId; ERP_CLIENT_SECRET = $password.secretText }
        Invoke-Wrangler 'secret bulk --name ddc-crm' $payload
        if (@(Get-WorkerSecretNames).Count -ne 3) { throw 'Worker secret names were not confirmed.' }
        Write-Output "Worker credential names verified. Entra credential expiry: $($password.endDateTime). Test the ERP dashboard in CRM."
    } catch {
        throw 'Credential installation was not confirmed. Inspect Entra credential metadata and Worker secret names before another attempt. No rollback was attempted.'
    } finally {
        $payload = $null
        $password = $null
    }
}

$mutex = $null
try {
    if ($Register -or $InstallWorkerCredentials) {
        $mutex = New-Object Threading.Mutex($false, 'Local\DDC-CRM-Entra-ERP-bootstrap')
        try { $acquired = $mutex.WaitOne(0) } catch [Threading.AbandonedMutexException] { $acquired = $true }
        if (!$acquired) { throw 'Another DDC CRM bootstrap is active on this workstation.' }
    }
    Invoke-DdcSetup
} finally {
    $graphToken = $null
    if ($mutex) {
        if ($acquired) { $mutex.ReleaseMutex() }
        $mutex.Dispose()
    }
}
