# Cross-build from Linux with GCC's MS ABI, LLVM's native COFF writer and lld-link.
from pathlib import Path
import ctypes as C,subprocess as sp, os,re,struct
os.chdir(Path(__file__).resolve().parents[1])
run=lambda *args:sp.run(args,check=True)
data=Path('work/windows.html').read_bytes()
import json
version=json.loads(Path('../package.json').read_text())['version']
major,minor,patch=map(int,version.split('.'))
code=major*10000+minor*100+patch
Path('dist').mkdir(exist_ok=True)
modulus=bytes.fromhex(sp.check_output(['openssl','rsa','-pubin','-in','release.pub','-noout','-modulus'],text=True).strip().split('=')[1])
assert len(modulus)==384
key=struct.pack('<6I',0x31415352,len(modulus)*8,3,len(modulus),0,0)+bytes([1,0,1])+modulus
Path('work/public.h').write_text('static const unsigned char publicKey[]={'+','.join(map(str,key))+'};')
run('gcc','-DBUILD_CODE='+str(code),'-fno-jump-tables' ,'-S','-Os','-m64','-mabi=ms','-mno-red-zone','-fshort-wchar','-fno-asynchronous-unwind-tables','-fno-builtin','-fno-stack-protector','-ffreestanding','-DGAME_SIZE='+str(len(data)),'windows/game.c','-o','work/game.s')
assembly=[]
for l in Path('work/game.s').read_text().splitlines():
 line=l.strip()
 if line.startswith(('.type','.size','.ident','.file','.local')):continue
 if line.startswith('.section') and 'rodata' in line:l='.section .rdata,"dr"'
 if line.startswith('.section') and 'GNU-stack' in line:continue
 if line.startswith('.comm'):
  symbol,size,align=line.split()[1].split(',')
  l=f'.bss\n.balign {align}\n{symbol}:\n.zero {size}'
 assembly.append(l.replace('@PLT',''))
assembly.extend(['.section .rdata,"dr"','gameData:','.incbin "work/windows.html"'])
asm=('\n'.join(assembly)+'\n').encode()
Path('work/win.s').write_bytes(asm)
llvm=C.CDLL(os.environ.get('LLVM_LIB','libLLVM-19.so'))
P=C.c_void_p;S=C.c_char_p;N=C.c_int
def fn(name,ret,*args):
 f=getattr(llvm,'LLVM'+name);f.restype=ret;f.argtypes=args;return f
for part in ['TargetInfo','Target','TargetMC','AsmPrinter','AsmParser']:fn('InitializeX86'+part,None)()
triple=b'x86_64-pc-windows-msvc'
target=P();err=S()
assert fn('GetTargetFromTriple',N,S,P,P)(triple,C.byref(target),C.byref(err))==0,err.value
m=fn('ModuleCreateWithName',P,S)(b'order')
fn('SetTarget',None,P,S)(m,triple)
fn('SetModuleInlineAsm2',None,P,S,C.c_size_t)(m,asm,len(asm))
tm=fn('CreateTargetMachine',P,P,S,S,S,N,N,N)(target,triple,b'generic',b'',2,0,0)
assert fn('TargetMachineEmitToFile',N,P,P,S,N,P)(tm,m,b'work/order.obj',1,C.byref(err))==0,err.value
lld=os.environ.get('LLD','lld')
libs=[]
for name,funcs in [('kernel32','GetModuleHandleW CreateThread CloseHandle CreateDirectoryW CreateFileW WriteFile ExitProcess lstrcatW lstrlenW lstrcpyW ReadFile GetFileSize MoveFileExW VirtualAlloc'),
 ('winhttp','WinHttpOpen WinHttpSetTimeouts WinHttpConnect WinHttpOpenRequest WinHttpSendRequest WinHttpReceiveResponse WinHttpQueryHeaders WinHttpReadData WinHttpCloseHandle'),
 ('bcrypt','BCryptOpenAlgorithmProvider BCryptCloseAlgorithmProvider BCryptHash BCryptImportKeyPair BCryptDestroyKey BCryptVerifySignature'),('shell32','SHGetFolderPathW ShellExecuteW'),('user32','MessageBoxW DialogBoxParamW EndDialog PostMessageW SetDlgItemTextW GetDlgItem EnableWindow MoveWindow MapDialogRect')]:
 path='work/'+name
 Path(path+'.def').write_text('LIBRARY '+name+'.dll\nEXPORTS\n'+'\n'.join(funcs.split())+'\n')
 run(lld,'-flavor','link','/dll','/noentry','/machine:x64','/def:'+path+'.def','/out:'+path+'.dll','/implib:'+path+'.lib')
 libs.append(path+'.lib')
def res(t,id,data):
 return struct.pack('<IIHHHHIHHII',len(data),32,65535,t,65535,id,0,0x1030 if t else 0,1033 if t else 0,0,0)+data+bytes((-len(data))%4)
sizes=[16,20,24,32,40,48,64,96,128,256]
group=struct.pack('<HHH',0,1,len(sizes))
resources=res(0,0,b'')
for i,n in enumerate(sizes,1):
 icon=Path(f'work/icons/{n}.png').read_bytes()
 group+=struct.pack('<BBBBHHIH',n%256,n%256,0,0,1,32,len(icon),i)
 resources+=res(3,i,icon)
# Standard DLGTEMPLATE in dialog units for DPI-aware text and controls.
def wide(text):return (text+'\0').encode('utf-16le')
dialog=struct.pack('<IIHhhhh',0x80c808c0,0,5,0,0,264,82)+bytes(4)+wide('Order of War · Update')+struct.pack('<H',10)+wide('Segoe UI')
def item(id,kind,style,x,y,w,h,text=''):
 global dialog
 dialog+=bytes(-len(dialog)%4)+struct.pack('<IIhhhhHHH',0x50000000|style,0,x,y,w,h,id,65535,kind)+wide(text)+bytes(2)
item(101,130,0,12,12,240,23)
item(103,130,7,12,39,240,5)
item(102,130,4,12,39,0,5)
item(1,128,0x10001,177,54,75,20,'Update')
item(2,128,0x10000,96,54,75,20,'Later')
resources+=res(5,201,dialog)
Path('work/icon.res').write_bytes(resources+res(14,1,group))
run(lld,'-flavor','link','/subsystem:windows','/entry:start','/machine:x64','/dynamicbase','/nxcompat','/nodefaultlib',f'/out:dist/Order-of-War-{version}.exe','work/order.obj','work/icon.res',*libs)
