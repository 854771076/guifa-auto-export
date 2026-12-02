$ErrorActionPreference='Stop'
$envRows=Get-Content -LiteralPath '.env.local' | Where-Object {$_ -match '^(NEXT_PUBLIC_SUPABASE_URL|NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY)='}
foreach($line in $envRows){
 $name,$value=$line -split '=',2
 $value=$value.Trim('"')
 $value | vercel env add $name --environment 'production,preview' --yes --force --project guifa-auto-export --scope awsless-projects
 if($LASTEXITCODE -ne 0){throw "Unable to set $name"}
}
