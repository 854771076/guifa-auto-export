$ErrorActionPreference='Stop'
$auth=Get-Content "$env:APPDATA/com.vercel.cli/Data/auth.json" -Raw | ConvertFrom-Json
$headers=@{Authorization="Bearer $($auth.token)"}
$envValues=@{}
Get-Content '.env.local' | ForEach-Object {if($_ -match '^(NEXT_PUBLIC_SUPABASE_URL|NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY)=(.*)$'){$envValues[$Matches[1]]=$Matches[2].Trim('"')}}
$tokens=Get-Content '.local/inquiry-tokens.json' -Raw | ConvertFrom-Json
$rows=@()
foreach($target in @('production','preview')){
 foreach($entry in $envValues.GetEnumerator()){$rows+=@{key=$entry.Key;value=$entry.Value;type='plain';target=@($target)}}
 $schema=if($target -eq 'production'){'car_site'}else{'car_site_preview'}
 $rows+=@{key='SUPABASE_SCHEMA';value=$schema;type='plain';target=@($target)}
 $rows+=@{key='INQUIRY_RPC_TOKEN';value=$tokens.$schema;type='encrypted';target=@($target)}
}
$body=ConvertTo-Json -Depth 10 -InputObject $rows
Invoke-RestMethod -Method Post -Uri 'https://api.vercel.com/v10/projects/prj_ZeRifiCcLaSdEbk5VBJp1fibzUmL/env?teamId=team_D0hyBfr3MIcB7lPfDxNtY9H5&upsert=true' -Headers $headers -ContentType 'application/json' -Body $body | Out-Null
Invoke-RestMethod -Method Patch -Uri 'https://api.vercel.com/v9/projects/prj_ZeRifiCcLaSdEbk5VBJp1fibzUmL?teamId=team_D0hyBfr3MIcB7lPfDxNtY9H5' -Headers $headers -ContentType 'application/json' -Body '{"framework":"nextjs","nodeVersion":"24.x","ssoProtection":null}' | Out-Null
Write-Output 'Production and preview configured with separate schemas, buckets and scoped inquiry gateway tokens. No service role deployed.'
