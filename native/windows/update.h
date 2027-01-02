// Only a signed, newer Order of War release can replace the active payload.
// Keep the original portable executable usable without a network connection.
#include "../work/public.h"
typedef unsigned char Byte;
extern W* lstrcpyW(W*,const W*);
extern int ReadFile(Handle,void*,U,U*,Handle);
extern U GetFileSize(Handle,U*);
extern int MoveFileExW(const W*,const W*,U);
extern Handle VirtualAlloc(Handle,I,U,U);
extern Handle WinHttpOpen(const W*,U,const W*,const W*,U);
extern int WinHttpSetTimeouts(Handle,int,int,int,int);
extern Handle WinHttpConnect(Handle,const W*,W,U);
extern Handle WinHttpOpenRequest(Handle,const W*,const W*,const W*,const W*,const W**,U);
extern int WinHttpSendRequest(Handle,const W*,U,Handle,U,U,I);
extern int WinHttpReceiveResponse(Handle,Handle);
extern int WinHttpQueryHeaders(Handle,U,const W*,Handle,U*,U*);
extern int WinHttpReadData(Handle,Handle,U,U*);
extern int WinHttpCloseHandle(Handle);
extern int BCryptOpenAlgorithmProvider(Handle*,const W*,const W*,U);
extern int BCryptCloseAlgorithmProvider(Handle,U);
extern int BCryptHash(Handle,Handle,U,const void*,U,Byte*,U);
extern int BCryptImportKeyPair(Handle,Handle,const W*,Handle*,const Byte*,U,U);
extern int BCryptDestroyKey(Handle);
extern int BCryptVerifySignature(Handle,Handle,Byte*,U,const Byte*,U,U);

typedef struct { U magic,platform,code,size; Byte digest[32],signature[384]; } Feed;
_Static_assert(sizeof(Feed)==432,"Unexpected release layout");
static W path[512], temp[512], meta[512], url[256], name[80];
static Byte *buffer;

