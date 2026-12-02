param([string]$SiteUrl)
$ErrorActionPreference='Stop'
Add-Type @'
using System;using System.Runtime.InteropServices;
public class CarCredential {
 [StructLayout(LayoutKind.Sequential,CharSet=CharSet.Unicode)] public struct CREDENTIAL { public uint Flags;public uint Type;public string TargetName;public string Comment;public System.Runtime.InteropServices.ComTypes.FILETIME LastWritten;public uint CredentialBlobSize;public IntPtr CredentialBlob;public uint Persist;public uint AttributeCount;public IntPtr Attributes;public string TargetAlias;public string UserName; }
 [DllImport("advapi32.dll",EntryPoint="CredReadW",CharSet=CharSet.Unicode,SetLastError=true)] static extern bool CredRead(string target,uint type,uint flags,out IntPtr credential);
 [DllImport("advapi32.dll")] static extern void CredFree(IntPtr ptr);
 public static string Read(){IntPtr p;if(!CredRead("Supabase CLI:supabase",1,0,out p))throw new Exception("Stored Supabase credential unavailable");try{var c=(CREDENTIAL)Marshal.PtrToStructure(p,typeof(CREDENTIAL));byte[] b=new byte[c.CredentialBlobSize];Marshal.Copy(c.CredentialBlob,b,0,b.Length);return System.Text.Encoding.UTF8.GetString(b).TrimEnd('\0');}finally{CredFree(p);}}
}
'@
$token=[CarCredential]::Read()
$headers=@{Authorization="Bearer $token"}
$endpoint='https://api.supabase.com/v1/projects/dnxsksdoipdctstpqtsa/config/auth'
$existing=Invoke-RestMethod -Uri $endpoint -Headers $headers
$existing | ConvertTo-Json -Depth 20 | Set-Content -LiteralPath '.local/auth-config-backup.json'
if($SiteUrl){
 $urls=@($existing.uri_allow_list -split ',' | Where-Object {$_})
 $urls+=@("$SiteUrl/auth/callback","http://localhost:3000/auth/callback")
 $body=@{uri_allow_list=(($urls | Select-Object -Unique)-join ',')} | ConvertTo-Json
 Invoke-RestMethod -Method Patch -Uri $endpoint -Headers $headers -ContentType 'application/json' -Body $body | Out-Null
 Write-Output 'Added this application redirect URLs; existing Auth URL settings preserved.'
}else{Write-Output ('Existing redirect URL count: '+@($existing.uri_allow_list -split ',').Length)}
