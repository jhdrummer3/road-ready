package io.github.jhdrummer3.roadready;

import android.app.Activity;
import android.content.SharedPreferences;
import android.content.pm.ActivityInfo;
import android.content.res.Configuration;
import android.net.Uri;
import android.os.Build;
import android.os.Bundle;
import android.os.VibrationEffect;
import android.os.Vibrator;
import android.view.WindowManager;
import android.webkit.JavascriptInterface;
import android.webkit.WebResourceRequest;
import android.webkit.WebResourceResponse;
import android.webkit.WebSettings;
import android.webkit.WebView;
import android.webkit.WebViewClient;

import java.io.ByteArrayInputStream;
import java.io.IOException;
import java.io.InputStream;
import java.nio.charset.StandardCharsets;

/**
 * Road Ready for Android. The game itself is the same web page as on Sona
 * and the iPhone. It is stored inside the app and shown in a WebView,
 * which TalkBack reads like any web page. This class adds what a web page
 * can't do alone: locking portrait or landscape, vibrating, keeping the
 * screen on while driving, and the Back button.
 */
public class MainActivity extends Activity {
    // A private web address that never leaves the phone. Android reserves
    // this name for apps serving their own files.
    static final String HOST = "appassets.androidplatform.net";
    static final String START = "https://" + HOST + "/index.html";

    WebView web;
    SharedPreferences prefs;

    @Override
    protected void onCreate(Bundle saved) {
        super.onCreate(saved);
        prefs = getSharedPreferences("road-ready", MODE_PRIVATE);
        applyOrientation(prefs.getString("orientation", "auto"));

        web = new WebView(this);
        WebSettings s = web.getSettings();
        s.setJavaScriptEnabled(true);
        s.setDomStorageEnabled(true);              // the saved game
        s.setMediaPlaybackRequiresUserGesture(false);
        s.setAllowFileAccess(false);
        s.setAllowContentAccess(false);
        s.setTextZoom(Math.round(getResources().getConfiguration().fontScale * 100));
        web.setBackgroundColor(0xFF10141C);
        web.setWebViewClient(new Files());
        web.addJavascriptInterface(new Bridge(), "RRAndroid");
        setContentView(web);
        if (saved != null) web.restoreState(saved);
        else web.loadUrl(START);
    }

    @Override
    protected void onSaveInstanceState(Bundle out) {
        super.onSaveInstanceState(out);
        web.saveState(out);
    }

    @Override
    public void onConfigurationChanged(Configuration c) {
        super.onConfigurationChanged(c);
        web.getSettings().setTextZoom(Math.round(c.fontScale * 100));
    }

    @Override
    protected void onPause() {
        super.onPause();
        web.onPause();
    }

    @Override
    protected void onResume() {
        super.onResume();
        web.onResume();
    }

    /** Back goes back a screen in the game, or closes the app on the title. */
    @Override
    @SuppressWarnings("deprecation")
    public void onBackPressed() {
        web.evaluateJavascript("window.RR_back ? window.RR_back() : false", value -> {
            if (!"true".equals(value)) finish();
        });
    }

    void applyOrientation(String mode) {
        int o = ActivityInfo.SCREEN_ORIENTATION_FULL_USER;
        if ("portrait".equals(mode)) o = ActivityInfo.SCREEN_ORIENTATION_SENSOR_PORTRAIT;
        else if ("landscape".equals(mode)) o = ActivityInfo.SCREEN_ORIENTATION_SENSOR_LANDSCAPE;
        setRequestedOrientation(o);
    }

    /** Serves the game's files from the app's assets/web folder. */
    class Files extends WebViewClient {
        @Override
        public boolean shouldOverrideUrlLoading(WebView view, WebResourceRequest req) {
            // The game never leaves its own pages.
            return !HOST.equals(req.getUrl().getHost());
        }

        @Override
        public WebResourceResponse shouldInterceptRequest(WebView view, WebResourceRequest req) {
            Uri u = req.getUrl();
            if (!HOST.equals(u.getHost())) return null;
            String path = u.getPath();
            if (path == null || path.equals("/") || path.isEmpty()) path = "/index.html";
            if (path.equals("/platform.js")) {
                byte[] b = "window.RR_PLATFORM = \"android\";\n".getBytes(StandardCharsets.UTF_8);
                return new WebResourceResponse("text/javascript", "utf-8", new ByteArrayInputStream(b));
            }
            if (path.contains("..")) return notFound();
            try {
                InputStream in = getAssets().open("web" + path);
                return new WebResourceResponse(mime(path), mime(path).startsWith("text") ? "utf-8" : null, in);
            } catch (IOException e) {
                return notFound();
            }
        }

        WebResourceResponse notFound() {
            WebResourceResponse r = new WebResourceResponse("text/plain", "utf-8",
                new ByteArrayInputStream(new byte[0]));
            r.setStatusCodeAndReasonPhrase(404, "Not found");
            return r;
        }

        String mime(String p) {
            if (p.endsWith(".html")) return "text/html";
            if (p.endsWith(".js")) return "text/javascript";
            if (p.endsWith(".css")) return "text/css";
            if (p.endsWith(".wav")) return "audio/wav";
            if (p.endsWith(".png")) return "image/png";
            if (p.endsWith(".webmanifest") || p.endsWith(".json")) return "application/json";
            return "application/octet-stream";
        }
    }

    /** What the game can ask of the phone. Called from JavaScript as RRAndroid. */
    class Bridge {
        @JavascriptInterface
        public void setOrientation(String mode) {
            prefs.edit().putString("orientation", mode).apply();
            runOnUiThread(() -> applyOrientation(mode));
        }

        @JavascriptInterface
        @SuppressWarnings("deprecation")
        public void vibrate(int ms) {
            Vibrator v = (Vibrator) getSystemService(VIBRATOR_SERVICE);
            if (v == null || !v.hasVibrator()) return;
            if (Build.VERSION.SDK_INT >= 26) v.vibrate(VibrationEffect.createOneShot(ms, VibrationEffect.DEFAULT_AMPLITUDE));
            else v.vibrate(ms);
        }

        @JavascriptInterface
        public void keepScreenOn(boolean on) {
            runOnUiThread(() -> {
                if (on) getWindow().addFlags(WindowManager.LayoutParams.FLAG_KEEP_SCREEN_ON);
                else getWindow().clearFlags(WindowManager.LayoutParams.FLAG_KEEP_SCREEN_ON);
            });
        }

        @JavascriptInterface
        public void quit() {
            runOnUiThread(MainActivity.this::finish);
        }
    }
}
