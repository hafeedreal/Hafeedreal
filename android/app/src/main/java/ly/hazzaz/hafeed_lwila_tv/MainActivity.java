package ly.hazzaz.hafeed_lwila_tv;

import android.app.Activity;
import android.content.Intent;
import android.content.SharedPreferences;
import android.graphics.Color;
import android.net.Uri;
import android.os.Bundle;
import android.view.Window;
import android.view.WindowManager;
import android.graphics.Bitmap;
import android.graphics.BitmapFactory;
import android.webkit.WebChromeClient;
import android.webkit.WebResourceRequest;
import android.webkit.WebResourceResponse;
import java.io.ByteArrayInputStream;
import java.io.ByteArrayOutputStream;
import java.io.File;
import java.io.FileInputStream;
import java.io.FileOutputStream;
import java.io.InputStream;
import java.net.HttpURLConnection;
import java.net.URL;
import java.security.MessageDigest;
import android.os.Build;
import android.provider.Settings;
import androidx.core.content.FileProvider;
import org.json.JSONObject;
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

            @Override
            public void onPageFinished(WebView v, String url) {
                if (!checked) { checked = true; checkUpdate(false); }
                if (!restored) { restored = true; restorePosition(); }
            }

            /* posters: the app fetches them, shrinks them and keeps them on the device, so the lists stay light */
            @Override
            public WebResourceResponse shouldInterceptRequest(WebView v, WebResourceRequest r) {
                Uri u = r.getUrl();
                if (u == null || !"hlimg.local".equals(u.getHost())) return null;
                return poster(u.getQueryParameter("u"), u.getQueryParameter("w"));
            }
        });
        w.setWebChromeClient(new WebChromeClient());
        w.setBackgroundColor(Color.BLACK);
        setContentView(w);
        w.loadUrl("file:///android_asset/index.html");
        trimPosters();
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
        if (url.startsWith("hl://update")) { startUpdate(); return true; }
        if (url.startsWith("hl://checkupdate")) { checkUpdate(true); return true; }
        if (url.startsWith("hl:")) { finish(); return true; }
        return false;
    }

    /* ---------- updates from inside the app (the APK on the download site) ---------- */
    private static final String VERSION_URL = "https://hafeedtv.pages.dev/version.json";
    private boolean checked = false, updating = false, restored = false;
    private String updUrl = null;

    private void checkUpdate(boolean asked) {
        new Thread(() -> {
            try {
                HttpURLConnection c = (HttpURLConnection) new URL(VERSION_URL + "?t=" + System.currentTimeMillis()).openConnection();
                c.setConnectTimeout(8000);
                c.setReadTimeout(8000);
                c.setUseCaches(false);
                if (c.getResponseCode() != 200) { if (asked) ui("HL.app.updNone&&HL.app.updNone(true)"); return; }
                InputStream in = c.getInputStream();
                ByteArrayOutputStream bo = new ByteArrayOutputStream();
                byte[] buf = new byte[4096]; int n;
                while ((n = in.read(buf)) > 0) bo.write(buf, 0, n);
                in.close(); c.disconnect();
                JSONObject j = new JSONObject(bo.toString("UTF-8"));
                int code = j.getInt("code");
                int mine = getPackageManager().getPackageInfo(getPackageName(), 0).versionCode;
                if (code > mine) {
                    updUrl = j.optString("url", "https://hafeedtv.pages.dev/HafeedLwila-TV.apk");
                    ui("HL.app.updateAvailable&&HL.app.updateAvailable(" + JSONObject.quote(j.optString("name", "")) + "," + JSONObject.quote(j.optString("notes", "")) + ")");
                } else if (asked) ui("HL.app.updNone&&HL.app.updNone(false)");
            } catch (Exception e) {
                if (asked) ui("HL.app.updNone&&HL.app.updNone(true)");
            }
        }).start();
    }

    private void ui(String code) { runOnUiThread(() -> js("window.HL&&HL.app&&" + code)); }

    private void startUpdate() {
        if (updating || updUrl == null) return;
        if (Build.VERSION.SDK_INT >= 26 && !getPackageManager().canRequestPackageInstalls()) {
            try { startActivity(new Intent(Settings.ACTION_MANAGE_UNKNOWN_APP_SOURCES, Uri.parse("package:" + getPackageName()))); } catch (Exception e) { }
            ui("HL.app.updNeedPerm&&HL.app.updNeedPerm()");
            return;
        }
        updating = true;
        final String src = updUrl;
        new Thread(() -> {
            try {
                File f = new File(getCacheDir(), "update.apk");
                String cur = src;
                HttpURLConnection c = null;
                for (int i = 0; i < 5; i++) {
                    c = (HttpURLConnection) new URL(cur).openConnection();
                    c.setConnectTimeout(10000);
                    c.setReadTimeout(20000);
                    c.setInstanceFollowRedirects(false);
                    int code = c.getResponseCode();
                    if (code >= 300 && code < 400) { cur = new URL(new URL(cur), c.getHeaderField("Location")).toString(); c.disconnect(); c = null; continue; }
                    if (code != 200) throw new Exception("http " + code);
                    break;
                }
                if (c == null) throw new Exception("redirects");
                long total = c.getContentLengthLong(), got = 0; int last = -1;
                InputStream in = c.getInputStream();
                FileOutputStream out = new FileOutputStream(f);
                byte[] buf = new byte[32768]; int n;
                while ((n = in.read(buf)) > 0) {
                    out.write(buf, 0, n); got += n;
                    int pct = total > 0 ? (int) (got * 100 / total) : -1;
                    if (pct != last && (pct % 5 == 0)) { last = pct; ui("HL.app.updProgress&&HL.app.updProgress(" + pct + ")"); }
                }
                out.close(); in.close(); c.disconnect();
                Uri uri = FileProvider.getUriForFile(this, getPackageName() + ".files", f);
                Intent i = new Intent(Intent.ACTION_VIEW);
                i.setDataAndType(uri, "application/vnd.android.package-archive");
                i.addFlags(Intent.FLAG_GRANT_READ_URI_PERMISSION | Intent.FLAG_ACTIVITY_NEW_TASK);
                runOnUiThread(() -> {
                    try { startActivity(i); ui("HL.app.updProgress&&HL.app.updProgress(100)"); }
                    catch (Exception e) { ui("HL.app.updFail&&HL.app.updFail()"); }
                });
            } catch (Exception e) {
                ui("HL.app.updFail&&HL.app.updFail()");
            } finally { updating = false; }
        }).start();
    }

    private File imgDir;

    private WebResourceResponse poster(String src, String w) {
        try {
            if (src == null || !src.startsWith("http")) return miss();
            if (imgDir == null) { imgDir = new File(getCacheDir(), "posters"); imgDir.mkdirs(); }
            int want = 400;
            try { want = Math.max(120, Math.min(900, Integer.parseInt(w))); } catch (Exception e) { }
            MessageDigest md = MessageDigest.getInstance("MD5");
            byte[] h = md.digest((src + "|" + want).getBytes("UTF-8"));
            StringBuilder sb = new StringBuilder();
            for (byte x : h) sb.append(String.format("%02x", x));
            File f = new File(imgDir, sb.toString() + ".jpg");
            if (f.exists() && f.length() > 0) return ok(new FileInputStream(f));
            byte[] raw = download(src);
            if (raw == null) return miss();
            BitmapFactory.Options o = new BitmapFactory.Options();
            o.inJustDecodeBounds = true;
            BitmapFactory.decodeByteArray(raw, 0, raw.length, o);
            if (o.outWidth <= 0) return miss();
            int sample = 1;
            while (o.outWidth / (sample * 2) >= want) sample *= 2;
            BitmapFactory.Options o2 = new BitmapFactory.Options();
            o2.inSampleSize = sample;
            Bitmap b = BitmapFactory.decodeByteArray(raw, 0, raw.length, o2);
            if (b == null) return miss();
            if (b.getWidth() > want * 1.25) {
                Bitmap s2 = Bitmap.createScaledBitmap(b, want, Math.max(1, b.getHeight() * want / b.getWidth()), true);
                if (s2 != b) { b.recycle(); b = s2; }
            }
            ByteArrayOutputStream out = new ByteArrayOutputStream();
            b.compress(Bitmap.CompressFormat.JPEG, 82, out);
            b.recycle();
            byte[] small = out.toByteArray();
            try {
                File tmp = new File(imgDir, sb.toString() + ".tmp" + Thread.currentThread().getId());
                FileOutputStream fo = new FileOutputStream(tmp);
                fo.write(small); fo.close();
                tmp.renameTo(f);
            } catch (Exception e) { }
            return ok(new ByteArrayInputStream(small));
        } catch (Throwable t) {
            return miss();
        }
    }

    private byte[] download(String src) {
        try {
            String cur = src;
            for (int i = 0; i < 5; i++) {
                HttpURLConnection c = (HttpURLConnection) new URL(cur).openConnection();
                c.setConnectTimeout(8000);
                c.setReadTimeout(12000);
                c.setInstanceFollowRedirects(false);
                c.setRequestProperty("User-Agent", "Mozilla/5.0 (Linux; Android) HafeedLwila");
                int code = c.getResponseCode();
                if (code >= 300 && code < 400) {
                    String loc = c.getHeaderField("Location");
                    c.disconnect();
                    if (loc == null) return null;
                    cur = new URL(new URL(cur), loc).toString();
                    continue;
                }
                if (code != 200) { c.disconnect(); return null; }
                InputStream in = c.getInputStream();
                ByteArrayOutputStream bo = new ByteArrayOutputStream();
                byte[] buf = new byte[16384];
                int n, total = 0;
                while ((n = in.read(buf)) > 0) {
                    bo.write(buf, 0, n); total += n;
                    if (total > 12 * 1024 * 1024) { in.close(); c.disconnect(); return null; }
                }
                in.close(); c.disconnect();
                return bo.toByteArray();
            }
        } catch (Exception e) { }
        return null;
    }

    private WebResourceResponse ok(InputStream in) {
        WebResourceResponse r = new WebResourceResponse("image/jpeg", null, in);
        java.util.Map<String, String> hd = new java.util.HashMap<>();
        hd.put("Access-Control-Allow-Origin", "*");
        hd.put("Cache-Control", "max-age=604800");
        r.setResponseHeaders(hd);
        return r;
    }

    private WebResourceResponse miss() {
        WebResourceResponse r = new WebResourceResponse("text/plain", null, new ByteArrayInputStream(new byte[0]));
        r.setStatusCodeAndReasonPhrase(404, "Not Found");
        return r;
    }

    /* keep the poster store from growing forever */
    private void trimPosters() {
        new Thread(() -> {
            try {
                File d = new File(getCacheDir(), "posters");
                File[] fs = d.listFiles();
                if (fs == null || fs.length < 4000) return;
                java.util.Arrays.sort(fs, (a, b) -> Long.compare(a.lastModified(), b.lastModified()));
                for (int i = 0; i < fs.length - 2500; i++) fs[i].delete();
            } catch (Exception e) { }
        }).start();
    }

    /* the last place the movie player wrote before the app was closed */
    private void restorePosition() {
        SharedPreferences p = getSharedPreferences("hlpos", MODE_PRIVATE);
        String u = p.getString("u", null);
        if (u == null) return;
        js("window.HL&&HL.player&&HL.player.nativeRestore&&HL.player.nativeRestore(" + JSONObject.quote(u) + "," + p.getInt("p", 0) + "," + p.getInt("d", 0) + "," + p.getLong("ts", 0) + ")");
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
        if (req != 7) return;
        if (data == null) {
            /* the player was closed by the system, not by the Back button */
            SharedPreferences p = getSharedPreferences("hlpos", MODE_PRIVATE);
            data = new Intent();
            data.putExtra("pos", p.getInt("p", 0));
            data.putExtra("dur", p.getInt("d", 0));
        }
        js("window.HL&&HL.player&&HL.player.nativeDone&&HL.player.nativeDone(" + data.getIntExtra("pos", 0) + "," + data.getIntExtra("dur", 0) + "," + data.getBooleanExtra("end", false) + ")");
    }
}
