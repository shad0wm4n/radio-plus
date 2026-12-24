package si.radioplus.tv;

import android.app.Activity;
import android.os.Bundle;
import android.view.KeyEvent;
import android.view.View;
import android.webkit.WebChromeClient;
import android.webkit.JavascriptInterface;
import android.view.WindowManager;
import android.webkit.WebResourceRequest;
import android.webkit.WebView;
import android.webkit.WebViewClient;
import android.webkit.WebSettings;
import android.widget.Toast;
import android.content.Intent;
import android.net.Uri;
import java.io.InputStream;
import java.io.ByteArrayOutputStream;
import java.nio.charset.StandardCharsets;

public class MainActivity extends Activity {
    private static final String RADIO_URL="https://slo-radio.netlify.app/";
    private WebView web;
    private boolean exitArmed=false;
    private long okDown=0;
    private boolean okLong=false;
    private String tvScript="";
    private boolean foreground=false;
    private boolean backPending=false;
    private void screen(boolean active,int percent){
        if(!foreground){getWindow().clearFlags(WindowManager.LayoutParams.FLAG_KEEP_SCREEN_ON);return;}
        if(active)getWindow().addFlags(WindowManager.LayoutParams.FLAG_KEEP_SCREEN_ON);
        else getWindow().clearFlags(WindowManager.LayoutParams.FLAG_KEEP_SCREEN_ON);
        WindowManager.LayoutParams attrs=getWindow().getAttributes();
        // The TV view dims its own pixels, independent of hardware backlight support.
        if(attrs.screenBrightness!=-1f){attrs.screenBrightness=-1f;getWindow().setAttributes(attrs);}
    }
    public final class ScreenBridge {
        @JavascriptInterface public void update(boolean active,int percent){
            runOnUiThread(()->{
                if(web==null||web.getUrl()==null)return;
                Uri uri=Uri.parse(web.getUrl());
                if("https".equals(uri.getScheme())&&"slo-radio.netlify.app".equals(uri.getHost()))screen(active,percent);
            });
        }
    }

    private String readAsset(String name){
        try(InputStream in=getAssets().open(name);ByteArrayOutputStream out=new ByteArrayOutputStream()){
            byte[] buf=new byte[4096];int n;while((n=in.read(buf))!=-1)out.write(buf,0,n);
            return out.toString("UTF-8");
        }catch(Exception e){return "";}
    }
    private void runJs(String js){if(web!=null)web.evaluateJavascript(js,null);}

    @Override public void onCreate(Bundle b){
        super.onCreate(b);
        foreground=true;
        getWindow().getDecorView().setSystemUiVisibility(
          View.SYSTEM_UI_FLAG_FULLSCREEN|View.SYSTEM_UI_FLAG_HIDE_NAVIGATION|View.SYSTEM_UI_FLAG_IMMERSIVE_STICKY);
        tvScript=readAsset("tv-simple.js");
        web=new WebView(this);
        web.setBackgroundColor(0xFF171C25);
        web.setFocusable(true);
        web.setFocusableInTouchMode(true);
        web.setWebChromeClient(new WebChromeClient());
        web.addJavascriptInterface(new ScreenBridge(),"RadioTvScreen");
        WebSettings settings=web.getSettings();
        settings.setJavaScriptEnabled(true);
        settings.setDomStorageEnabled(true);
        settings.setMediaPlaybackRequiresUserGesture(false);
        settings.setMixedContentMode(WebSettings.MIXED_CONTENT_NEVER_ALLOW);
        settings.setAllowFileAccess(false);
        settings.setAllowContentAccess(false);
        settings.setSupportZoom(false);
        web.setWebViewClient(new WebViewClient(){
            @Override public boolean shouldOverrideUrlLoading(WebView v,WebResourceRequest req){
                Uri u=req.getUrl();
                if("https".equals(u.getScheme())&&"slo-radio.netlify.app".equals(u.getHost()))return false;
                try{startActivity(new Intent(Intent.ACTION_VIEW,u));}
                catch(Exception e){Toast.makeText(MainActivity.this,"Povezave ni mogoče odpreti",Toast.LENGTH_SHORT).show();}
                return true;
            }
            @Override public void onPageFinished(WebView v,String url){
                Uri uri=Uri.parse(url);
                if("https".equals(uri.getScheme())&&"slo-radio.netlify.app".equals(uri.getHost())&&!tvScript.isEmpty())v.evaluateJavascript(tvScript,null);
            }
        });
        setContentView(web);
        web.loadUrl(RADIO_URL);
        web.requestFocus();
    }

