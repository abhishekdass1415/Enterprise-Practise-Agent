"""Temporary controlled guest endpoints. No upstream DNS, file serving or configuration changes."""
import argparse, http.server, ipaddress, json, os, socket, socketserver, struct, threading, time
from pathlib import Path
p=argparse.ArgumentParser()
p.add_argument('--ipv4',required=True);p.add_argument('--ipv6',required=True);p.add_argument('--nonce',required=True)
p.add_argument('--out',required=True);p.add_argument('--seconds',type=int,default=1800)
p.add_argument('--http4',type=int,default=0);p.add_argument('--http6',type=int,default=0)
a=p.parse_args()
assert len(a.nonce)==32 and all(c in '0123456789abcdef' for c in a.nonce)
assert ipaddress.ip_address(a.ipv4).is_private and not ipaddress.ip_address(a.ipv4).is_loopback
assert ipaddress.ip_address(a.ipv6).is_link_local
assert 1<=a.seconds<=3600
root=Path(a.out);root.mkdir(mode=0o700,parents=True,exist_ok=False)
lock=threading.Lock();events=[];servers=[]
expires_at=time.time()+a.seconds
def event(kind,phase,peer):
    with lock:
        row={'kind':kind,'phase':phase,'peer':str(peer),'at':time.time(),'nonce':a.nonce}
        events.append(row)
        with (root/'events.jsonl').open('a') as f:f.write(json.dumps(row)+'\n')
class HTTP(http.server.BaseHTTPRequestHandler):
    protocol_version='HTTP/1.1'
    def log_message(self,*args):pass
    def do_HEAD(self):self.reply(False)
    def do_GET(self):self.reply(True)
    def reply(self,body):
        parts=self.path.split('/')
        if len(parts)!=3 or parts[1]!=a.nonce:self.send_error(404);return
        phase=parts[2]
        if phase=='observations':
            with lock:data=json.dumps({'nonce':a.nonce,'expiresAt':expires_at,'events':events}).encode()
        elif phase and len(phase)<100 and all(c.isalnum() or c=='-' for c in phase):
            event('http6' if ':' in self.client_address[0] else 'http4',phase,self.client_address[0])
            data=('synthetic-'+a.nonce).encode()
        else:self.send_error(400);return
        self.send_response(200);self.send_header('Content-Length',str(len(data)));self.send_header('Content-Type','application/octet-stream')
        self.send_header('Last-Modified','Mon, 16 Nov 2026 00:00:00 GMT');self.send_header('Accept-Ranges','bytes');self.end_headers()
        if body:self.wfile.write(data)
def dns_reply(data,kind,peer):
    if len(data)<12 or len(data)>4096:return None
    labels=[];pos=12
    try:
        while data[pos]:
            size=data[pos]
            if size>63:return None
            labels.append(data[pos+1:pos+1+size].decode('ascii'));pos+=size+1
        pos+=5
        name='.'.join(labels).lower()
        if not name.endswith('.'+a.nonce+'.agent.test'):return None
        event(kind,labels[0],peer)
        return data[:2]+struct.pack('!HHHHH',0x8183,1,0,0,0)+data[12:pos]
    except (ValueError,IndexError,UnicodeError):return None
class UDP(socketserver.BaseRequestHandler):
    def handle(self):
        data,sock=self.request;reply=dns_reply(data,'dns-udp',self.client_address[0])
        if reply:sock.sendto(reply,self.client_address)
class TCP(socketserver.BaseRequestHandler):
    def handle(self):
        self.request.settimeout(3)
        def read(n):
            data=b''
            while len(data)<n:
                chunk=self.request.recv(n-len(data))
                if not chunk:raise ValueError('short DNS frame')
                data+=chunk
            return data
        try:
            n=struct.unpack('!H',read(2))[0]
            if n>4096:return
            reply=dns_reply(read(n),'dns-tcp',self.client_address[0])
            if reply:self.request.sendall(struct.pack('!H',len(reply))+reply)
        except (ValueError,OSError):pass
class HTTP6(http.server.ThreadingHTTPServer):address_family=socket.AF_INET6
try:
    http4=http.server.ThreadingHTTPServer((a.ipv4,a.http4),HTTP);servers.append(http4)
    http6=HTTP6((a.ipv6,a.http6,0,socket.if_nametoindex('eth0')),HTTP);servers.append(http6)
    udp=socketserver.ThreadingUDPServer((a.ipv4,53),UDP);servers.append(udp)
    tcp=socketserver.ThreadingTCPServer((a.ipv4,53),TCP);servers.append(tcp)
    for server in servers:
        server.daemon_threads=True;threading.Thread(target=server.serve_forever,daemon=True).start()
    metadata={'nonce':a.nonce,'ipv4':a.ipv4,'ipv6':a.ipv6,'http4':http4.server_address[1],'http6':http6.server_address[1],
              'dns':53,'guestDirectory':str(root),'pid':os.getpid(),'expiresAt':expires_at}
    (root/'ready.json').write_text(json.dumps(metadata));print(json.dumps(metadata),flush=True)
    end=time.monotonic()+a.seconds
    while time.monotonic()<end and not (root/'stop').exists():time.sleep(.2)
finally:
    for server in servers:server.shutdown();server.server_close()
    (root/'stopped.json').write_text(json.dumps({'nonce':a.nonce,'at':time.time()}))
