package ly.hazzaz.hafeed_lwila_tv;

import android.app.Activity;
import android.content.Intent;
import android.graphics.Color;
import android.net.Uri;
import android.os.Bundle;
import android.view.Window;
import android.view.WindowManager;
import android.webkit.WebChromeClient;
import android.webkit.WebSettings;
import android.webkit.WebView;
import android.webkit.WebViewClient;

/* The app screens are the web app inside a WebView; movies go to PlayerActivity (ExoPlayer + FFmpeg audio). */
public class MainActivity extends Activity {
    private WebView w;

    @Override
    protected void onCreate(Bundle b) {
        super.onCreate(b);
        requestWindowFeature(Window.FEATURE_NO_TITLE);
        getWindow().addFlags(WindowManager.LayoutParams.FLAG_FULLSCREEN | WindowManager.LayoutParams.FLAG_KEEP_SCREEN_ON);
        w = new WebView(this);
        WebSettings s = w.getSettings();
        s.setJavaScriptEnabled(true);
        s.setDomStorageEnabled(true);
        s.setDatabaseEnabled(true);
        s.setAllowFileAccess(true);
        s.setAllowUniversalAccessFromFileURLs(true);
        s.setAllowFileAccessFromFileURLs(true);
        s.setMediaPlaybackRequiresUserGesture(false);
        s.setMixedContentMode(WebSettings.MIXED_CONTENT_ALWAYS_ALLOW);
        w.setWebViewClient(new WebViewClient() {
            @Override
            public boolean shouldOverrideUrlLoading(WebView v, String url) { return handle(url); }
        });
        w.setWebChromeClient(new WebChromeClient());
        w.setBackgroundColor(Color.BLACK);
        setContentView(w);
        w.loadUrl("file:///android_asset/index.html");
        w.requestFocus();
    }

    private boolean handle(String url) {
        if (url == null) return false;
        if (url.startsWith("hl://play")) {
            Uri u = Uri.parse(url);
            Intent i = new Intent(this, PlayerActivity.class);
            i.putExtra("u", u.getQueryParameter("u"));
            i.putExtra("t", u.getQueryParameter("t"));
            int p = 0;
            try { p = Integer.parseInt(u.getQueryParameter("p")); } catch (Exception e) { }
            i.putExtra("p", p);
            startActivityForResult(i, 7);
            return true;
        }
        if (url.startsWith("hl://ext")) {
            try {
                Intent v = new Intent(Intent.ACTION_VIEW);
                v.setDataAndType(Uri.parse(Uri.parse(url).getQueryParameter("u")), "video/*");
                startActivity(Intent.createChooser(v, "Open with"));
            } catch (Exception e) { }
            return true;
        }
        if (url.startsWith("hl:")) { finish(); return true; }
        return false;
    }

    private void js(String code) { if (w != null) w.loadUrl("javascript:" + code); }

    @Override
    public void onBackPressed() { js("window.HL&&HL.app&&HL.app.androidBack&&HL.app.androidBack()"); }

    @Override
    protected void onPause() {
        super.onPause();
        js("window.HL&&HL.app&&HL.app.androidPause&&HL.app.androidPause()");
    }

    @Override
    protected void onActivityResult(int req, int res, Intent data) {
        super.onActivityResult(req, res, data);
        if (data == null) return;
        js("window.HL&&HL.player&&HL.player.nativeDone&&HL.player.nativeDone(" + data.getIntExtra("pos", 0) + "," + data.getIntExtra("dur", 0) + ")");
    }
}
