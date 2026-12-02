param([string]$Target='preview')
$ErrorActionPreference='Stop'
$auth=Get-Content "$env:APPDATA/com.vercel.cli/Data/auth.json" -Raw | ConvertFrom-Json
$deploy=Get-Content ".local/deploy-$Target.json" -Raw | ConvertFrom-Json
$r=Invoke-RestMethod -Uri "https://api.vercel.com/v13/deployments/$($deploy.id)?teamId=team_D0hyBfr3MIcB7lPfDxNtY9H5" -Headers @{Authorization="Bearer $($auth.token)"} -TimeoutSec 30
$r | Select-Object id,url,readyState,target,errorCode,errorMessage,alias
if($r.readyState -eq 'ERROR'){$logs=Invoke-RestMethod -Uri "https://api.vercel.com/v3/deployments/$($deploy.id)/events?teamId=team_D0hyBfr3MIcB7lPfDxNtY9H5" -Headers @{Authorization="Bearer $($auth.token)"};$logs|ForEach-Object {$_.text}}