    @Override public boolean dispatchKeyEvent(KeyEvent e){
        int key=e.getKeyCode();
        String dir=null;
        if(key==KeyEvent.KEYCODE_DPAD_LEFT)dir="left";
        else if(key==KeyEvent.KEYCODE_DPAD_RIGHT)dir="right";
        else if(key==KeyEvent.KEYCODE_DPAD_UP)dir="up";
        else if(key==KeyEvent.KEYCODE_DPAD_DOWN)dir="down";
        if(dir!=null){
            if(e.getAction()==KeyEvent.ACTION_DOWN&&e.getRepeatCount()==0){
                exitArmed=false;
                runJs("window.RadioTvNav&&RadioTvNav.move('"+dir+"')");
            }
            return true; // Never let WebView trap focus in an HTML volume slider.
        }
        if(key==KeyEvent.KEYCODE_CHANNEL_UP||key==KeyEvent.KEYCODE_CHANNEL_DOWN){
            if(e.getAction()==KeyEvent.ACTION_DOWN&&e.getRepeatCount()==0){exitArmed=false;runJs("window.RadioTvNav&&RadioTvNav.page("+(key==KeyEvent.KEYCODE_CHANNEL_UP?1:-1)+")");}
            return true;
        }
        if(key==KeyEvent.KEYCODE_DPAD_CENTER||key==KeyEvent.KEYCODE_ENTER){
            if(e.getAction()==KeyEvent.ACTION_DOWN){
                if(e.getRepeatCount()==0){okDown=e.getEventTime();okLong=false;exitArmed=false;}
                else if(!okLong&&e.getEventTime()-okDown>=650){okLong=true;runJs("window.RadioTvNav&&RadioTvNav.favorite()");}
            }else if(e.getAction()==KeyEvent.ACTION_UP&&!e.isCanceled()&&!okLong){
                runJs(e.getEventTime()-okDown>=650?"window.RadioTvNav&&RadioTvNav.favorite()":"window.RadioTvNav&&RadioTvNav.select()");
            }
            return true;
        }
        if(key==KeyEvent.KEYCODE_MENU){
            if(e.getAction()==KeyEvent.ACTION_DOWN&&e.getRepeatCount()==0)
                runJs("window.RadioTvNav&&RadioTvNav.favorite()");
            return true;
        }
        if(key==KeyEvent.KEYCODE_BACK){
            if(e.getAction()==KeyEvent.ACTION_UP&&!backPending){
                if(exitArmed){moveTaskToBack(true);exitArmed=false;}
                else if(web!=null){
                    backPending=true;
                    web.evaluateJavascript("!!(window.RadioTvNav&&RadioTvNav.back())",result->{
                        backPending=false;
                        if("true".equals(result)){exitArmed=false;return;}
                        exitArmed=true;
                        Toast.makeText(this,"Nazaj še enkrat za izhod iz Radio+ TV",Toast.LENGTH_SHORT).show();
                    });
                }
            }
            return true;
        }
        return super.dispatchKeyEvent(e); // Hardware volume keys work as normal.
    }
    @Override public void onBackPressed(){runJs("window.RadioTvNav&&RadioTvNav.back()");}
    @Override protected void onPause(){foreground=false;exitArmed=false;getWindow().clearFlags(WindowManager.LayoutParams.FLAG_KEEP_SCREEN_ON);WindowManager.LayoutParams a=getWindow().getAttributes();a.screenBrightness=-1f;getWindow().setAttributes(a);runJs("window.RadioTvNav&&RadioTvNav.foreground(false)");super.onPause();}
    @Override protected void onResume(){super.onResume();foreground=true;runJs("window.RadioTvNav&&RadioTvNav.foreground(true)");}
    @Override protected void onDestroy(){
        if(web!=null){web.loadUrl("about:blank");web.destroy();web=null;}
        super.onDestroy();
    }
}
