package club.owlpost.mobile;
import android.app.Activity;
import android.os.Bundle;
import android.view.View;
import android.view.WindowInsets;
import android.os.Build;
import android.webkit.*;
import java.io.*;
import java.util.*;
public final class MainActivity extends Activity {
 private WebView page;
 private static final String GAME="https://appassets.androidplatform.net/index.html";
 @Override public void onCreate(Bundle state){
  super.onCreate(state);
  page=new WebView(this);
  page.setBackgroundColor(0xff091425);
  WebSettings prefs=page.getSettings();
  prefs.setJavaScriptEnabled(true);
  prefs.setDomStorageEnabled(true);
  prefs.setAllowFileAccess(false);prefs.setAllowContentAccess(false);
  prefs.setSupportMultipleWindows(false);prefs.setSupportZoom(false);
  prefs.setMixedContentMode(WebSettings.MIXED_CONTENT_NEVER_ALLOW);
  page.setWebChromeClient(new WebChromeClient());
  page.setWebViewClient(new WebViewClient(){
   @Override public boolean shouldOverrideUrlLoading(WebView v,WebResourceRequest req){return !GAME.equals(req.getUrl().toString());}
   @Override public WebResourceResponse shouldInterceptRequest(WebView v,WebResourceRequest req){
    if(!"appassets.androidplatform.net".equals(req.getUrl().getHost()))return null;
    if(GAME.equals(req.getUrl().toString())){
     try{return new WebResourceResponse("text/html","UTF-8",getAssets().open("index.html"));}
     catch(IOException missing){return new WebResourceResponse("text/plain","UTF-8",new ByteArrayInputStream("Game unavailable".getBytes()));}
    }
    return new WebResourceResponse("text/plain","UTF-8",null);
   }
  });
  if(Build.VERSION.SDK_INT>=35){
   page.setOnApplyWindowInsetsListener((v,ins)->{
    android.graphics.Insets b=ins.getInsets(WindowInsets.Type.systemBars()|WindowInsets.Type.displayCutout()|WindowInsets.Type.ime());
    v.setPadding(b.left,b.top,b.right,b.bottom);return ins;
   });
  }
  setContentView(page);page.loadUrl(GAME);
 }
 @Override public void onBackPressed(){page.evaluateJavascript("window.owlBack ? window.owlBack() : false",r->{if(!"true".equals(r))moveTaskToBack(true);});}
 @Override public void onPause(){page.onPause();super.onPause();}
 @Override public void onResume(){super.onResume();if(page!=null)page.onResume();}
 @Override public void onDestroy(){page.destroy();super.onDestroy();}
}
