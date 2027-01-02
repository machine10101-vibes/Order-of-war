package games.grt.orderofwar;

import android.app.Activity;
import android.os.Bundle;
import android.view.View;
import android.webkit.*;
import java.io.IOException;
import java.io.ByteArrayInputStream;

public final class Main extends Activity {
    private WebView browser;
    private volatile byte[] patch;
    private Updater updater;
    private static final String GAME = "https://appassets.androidplatform.net/game.html";

    @Override protected void onCreate(Bundle state) {
        super.onCreate(state);
        browser = new WebView(this);
        setContentView(browser);
        browser.setBackgroundColor(0xff101214);
        WebSettings settings = browser.getSettings();
        settings.setJavaScriptEnabled(true);
        settings.setDomStorageEnabled(true);
        settings.setAllowFileAccess(false);
        settings.setAllowContentAccess(false);
        // The embedded page limits connections to the multiplayer server.
        // Keep navigation and non-game resource requests blocked below.
        settings.setBlockNetworkLoads(false);
        browser.setWebChromeClient(new WebChromeClient());
        browser.setWebViewClient(new WebViewClient(){
            @Override public boolean shouldOverrideUrlLoading(WebView view, WebResourceRequest request){
                return !GAME.equals(request.getUrl().toString());
            }
            @Override public WebResourceResponse shouldInterceptRequest(WebView view, WebResourceRequest request){
                if(GAME.equals(request.getUrl().toString())){
                    try {
                        if(patch!=null)return new WebResourceResponse("text/html","utf-8",new ByteArrayInputStream(patch));
                        return new WebResourceResponse("text/html", "utf-8", getAssets().open("game.html"));
                    } catch (IOException ignored) {}
                }
                return new WebResourceResponse("text/plain","utf-8",new ByteArrayInputStream(new byte[0]));
            }
        });
        updater=new Updater(this);
        updater.start();
    }
    void showGame(byte[] bytes){
        patch=bytes;
        runOnUiThread(()->{if(!isDestroyed()&&!isFinishing())browser.loadUrl(GAME);});
    }
    @Override public void onWindowFocusChanged(boolean focus){
        super.onWindowFocusChanged(focus);
        if(focus)getWindow().getDecorView().setSystemUiVisibility(
            View.SYSTEM_UI_FLAG_FULLSCREEN|View.SYSTEM_UI_FLAG_HIDE_NAVIGATION|View.SYSTEM_UI_FLAG_IMMERSIVE_STICKY);
    }
    @Override protected void onPause(){ browser.onPause();super.onPause(); }
    @Override protected void onResume(){ super.onResume();browser.onResume();updater.resume(); }
    @Override protected void onDestroy(){ browser.destroy();super.onDestroy(); }
    @Override public void onBackPressed(){
        browser.evaluateJavascript("(function(){const panel=document.querySelector('dialog[open]');if(panel){const close=panel.querySelector('#close');if(close)close.click();else panel.close();return true}const p=document.getElementById('pause');if(p&&p.offsetWidth){p.click();return true}return false})()", result->{
            if(!"true".equals(result))moveTaskToBack(true);
        });
    }
}
