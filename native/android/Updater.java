package games.grt.orderofwar;

import android.app.*;
import android.content.*;
import android.content.pm.*;
import android.net.Uri;
import android.os.Build;
import android.provider.Settings;
import android.util.Log;
import android.widget.*;
import java.io.*;
import java.net.URL;
import java.nio.file.*;
import java.util.Arrays;
import java.util.concurrent.*;

import javax.net.ssl.HttpsURLConnection;

final class Updater {
    private static final String BASE="https://machine10101-vibes.github.io/Order-of-war/";
    private static final ExecutorService worker=Executors.newSingleThreadExecutor();
    private final Main app;
    private final File dir, manifest;
    private File pending;
    private boolean waiting;
    private AlertDialog dialog;
    private ProgressBar bar;
    private TextView label;
    private Release release;
    private PackageInfo self;
    private byte[] header;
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
            try(InputStream in=c.getInputStream()){
                if(max==432){Release.copy(in,out,max);return;}
                Release.download(in,out,max,percent->ui(()->{
                    bar.setProgress(percent);
                    label.setText(percent==100?"Verifying package…":"Downloading · "+percent+"%");
                }));
            }
        }finally{c.disconnect();}
    }
    // API 28 can omit SigningInfo when parsing an archive. Request both
    // representations and compare only nonempty signer sets.
    @SuppressWarnings("deprecation")
    private static final int SIGNERS=PackageManager.GET_SIGNING_CERTIFICATES|PackageManager.GET_SIGNATURES;
    @SuppressWarnings("deprecation")
    private static android.content.pm.Signature[] signers(PackageInfo pkg) throws IOException {
        android.content.pm.Signature[] found=pkg.signingInfo==null?null:pkg.signingInfo.getApkContentsSigners();
        if(found==null||found.length==0)found=pkg.signatures;
        if(found==null||found.length==0||found[0]==null)throw new IOException("Missing package signer");
        return found;
    }
    private void verify(Release r,File file,PackageInfo self) throws Exception {
        if(!r.valid(file))throw new IOException("Incomplete update");
        PackageInfo next=app.getPackageManager().getPackageArchiveInfo(file.getPath(),SIGNERS);
        if(next==null||!self.packageName.equals(next.packageName)||next.getLongVersionCode()!=r.code||
            !Arrays.equals(signers(self),signers(next)))
            throw new IOException("Unexpected package or signer");
    }
    private void replace(File from,File to) throws Exception {
        Files.move(from.toPath(),to.toPath(),StandardCopyOption.REPLACE_EXISTING,StandardCopyOption.ATOMIC_MOVE);
    }
    private void ui(Runnable task){
        app.runOnUiThread(()->{if(!app.isFinishing()&&!app.isDestroyed())task.run();});
    }
    void start(){
        app.showGame();
        worker.execute(()->{
            try{
                key=Release.read(app.getAssets().open("release.pub"),4096);
                self=app.getPackageManager().getPackageInfo(app.getPackageName(),SIGNERS);
                long current=self.getLongVersionCode();
                if(manifest.isFile()){
                    try{
                        Release saved=new Release(Release.read(new FileInputStream(manifest),432),key);
                        File apk=new File(dir,saved.filename());
                        if(saved.code>current){
                            verify(saved,apk,self);
                            release=saved;
                            pending=apk;
                        }else{manifest.delete();apk.delete();}
                    }catch(Exception invalid){manifest.delete();}
                }
                try{
                    ByteArrayOutputStream data=new ByteArrayOutputStream();
                    fetch("updates/android.oow",data,432);
                    Release candidate=new Release(data.toByteArray(),key);
                    if(candidate.code>current && (release==null||candidate.code>release.code)){
                        release=candidate;
                        header=data.toByteArray();
                        pending=null;
                    }
                }catch(Exception offline){Log.i("OrderUpdates","Checking saved download",offline);}
                if(release!=null)ui(()->display(null));
            }catch(Exception e){Log.i("OrderUpdates","Update unavailable",e);}
        });
    }
    private void display(String message){
        if(dialog!=null)dialog.dismiss();
        LinearLayout pane=new LinearLayout(app);
        pane.setOrientation(LinearLayout.VERTICAL);
        int pad=(int)(22*app.getResources().getDisplayMetrics().density);
        pane.setPadding(pad,pad/2,pad,pad/3);
        label=new TextView(app);
        label.setTextSize(16);
        label.setText(message!=null?message:pending==null?
            "A new version is available · "+((release.size+1023)/1024)+" KB":
            "Download verified. Install to restart Order of War.");
        pane.addView(label);
        bar=new ProgressBar(app,null,android.R.attr.progressBarStyleHorizontal);
        bar.setMax(100);
        bar.setProgress(pending==null?0:100);
        bar.setVisibility(pending==null?android.view.View.GONE:android.view.View.VISIBLE);
        pane.addView(bar);
        dialog=new AlertDialog.Builder(app).setTitle("Order of War  "+release.version())
            .setView(pane).setNegativeButton("Later",null)
            .setPositiveButton(pending==null?"Update":"Install",null).show();
        dialog.getButton(-1).setOnClickListener(v->{
            if(pending!=null){dialog.dismiss();offer();return;}
            dialog.setCancelable(false);
            dialog.getButton(-1).setEnabled(false);
            dialog.getButton(-2).setEnabled(false);
            bar.setVisibility(android.view.View.VISIBLE);
            label.setText("Downloading · 0%");
            worker.execute(this::download);
        });
    }
    private void download(){
        File tmp=new File(dir,"incoming.apk");
        try{
            try(OutputStream out=new FileOutputStream(tmp)){fetch("downloads/"+release.filename(),out,release.size);}
            verify(release,tmp,self);
            File apk=new File(dir,release.filename());
            replace(tmp,apk);
            File meta=new File(dir,"incoming.oow");
            try(OutputStream out=new FileOutputStream(meta)){out.write(header);}
            replace(meta,manifest);
            ui(()->{pending=apk;display(null);});
        }catch(Exception e){
            tmp.delete();
            Log.w("OrderUpdates","Download failed",e);
            ui(()->display("Download or verification failed. Check your connection and storage, then retry."));
        }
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
                }catch(ActivityNotFoundException e){waiting=false;display("Open Android settings to allow app installs.");}
            }).show();
    }
    void resume(){
        if(waiting){
            waiting=false;
            if(app.getPackageManager().canRequestPackageInstalls())install();
            else display("Installation permission was not granted. The download is saved.");
        }
    }
    private void install(){
        Toast.makeText(app,"Starting Android installer…",Toast.LENGTH_SHORT).show();
        worker.execute(()->{
            PackageInstaller installer=app.getPackageManager().getPackageInstaller();
            PackageInstaller.SessionParams params=new PackageInstaller.SessionParams(PackageInstaller.SessionParams.MODE_FULL_INSTALL);
            params.setAppPackageName(app.getPackageName());
            if(Build.VERSION.SDK_INT>=31)params.setRequireUserAction(PackageInstaller.SessionParams.USER_ACTION_NOT_REQUIRED);
            int id=-1;
            try{
                verify(release,pending,self);
                id=installer.createSession(params);
                try(PackageInstaller.Session s=installer.openSession(id)){
                    try(InputStream in=new FileInputStream(pending);OutputStream out=s.openWrite("base.apk",0,pending.length())){
                        Release.copy(in,out,64*1024*1024);
                        s.fsync(out);
                    }
                    int flags=PendingIntent.FLAG_UPDATE_CURRENT;
                    if(Build.VERSION.SDK_INT>=31)flags|=PendingIntent.FLAG_MUTABLE;
                    PendingIntent result=PendingIntent.getBroadcast(app,id,new Intent(app,UpdateResult.class),flags);
                    app.getSharedPreferences("updates",0).edit().putInt("restart",release.code).commit();
                    s.commit(result.getIntentSender());
                }
            }catch(Exception e){
                app.getSharedPreferences("updates",0).edit().remove("restart").commit();
                Log.w("OrderUpdates","Installation deferred",e);
                ui(()->display("Installation could not start. Check free storage and try again."));
                if(id>=0)try{installer.abandonSession(id);}catch(Exception ignored){}
            }
        });
    }
}
