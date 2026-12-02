param([ValidateSet('preview','production')][string]$Target='preview')
$ErrorActionPreference='Stop'
$auth=Get-Content "$env:APPDATA/com.vercel.cli/Data/auth.json" -Raw | ConvertFrom-Json
$paths=@(rg --files src public)+@('package.json','package-lock.json','tsconfig.json','next.config.ts','next-env.d.ts','vercel.json')
$files=@($paths | ForEach-Object {@{file=$_.Replace('\','/');data=[Convert]::ToBase64String([IO.File]::ReadAllBytes((Join-Path $PWD $_)));encoding='base64'}})
$body=@{name='guifa-auto-export';project='prj_ZeRifiCcLaSdEbk5VBJp1fibzUmL';files=$files;projectSettings=@{framework='nextjs';nodeVersion='24.x';installCommand='npm ci';buildCommand='npm run build'}}
if($Target -eq 'production'){$body.target='production'}
$result=Invoke-RestMethod -Method Post -Uri 'https://api.vercel.com/v13/deployments?teamId=team_D0hyBfr3MIcB7lPfDxNtY9H5&skipAutoDetectionConfirmation=1' -Headers @{Authorization="Bearer $($auth.token)"} -ContentType 'application/json' -Body ($body | ConvertTo-Json -Depth 12 -Compress) -TimeoutSec 120
$result | ConvertTo-Json -Depth 30 | Set-Content ".local/deploy-$Target.json"
$result | Select-Object id,url,readyState,target
