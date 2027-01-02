# Cross-build from Linux with GCC's MS ABI, LLVM's native COFF writer and lld-link.
from pathlib import Path
import ctypes as C,subprocess as sp, os,re,struct
os.chdir(Path(__file__).resolve().parents[1])
run=lambda *args:sp.run(args,check=True)
data=Path('work/game.html').read_bytes()
run('gcc','-S','-Os','-m64','-mabi=ms','-mno-red-zone','-fshort-wchar','-fno-asynchronous-unwind-tables','-fno-builtin','-fno-stack-protector','-ffreestanding','-DGAME_SIZE='+str(len(data)),'windows/game.c','-o','work/game.s')
assembly=[]
for l in Path('work/game.s').read_text().splitlines():
 line=l.strip()
 if line.startswith(('.type','.size','.ident','.file','.local')):continue
 if line.startswith('.section') and 'rodata' in line:l='.section .rdata,"dr"'
 if line.startswith('.section') and 'GNU-stack' in line:continue
 if line.startswith('.comm'):l='.bss\n.p2align 5\ndir:\n.zero 1024'
 assembly.append(l.replace('@PLT',''))
assembly.extend(['.section .rdata,"dr"','gameData:','.incbin "work/game.html"'])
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
for name,funcs in [('kernel32','CloseHandle CreateDirectoryW CreateFileW WriteFile ExitProcess lstrcatW lstrlenW'),('shell32','SHGetFolderPathW ShellExecuteW'),('user32','MessageBoxW')]:
 path='work/'+name
 Path(path+'.def').write_text('LIBRARY '+name+'.dll\nEXPORTS\n'+'\n'.join(funcs.split())+'\n')
 run(lld,'-flavor','link','/dll','/noentry','/machine:x64','/def:'+path+'.def','/out:'+path+'.dll','/implib:'+path+'.lib')
 libs.append(path+'.lib')
# Explorer uses a PNG icon group built from the game's existing vector mark.
icon=Path('work/icon.png').read_bytes()
def res(t,id,data):
 return struct.pack('<IIHHHHIHHII',len(data),32,65535,t,65535,id,0,0x1030 if t else 0,1033 if t else 0,0,0)+data+bytes((-len(data))%4)
group=struct.pack('<HHHBBBBHHIH',0,1,1,0,0,0,0,1,32,len(icon),1)
Path('work/icon.res').write_bytes(res(0,0,b'')+res(3,1,icon)+res(14,1,group))
run(lld,'-flavor','link','/subsystem:windows','/entry:start','/machine:x64','/dynamicbase','/nxcompat','/nodefaultlib','/out:dist/Order-of-War-0.14.0.exe','work/order.obj','work/icon.res',*libs)
