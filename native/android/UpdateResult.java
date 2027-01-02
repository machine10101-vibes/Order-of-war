package games.grt.orderofwar;

import android.content.*;
import android.content.pm.PackageInstaller;
import android.widget.Toast;

public final class UpdateResult extends BroadcastReceiver {
    @Override public void onReceive(Context context,Intent result){
        SharedPreferences prefs=context.getSharedPreferences("updates",0);
        if(Intent.ACTION_MY_PACKAGE_REPLACED.equals(result.getAction())){
            restart(context,prefs);
            return;
        }
        int status=result.getIntExtra(PackageInstaller.EXTRA_STATUS,PackageInstaller.STATUS_FAILURE);
        if(status==PackageInstaller.STATUS_PENDING_USER_ACTION){
            Intent prompt=result.getParcelableExtra(Intent.EXTRA_INTENT);
            if(prompt!=null)try{
                context.startActivity(prompt.addFlags(Intent.FLAG_ACTIVITY_NEW_TASK));
                return;
            }catch(ActivityNotFoundException ignored){}
        }
        if(status==PackageInstaller.STATUS_SUCCESS)restart(context,prefs);
        else{
            prefs.edit().remove("restart").commit();
            Toast.makeText(context,"Installation canceled or failed. The verified download is saved.",Toast.LENGTH_LONG).show();
        }
    }
    private void restart(Context context,SharedPreferences prefs){
        int expected=prefs.getInt("restart",0);
        if(expected==0)return;
        try{
            if(context.getPackageManager().getPackageInfo(context.getPackageName(),0).getLongVersionCode()!=expected)return;
            prefs.edit().remove("restart").commit();
            context.startActivity(new Intent(context,Main.class).addFlags(
                Intent.FLAG_ACTIVITY_NEW_TASK|Intent.FLAG_ACTIVITY_CLEAR_TASK));
        }catch(Exception e){
            Toast.makeText(context,"Update installed. Open Order of War to play.",Toast.LENGTH_LONG).show();
        }
    }
}
