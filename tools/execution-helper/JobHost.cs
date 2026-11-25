// Unprivileged process-lifetime helper. NOT a filesystem/network security boundary.
// Child starts suspended, enters a non-breakaway job, then resumes. Handles are not inherited.
using System;
using System.ComponentModel;
using System.Runtime.InteropServices;
using System.Text;
using System.Threading;

class JobHost {
    [StructLayout(LayoutKind.Sequential)] struct Limits {
        public long ProcessTime, JobTime; public uint Flags; public UIntPtr MinWorkingSet, MaxWorkingSet;
        public uint ActiveLimit; public UIntPtr Affinity; public uint Priority, Scheduling;
    }
    [StructLayout(LayoutKind.Sequential)] struct IoCounters { public ulong A,B,C,D,E,F; }
    [StructLayout(LayoutKind.Sequential)] struct ExtendedLimits {
        public Limits Basic; public IoCounters Io; public UIntPtr ProcessMemory, JobMemory, PeakProcessMemory, PeakJobMemory;
    }
    [StructLayout(LayoutKind.Sequential)] struct Accounting {
        public long User, Kernel, PeriodUser, PeriodKernel; public uint Faults, Total, Active, Terminated;
    }
    [StructLayout(LayoutKind.Sequential, CharSet=CharSet.Unicode)] struct Startup {
        public uint Size; public string Reserved, Desktop, Title;
        public uint X,Y,Width,Height,CharsX,CharsY,Fill,Flags; public ushort Show,ReservedSize;
        public IntPtr ReservedBytes, Input, Output, Error;
    }
    [StructLayout(LayoutKind.Sequential)] struct ProcessInfo { public IntPtr Process,Thread; public uint Pid,Tid; }
    [DllImport("kernel32.dll",CharSet=CharSet.Unicode,SetLastError=true)] static extern IntPtr CreateJobObject(IntPtr attributes,string name);
    [DllImport("kernel32.dll",SetLastError=true)] static extern bool SetInformationJobObject(IntPtr job,int kind,ref ExtendedLimits data,uint size);
    [DllImport("kernel32.dll",SetLastError=true)] static extern bool QueryInformationJobObject(IntPtr job,int kind,out Accounting data,uint size,IntPtr returned);
    [DllImport("kernel32.dll",CharSet=CharSet.Unicode,SetLastError=true)] static extern bool CreateProcess(string app,StringBuilder command,IntPtr pa,IntPtr ta,bool inherit,uint flags,IntPtr env,string cwd,ref Startup startup,out ProcessInfo process);
    [DllImport("kernel32.dll",SetLastError=true)] static extern bool AssignProcessToJobObject(IntPtr job,IntPtr process);
    [DllImport("kernel32.dll",SetLastError=true)] static extern uint ResumeThread(IntPtr thread);
    [DllImport("kernel32.dll",SetLastError=true)] static extern uint WaitForSingleObject(IntPtr handle,uint milliseconds);
    [DllImport("kernel32.dll",SetLastError=true)] static extern uint WaitForMultipleObjects(uint count,IntPtr[] handles,bool all,uint milliseconds);
    [DllImport("kernel32.dll",SetLastError=true)] static extern IntPtr OpenProcess(uint access,bool inherit,uint pid);
    [DllImport("kernel32.dll",SetLastError=true)] static extern bool GetProcessTimes(IntPtr process,out long creation,out long exit,out long kernel,out long user);
    [DllImport("kernel32.dll",SetLastError=true)] static extern bool GetExitCodeProcess(IntPtr process,out uint code);
    [DllImport("kernel32.dll",SetLastError=true)] static extern bool TerminateJobObject(IntPtr job,uint code);
    [DllImport("kernel32.dll",SetLastError=true)] static extern bool TerminateProcess(IntPtr process,uint code);
    [DllImport("kernel32.dll")] static extern bool CloseHandle(IntPtr handle);
    static void Check(bool ok) { if(!ok) throw new Win32Exception(Marshal.GetLastWin32Error()); }
    static int Main(string[] args) {
        IntPtr job=IntPtr.Zero,parent=IntPtr.Zero; ProcessInfo child=new ProcessInfo(); bool assigned=false;
        try {
            uint timeout,parentPid; long expectedCreation;
            if(args.Length!=6 || !System.IO.Path.IsPathRooted(args[0]) || args[0].IndexOf('"')>=0 ||
               !System.IO.Path.IsPathRooted(args[2]) || !uint.TryParse(args[3],out timeout) || timeout<1 || timeout>60000 ||
               !uint.TryParse(args[4],out parentPid) || !long.TryParse(args[5],out expectedCreation))
                throw new ArgumentException("Expected executable, argument string, cwd, timeout 1..60000ms, parent PID and creation FILETIME");
            parent=OpenProcess(0x101000,false,parentPid); Check(parent!=IntPtr.Zero); // SYNCHRONIZE | QUERY_LIMITED_INFORMATION
            long creation,exit,kernel,user; Check(GetProcessTimes(parent,out creation,out exit,out kernel,out user));
            if(creation!=expectedCreation || WaitForSingleObject(parent,0)!=258) throw new InvalidOperationException("Coordinator identity stale or exited");
            job=CreateJobObject(IntPtr.Zero,null); Check(job!=IntPtr.Zero);
            ExtendedLimits limits=new ExtendedLimits(); limits.Basic.Flags=0x2000; // KILL_ON_JOB_CLOSE; no breakaway.
            Check(SetInformationJobObject(job,9,ref limits,(uint)Marshal.SizeOf(typeof(ExtendedLimits))));
            Startup startup=new Startup(); startup.Size=(uint)Marshal.SizeOf(typeof(Startup));
            Check(CreateProcess(args[0],new StringBuilder("\""+args[0]+"\" "+args[1]),IntPtr.Zero,IntPtr.Zero,false,
                0x08000004,IntPtr.Zero,args[2],ref startup,out child)); // NO_WINDOW | SUSPENDED
            Check(AssignProcessToJobObject(job,child.Process)); assigned=true;
            Check(ResumeThread(child.Thread)!=0xffffffff);
            Console.WriteLine("{\"event\":\"started\",\"pid\":"+child.Pid+"}");
            using(ManualResetEvent cancel=new ManualResetEvent(false)) {
            Thread reader=new Thread(delegate() {
                try { if(Console.ReadLine()=="cancel") cancel.Set(); } catch { /* EOF/errors grant no permission. */ }
            }); reader.IsBackground=true; reader.Start();
            uint waited=WaitForMultipleObjects(3,new IntPtr[]{child.Process,parent,cancel.SafeWaitHandle.DangerousGetHandle()},false,timeout);
            if(waited!=0 && waited!=1 && waited!=2 && waited!=258) throw new Win32Exception(Marshal.GetLastWin32Error());
            uint code=waited==2?130u:waited==1?125u:124u; if(waited==0) Check(GetExitCodeProcess(child.Process,out code));
            Check(TerminateJobObject(job,995)); // Primary exit never means descendants exited.
            Accounting accounting=new Accounting(); bool drained=false;
            for(int i=0;i<200;i++) {
                Check(QueryInformationJobObject(job,1,out accounting,(uint)Marshal.SizeOf(typeof(Accounting)),IntPtr.Zero));
                if(accounting.Active==0) { drained=true; break; } Thread.Sleep(25);
            }
            if(!drained) throw new InvalidOperationException("Job did not drain; effects remain uncertain");
            Console.WriteLine("{\"event\":\"drained\",\"activeProcesses\":0,\"primaryExit\":"+code+",\"timedOut\":"+(waited==258?"true":"false")+",\"coordinatorExited\":"+(waited==1?"true":"false")+",\"cancelled\":"+(waited==2?"true":"false")+"}");
            return unchecked((int)code);
            }
        } catch(Exception error) {
            Console.Error.WriteLine("Job supervision failed: "+error.GetType().Name+": "+error.Message);
            return 125;
        } finally {
            // Assignment failure must never resume or strand the suspended process.
            if(!assigned && child.Process!=IntPtr.Zero) TerminateProcess(child.Process,995);
            if(job!=IntPtr.Zero) CloseHandle(job);
            if(child.Thread!=IntPtr.Zero) CloseHandle(child.Thread);
            if(child.Process!=IntPtr.Zero) CloseHandle(child.Process);
            if(parent!=IntPtr.Zero) CloseHandle(parent);
        }
    }
}