extern Handle GetModuleHandleW(const W*);
extern Handle CreateThread(Handle,I,U (*)(Handle),Handle,U,U*);
extern I DialogBoxParamW(Handle,const W*,Handle,I (*)(Handle,U,I,I),I);
extern int EndDialog(Handle,I);
extern int PostMessageW(Handle,U,I,I);
extern int SetDlgItemTextW(Handle,int,const W*);
extern Handle GetDlgItem(Handle,int);
extern int EnableWindow(Handle,int);
extern int MoveWindow(Handle,int,int,int,int,int);
extern int MapDialogRect(Handle,void*);
static Handle progressWindow;
enum { PROGRESS=0x8001, COMPLETE, STATUS=101, BAR=102, ACTION=1, LATER=2 };
static int fetch(const W* resource,void* dest,U size){
  Handle agent=WinHttpOpen(L"OrderOfWar/3030",4,0,0,0),server=0,request=0;
  int ok=0;
  U status=0,len=4,got=0;
  if(!agent)return 0;
  if(!WinHttpSetTimeouts(agent,2500,3000,4000,size==432?3500:15000))goto done;
  server=WinHttpConnect(agent,L"machine10101-vibes.github.io",443,0);
  if(!server)goto done;
  request=WinHttpOpenRequest(server,L"GET",resource,0,0,0,0x00800100);
  if(!request||!WinHttpSendRequest(request,0,0,0,0,0,0)||!WinHttpReceiveResponse(request,0))goto done;
  if(!WinHttpQueryHeaders(request,0x20000013,0,&status,&len,0)||status!=200)goto done;
  U total=size,last=0;
  while(size){
    if(!WinHttpReadData(request,dest,size>65536?65536:size,&got)||!got)goto done;
    size-=got;
    dest=(Byte*)dest+got;
    if(progressWindow){
      U pct=(U)((I)(total-size)*100/total);
      if(pct!=last)PostMessageW(progressWindow,PROGRESS,pct,0);
      last=pct;
    }
  }
  Byte extra;
  ok=WinHttpReadData(request,&extra,1,&got)&&got==0;
done:
  if(request)WinHttpCloseHandle(request);
  if(server)WinHttpCloseHandle(server);
  WinHttpCloseHandle(agent);
  return ok;
}
static int sha(const void *data,U len,Byte *out){
  Handle alg;
  if(BCryptOpenAlgorithmProvider(&alg,L"SHA256",0,0))return 0;
  int ok=!BCryptHash(alg,0,0,data,len,out,32);
  BCryptCloseAlgorithmProvider(alg,0);
  return ok;
}
static int newer(const Feed* f,U current){
  Handle alg,key;
  Byte hash[32];
  const W* padding=L"SHA256";
  if(f->magic!=0x31574f4f||f->platform!=2||f->code<=current||f->code>99999999||
     !f->size||f->size>67108864||!sha(f,48,hash))return 0;
  if(BCryptOpenAlgorithmProvider(&alg,L"RSA",0,0))return 0;
  int ok=0;
  if(!BCryptImportKeyPair(alg,0,L"RSAPUBLICBLOB",&key,publicKey,sizeof(publicKey),0)){
    ok=!BCryptVerifySignature(key,&padding,hash,32,f->signature,384,2);
    BCryptDestroyKey(key);
  }
  BCryptCloseAlgorithmProvider(alg,0);
  return ok;
}
static int authentic(const Feed *f){
  Byte hash[32];
  if(!sha(buffer,f->size,hash))return 0;
  for(U i=0;i<32;i++)if(hash[i]!=f->digest[i])return 0;
  return 1;
}
static void number(U value){
  if(value>=10)number(value/10);
  int i=lstrlenW(name);
  name[i]='0'+value%10;
  name[i+1]=0;
}
static void paths(U code){
  lstrcpyW(name,L"Order-of-War-");
  number(code/10000);lstrcatW(name,L".");number(code/100%100);
  lstrcatW(name,L".");number(code%100);lstrcatW(name,L".exe");
  lstrcpyW(url,L"/Order-of-war/downloads/");lstrcatW(url,name);
  lstrcpyW(path,dir);lstrcatW(path,L"\\");lstrcatW(path,name);
}
static Handle readExact(const W* file,void* out,U size){
  Handle h=CreateFileW(file,0x80000000u,1,0,3,128,0);
  U high=0,got=0;
  if(h==(Handle)-1)return 0;
  if(GetFileSize(h,&high)!=size||high||!ReadFile(h,out,size,&got,0)||got!=size){
    CloseHandle(h);return 0;
  }
  return h;
}
static int publishFile(const W* file,const void* bytes,U size){
  Handle h=CreateFileW(temp,0x40000000u,0,0,2,128,0);
  if(h==(Handle)-1)return 0;
  U n=0;
  int ok=WriteFile(h,bytes,size,&n,0);
  return CloseHandle(h)&&ok&&n==size&&MoveFileExW(temp,file,9);
}
static int launchVerified(const Feed *f){
  paths(f->code);
  Handle h=readExact(path,buffer,f->size);
  if(!h)return 0;
  // Keep the file open without write/delete sharing through launch.
  int ok=authentic(f)&&ShellExecuteW(0,L"open",path,0,dir,1)>32;
  CloseHandle(h);
  return ok;
}
// The modal launcher pumps messages while WinHTTP and verification run on
// a worker. Only Install advances the active release pointer.
static Feed candidate;
static int fetching,verified;
static U download(Handle window){
  int ok=fetch(url,buffer,candidate.size)&&authentic(&candidate)&&publishFile(path,buffer,candidate.size);
  PostMessageW(window,COMPLETE,ok,0);
  return 0;
}
static void progress(Handle window,U percent){
  int rect[4]={12,39,12+(int)percent*240/100,44};
  MapDialogRect(window,rect);
  MoveWindow(GetDlgItem(window,BAR),rect[0],rect[1],rect[2]-rect[0],rect[3]-rect[1],1);
  lstrcpyW(name,L"Downloading    ");
  number(percent);
  lstrcatW(name,L"%");
  SetDlgItemTextW(window,STATUS,percent==100?L"Verifying download…":name);
}
static I updateDialog(Handle window,U msg,I w,I l){
  if(msg==0x110){
    progressWindow=window;
    if(verified){
      progress(window,100);
      PostMessageW(window,COMPLETE,1,0);
    }else{
      lstrcpyW(name,L"Order of War  ");
      number(candidate.code/10000);lstrcatW(name,L".");number(candidate.code/100%100);
      lstrcatW(name,L".");number(candidate.code%100);
      lstrcatW(name,L"  is available.");
      SetDlgItemTextW(window,STATUS,name);
    }
    return 1;
  }
  if(msg==PROGRESS){progress(window,(U)w);return 1;}
  if(msg==COMPLETE){
    fetching=0;verified=(int)w;
    EnableWindow(GetDlgItem(window,ACTION),1);
    EnableWindow(GetDlgItem(window,LATER),1);
    SetDlgItemTextW(window,ACTION,verified?L"Install":L"Retry");
    SetDlgItemTextW(window,STATUS,verified?L"Verified. Install to restart Order of War.":L"Download or verification failed. Please retry.");
    return 1;
  }
  if(msg==0x10 || (msg==0x111 && (w&65535)==LATER)){
    if(!fetching)EndDialog(window,0);
    return 1;
  }
  if(msg!=0x111 || (w&65535)!=ACTION || fetching)return 0;
  if(verified){
    Handle file=readExact(path,buffer,candidate.size);
    int ok=file&&authentic(&candidate)&&publishFile(meta,&candidate,sizeof(candidate))
      &&ShellExecuteW(0,L"open",path,0,dir,1)>32;
    if(file)CloseHandle(file);
    if(ok)EndDialog(window,1);
    else{
      verified=0;
      SetDlgItemTextW(window,ACTION,L"Retry");
      SetDlgItemTextW(window,STATUS,L"Install failed. Check storage and retry.");
    }
    return 1;
  }
  fetching=1;
  EnableWindow(GetDlgItem(window,ACTION),0);
  EnableWindow(GetDlgItem(window,LATER),0);
  progress(window,0);
  Handle worker=CreateThread(0,0,download,window,0,0);
  if(worker)CloseHandle(worker);
  else PostMessageW(window,COMPLETE,0,0);
  return 1;
}
static int update(void){
  if(lstrlenW(dir)>220)return 0;
  Feed prev,next;
  lstrcpyW(meta,dir);lstrcatW(meta,L"\\current.oow");
  lstrcpyW(temp,dir);lstrcatW(temp,L"\\download.tmp");
  Handle h=readExact(meta,&prev,sizeof(prev));
  if(h)CloseHandle(h);
  int cached=h&&newer(&prev,BUILD_CODE);
  // Installed copies own the dialog. An older shortcut delegates immediately.
  if(cached){
    buffer=VirtualAlloc(0,prev.size,0x3000,4);
    if(buffer&&launchVerified(&prev))return 1;
  }
  int available=fetch(L"/Order-of-war/updates/windows.oow",&next,sizeof(next))&&newer(&next,BUILD_CODE);
  if(!available || (cached&&next.code<prev.code))return 0;
  candidate=next;
  buffer=VirtualAlloc(0,next.size,0x3000,4);
  if(!buffer)return 0;
  paths(next.code);
  Handle existing=readExact(path,buffer,next.size);
  if(existing){verified=authentic(&next);CloseHandle(existing);}
  return DialogBoxParamW(GetModuleHandleW(0),(const W*)201,0,updateDialog,0)==1;
}
