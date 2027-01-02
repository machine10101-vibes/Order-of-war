// A portable x64 launcher. Keep the save origin stable across reinstalls.
// An installed browser supplies WebGL. No local server, installer or elevation.
typedef unsigned short W;
typedef unsigned int U;
typedef void *Handle;
typedef long long I;
extern int SHGetFolderPathW(Handle,int,Handle,U,W*);
extern I ShellExecuteW(Handle,const W*,const W*,const W*,const W*,int);
extern int CreateDirectoryW(const W*,Handle);
extern Handle CreateFileW(const W*,U,U,Handle,U,U,Handle);
extern int WriteFile(Handle,const void*,U,U*,Handle);
extern int CloseHandle(Handle);
extern void ExitProcess(U);
extern int MessageBoxW(Handle,const W*,const W*,U);
extern W* lstrcatW(W*,const W*);
extern int lstrlenW(const W*);
extern const char gameData[];
static W dir[512];
#include "update.h"

static void fail(void) {
  MessageBoxW(0,L"Cannot open Order of War. Check local storage and the default web browser.",L"Order of War 3030",16);
  ExitProcess(1);
}
void start(void){
  if(SHGetFolderPathW(0,0x1c,0,0,dir)!=0 || lstrlenW(dir)>221){fail();return;}
  lstrcatW(dir,L"\\OrderOfWar3030");
  CreateDirectoryW(dir,0);
  if(update()){ExitProcess(0);return;}
  lstrcatW(dir,L"\\game.html");
  Handle f=CreateFileW(dir,0x40000000u,0,0,2,128,0);
  if(f==(Handle)-1){fail();return;}
  U written=0;
  int ok=WriteFile(f,gameData,GAME_SIZE,&written,0);
  if(!CloseHandle(f)||!ok||written!=GAME_SIZE){fail();return;}
  if(ShellExecuteW(0,L"open",dir,0,0,1)<=32){fail();return;}
  ExitProcess(0);
}
