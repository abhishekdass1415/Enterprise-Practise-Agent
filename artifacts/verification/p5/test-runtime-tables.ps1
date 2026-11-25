$ErrorActionPreference='Stop'
. (Join-Path $PSScriptRoot 'tcp-table-reader.ps1')
function Row([int]$class,[string]$local='127.0.0.1',[string]$remote='0.0.0.0',[int]$port=11434){return [pscustomobject]@{Family=2;TableClass=$class;State=0;Owner=1234;LocalAddress=$local;LocalPort=$port;RemoteAddress=$remote;RemotePort=0}}
function Must-Block([object[]]$rows,[string]$name){$blocked=$false;try{$null=Assert-P5RuntimeTcpTables $rows 1234}catch{$blocked=$true};if(!$blocked){throw "Unsafe TCP fixture accepted: $name"}}
$null=Assert-P5RuntimeTcpTables @((Row 3),(Row 5)) 1234
Must-Block @() 'missing listener'
Must-Block @((Row 3 '0.0.0.0'),(Row 5 '0.0.0.0')) 'wildcard bind'
Must-Block @((Row 3 '127.0.0.1' '0.0.0.0' 11435),(Row 5 '127.0.0.1' '0.0.0.0' 11435)) 'wrong port'
Must-Block @((Row 3),(Row 5),(Row 4 '127.0.0.1' '192.0.2.1'),(Row 5 '127.0.0.1' '192.0.2.1')) 'nonloopback connection'
Must-Block @((Row 3),(Row 5),(Row 5 '127.0.0.1' '127.0.0.1' 12000)) 'unclassified endpoint'
Must-Block @((Row 3),(Row 3),(Row 5)) 'duplicate listener'
$wrong=Row 3;$wrong.Owner=4321
Must-Block @($wrong,(Row 5)) 'wrong owner'
'TCP observer predicates passed: 1 valid, 7 blocked cases'
