package games.grt.orderofwar;

import android.content.*;
import android.content.pm.PackageInstaller;
import android.widget.Toast;

public final class UpdateResult extends BroadcastReceiver {
    @Override public void onReceive(Context context,Intent result){
        int status=result.getIntExtra(PackageInstaller.EXTRA_STATUS,PackageInstaller.STATUS_FAILURE);
        if(status==PackageInstaller.STATUS_PENDING_USER_ACTION){
            Intent prompt=result.getParcelableExtra(Intent.EXTRA_INTENT);
            if(prompt!=null)try{
                context.startActivity(prompt.addFlags(Intent.FLAG_ACTIVITY_NEW_TASK));
                return;
            }catch(ActivityNotFoundException ignored){}
        }
        if(status!=PackageInstaller.STATUS_SUCCESS)
            Toast.makeText(context,"App update deferred until next launch",Toast.LENGTH_SHORT).show();
    }
}
