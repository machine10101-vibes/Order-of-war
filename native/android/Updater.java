package games.grt.orderofwar;

import android.app.*;
import android.content.*;
import android.content.pm.*;
import android.net.Uri;
import android.os.Build;
import android.provider.Settings;
import android.util.Log;
import android.widget.Toast;
import java.io.*;
import java.net.URL;
import java.nio.file.*;
import java.util.Arrays;
import java.util.concurrent.*;
import java.util.zip.ZipFile;
import javax.net.ssl.HttpsURLConnection;

final class Updater {
    private static final String BASE="https://machine10101-vibes.github.io/Order-of-war/";
    private static final ExecutorService worker=Executors.newSingleThreadExecutor();
    private final Main app;
    private final File dir, manifest;
    private File pending;
    private boolean waiting;
    private byte[] key;

    Updater(Main app){
        this.app=app;
        dir=app.getFilesDir();
        manifest=new File(dir,"current.oow");
    }
    private void fetch(String path,OutputStream out,int max) throws Exception {
        HttpsURLConnection c=(HttpsURLConnection)new URL(BASE+path).openConnection();
        c.setInstanceFollowRedirects(false);
        c.setUseCaches(false);
        c.setConnectTimeout(4500);
        c.setReadTimeout(15000);
        try{
            if(c.getResponseCode()!=200)throw new IOException("Update unavailable");
            try(InputStream in=c.getInputStream()){Release.copy(in,out,max);}
        }finally{c.disconnect();}
    }
    private void verify(Release r,File file,PackageInfo self) throws Exception {
        if(!r.valid(file))throw new IOException("Incomplete update");
        PackageInfo next=app.getPackageManager().getPackageArchiveInfo(file.getPath(),PackageManager.GET_SIGNING_CERTIFICATES);
        if(next==null||!self.packageName.equals(next.packageName)||next.getLongVersionCode()!=r.code||
            !Arrays.equals(self.signingInfo.getApkContentsSigners(),next.signingInfo.getApkContentsSigners()))
            throw new IOException("Unexpected package or signer");
    }
    private void replace(File from,File to) throws Exception {
        Files.move(from.toPath(),to.toPath(),StandardCopyOption.REPLACE_EXISTING,StandardCopyOption.ATOMIC_MOVE);
    }
    void start(){
        worker.execute(()->{
            PackageInfo self;
            try{
                key=Release.read(app.getAssets().open("release.pub"),4096);
                self=app.getPackageManager().getPackageInfo(app.getPackageName(),PackageManager.GET_SIGNING_CERTIFICATES);
            }catch(Exception e){app.showGame(null);return;}
            long current=self.getLongVersionCode();
            byte[] game=null;
            File cached=null;
            try{
                if(manifest.isFile()){
                    Release r=new Release(Release.read(new FileInputStream(manifest),432),key);
                    File f=new File(dir,r.filename());
                    if(r.code>current){
                        verify(r,f,self);
                        try(ZipFile zip=new ZipFile(f)){
                            game=Release.read(zip.getInputStream(zip.getEntry("assets/game.html")),32*1024*1024);
                        }
                        current=r.code;
                        cached=f;
                    }else{manifest.delete();f.delete();}
                }
            }catch(Exception e){Log.w("OrderUpdates","Using bundled game",e);}
            app.showGame(game);
            File ready=cached;
            if(ready!=null)app.runOnUiThread(()->{pending=ready;offer();});
            try{
                ByteArrayOutputStream data=new ByteArrayOutputStream();
                fetch("updates/android.oow",data,432);
                Release r=new Release(data.toByteArray(),key);
                if(r.code<=current)return;
                File tmp=new File(dir,"incoming.apk");
                try(OutputStream out=new FileOutputStream(tmp)){fetch("downloads/"+r.filename(),out,r.size);}
                verify(r,tmp,self);
                replace(tmp,new File(dir,r.filename()));
                File meta=new File(dir,"incoming.oow");
                try(OutputStream out=new FileOutputStream(meta)){data.writeTo(out);}
                replace(meta,manifest);
                app.runOnUiThread(()->Toast.makeText(app,"Update ready for next launch",Toast.LENGTH_SHORT).show());
            }catch(Exception e){Log.i("OrderUpdates","Update unavailable",e);}
        });
    }
    private void offer(){
        if(app.isFinishing()||app.isDestroyed())return;
        if(app.getPackageManager().canRequestPackageInstalls()){install();return;}
        new AlertDialog.Builder(app).setTitle("Order of War update")
            .setMessage("The new game is ready. Allow Order of War to install its app update in Android settings.")
            .setNegativeButton("Later",null).setPositiveButton("Settings",(d,i)->{
                try{
                    waiting=true;
                    app.startActivity(new Intent(Settings.ACTION_MANAGE_UNKNOWN_APP_SOURCES,Uri.parse("package:"+app.getPackageName())));
                }catch(ActivityNotFoundException e){waiting=false;}
            }).show();
    }
    void resume(){
        if(waiting){
            waiting=false;
            if(app.getPackageManager().canRequestPackageInstalls())install();
        }
    }
    private void install(){
        worker.execute(()->{
            PackageInstaller installer=app.getPackageManager().getPackageInstaller();
            PackageInstaller.SessionParams params=new PackageInstaller.SessionParams(PackageInstaller.SessionParams.MODE_FULL_INSTALL);
            params.setAppPackageName(app.getPackageName());
            if(Build.VERSION.SDK_INT>=31)params.setRequireUserAction(PackageInstaller.SessionParams.USER_ACTION_NOT_REQUIRED);
            int id=-1;
            try{
                id=installer.createSession(params);
                try(PackageInstaller.Session s=installer.openSession(id)){
                    try(InputStream in=new FileInputStream(pending);OutputStream out=s.openWrite("base.apk",0,pending.length())){
                        Release.copy(in,out,64*1024*1024);
                        s.fsync(out);
                    }
                    int flags=PendingIntent.FLAG_UPDATE_CURRENT;
                    if(Build.VERSION.SDK_INT>=31)flags|=PendingIntent.FLAG_MUTABLE;
                    PendingIntent result=PendingIntent.getBroadcast(app,id,new Intent(app,UpdateResult.class),flags);
                    s.commit(result.getIntentSender());
                }
            }catch(Exception e){
                Log.w("OrderUpdates","Installation deferred",e);
                if(id>=0)try{installer.abandonSession(id);}catch(Exception ignored){}
            }
        });
    }
}
