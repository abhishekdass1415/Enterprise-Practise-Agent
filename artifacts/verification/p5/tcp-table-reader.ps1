# Read-only IP Helper API observer, not an execution or network-isolation helper.
# https://learn.microsoft.com/en-us/windows/win32/api/iphlpapi/nf-iphlpapi-getextendedtcptable
# https://learn.microsoft.com/en-us/windows/win32/api/iprtrmib/ne-iprtrmib-tcp_table_class
if (!('P5TcpTableReader' -as [type])) {
Add-Type -TypeDefinition @'
using System;
using System.Collections.Generic;
using System.Net;
using System.Runtime.InteropServices;
public sealed class P5TcpRow {
  public int Family; public int TableClass; public uint State; public uint Owner;
  public string LocalAddress; public int LocalPort; public string RemoteAddress; public int RemotePort;
}

public static class P5TcpTableReader {
  [DllImport("iphlpapi.dll", SetLastError=false)]
  private static extern uint GetExtendedTcpTable(IntPtr table, ref uint size, [MarshalAs(UnmanagedType.Bool)] bool order, uint family, int tableClass, uint reserved);
  private static byte[] Bytes(IntPtr at, int count) { byte[] result=new byte[count]; Marshal.Copy(at,result,0,count); return result; }
  private static int Port(IntPtr at) { return (Marshal.ReadByte(at)<<8)|Marshal.ReadByte(at,1); }
  public static P5TcpRow[] Read(int family, int tableClass) {
    if ((family!=2 && family!=23) || tableClass<3 || tableClass>5) throw new ArgumentException("Unsupported TCP table");
    uint size=0; uint status=GetExtendedTcpTable(IntPtr.Zero,ref size,false,(uint)family,tableClass,0);
    if (status!=122 || size<4 || size>16777216) throw new InvalidOperationException("TCP size query failed: "+status);
    for(int attempt=0;attempt<4;attempt++) {
      uint capacity=size; IntPtr buffer=Marshal.AllocHGlobal((int)capacity);
      try {
        status=GetExtendedTcpTable(buffer,ref size,false,(uint)family,tableClass,0);
        if(status==122) { if(size<4||size>16777216) throw new InvalidOperationException("Invalid TCP resize"); continue; }
        if(status!=0) throw new InvalidOperationException("TCP table read failed: "+status);
        int stride=family==2?24:56; uint count=(uint)Marshal.ReadInt32(buffer);
        if(size<4 || size>capacity || count>((size-4)/(uint)stride)) throw new InvalidOperationException("TCP table bounds differ");
        List<P5TcpRow> rows=new List<P5TcpRow>();
        for(uint i=0;i<count;i++) {
          IntPtr row=IntPtr.Add(buffer,4+(int)i*stride); P5TcpRow result=new P5TcpRow(); result.Family=family; result.TableClass=tableClass;
          if(family==2) {
            result.State=(uint)Marshal.ReadInt32(row); result.LocalAddress=new IPAddress(Bytes(IntPtr.Add(row,4),4)).ToString();
            result.LocalPort=Port(IntPtr.Add(row,8)); result.RemoteAddress=new IPAddress(Bytes(IntPtr.Add(row,12),4)).ToString();
            result.RemotePort=Port(IntPtr.Add(row,16)); result.Owner=(uint)Marshal.ReadInt32(row,20);
          } else {
            result.LocalAddress=new IPAddress(Bytes(row,16),(uint)Marshal.ReadInt32(row,16)).ToString(); result.LocalPort=Port(IntPtr.Add(row,20));
            result.RemoteAddress=new IPAddress(Bytes(IntPtr.Add(row,24),16),(uint)Marshal.ReadInt32(row,40)).ToString(); result.RemotePort=Port(IntPtr.Add(row,44));
            result.State=(uint)Marshal.ReadInt32(row,48); result.Owner=(uint)Marshal.ReadInt32(row,52);
          }
          rows.Add(result);
        }
        return rows.ToArray();
      } finally { Marshal.FreeHGlobal(buffer); }
    }
    throw new InvalidOperationException("TCP table changed too often");
  }
}
'@
}

function Get-P5TcpEndpointKey($row) {
  return (@($row.Family,$row.Owner,$row.LocalAddress,$row.LocalPort,$row.RemoteAddress,$row.RemotePort) -join '|')
}
function Assert-P5RuntimeTcpTables([object[]]$rows,[int]$runtimePid) {
  $owned=@($rows|Where-Object Owner -eq $runtimePid)
  $listeners=@($owned|Where-Object TableClass -eq 3)
  $connections=@($owned|Where-Object TableClass -eq 4)
  $all=@($owned|Where-Object TableClass -eq 5)
  if($listeners.Count -ne 1 -or $listeners[0].Family -ne 2 -or $listeners[0].LocalAddress -ne '127.0.0.1' -or $listeners[0].LocalPort -ne 11434){throw 'Runtime listener is not exclusively the approved loopback endpoint'}
  foreach($connection in $connections){if($connection.LocalAddress -notin @('127.0.0.1','::1') -or $connection.RemoteAddress -notin @('127.0.0.1','::1')){throw 'Non-loopback runtime connection observed'}}
  $classified=@(@($listeners)+@($connections)|ForEach-Object {Get-P5TcpEndpointKey $_}|Sort-Object)
  $allKeys=@($all|ForEach-Object {Get-P5TcpEndpointKey $_}|Sort-Object)
  if(($classified -join "`n") -cne ($allKeys -join "`n") -or @($allKeys|Select-Object -Unique).Count -ne $allKeys.Count){throw 'TCP table classifications do not cover the runtime endpoints consistently'}
  return @{listeners=$listeners;connections=$connections;rawStates=@($owned|Select-Object Family,TableClass,State);nonLoopbackConnections=0}
}
