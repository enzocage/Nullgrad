package io.enzocage.nullgrad;

import android.annotation.SuppressLint;
import android.app.Activity;
import android.content.res.AssetManager;
import android.graphics.Color;
import android.net.Uri;
import android.os.Build;
import android.os.Bundle;
import android.view.View;
import android.view.WindowInsets;
import android.view.WindowInsetsController;
import android.view.WindowManager;
import android.webkit.CookieManager;
import android.webkit.RenderProcessGoneDetail;
import android.webkit.WebResourceRequest;
import android.webkit.WebResourceResponse;
import android.webkit.WebSettings;
import android.webkit.ValueCallback;
import android.webkit.WebView;
import android.webkit.WebViewClient;
import java.io.ByteArrayInputStream;
import java.io.IOException;
import java.util.HashMap;
import java.util.Map;
import java.util.regex.Pattern;

// The HTTPS origin exists only inside this WebView. All requests go to
// the read-only APK assets. No bridge or INTERNET permission is needed.
public final class GameActivity extends Activity {
    private static final String HOST = "appassets.androidplatform.net";
    private static final String ROOT = "/nullgrad/";
    private static final String START = "https://" + HOST + ROOT + "index.html";
    private static final Pattern FILE = Pattern.compile("(?:[a-zA-Z0-9_-]+/)*[a-zA-Z0-9_-]+(?:\\.[a-zA-Z0-9_-]+)+");
    private WebView game;

    @Override @SuppressLint("SetJavaScriptEnabled")
    protected void onCreate(Bundle state) {
        super.onCreate(state);
        getWindow().addFlags(WindowManager.LayoutParams.FLAG_KEEP_SCREEN_ON);
        game = new WebView(this);
        game.setBackgroundColor(Color.rgb(12, 23, 32));
        WebSettings settings = game.getSettings();
        settings.setAllowFileAccess(false);
        settings.setAllowContentAccess(false);
        settings.setJavaScriptEnabled(true);
        settings.setDomStorageEnabled(true);
        settings.setMixedContentMode(WebSettings.MIXED_CONTENT_NEVER_ALLOW);
        settings.setUseWideViewPort(true);
        settings.setSupportZoom(false);
        settings.setTextZoom(100);
        settings.setCacheMode(WebSettings.LOAD_NO_CACHE);
        CookieManager.getInstance().setAcceptCookie(false);
        game.setHapticFeedbackEnabled(true);
        game.setVerticalScrollBarEnabled(false);
        game.setHorizontalScrollBarEnabled(false);
        game.setOverScrollMode(View.OVER_SCROLL_NEVER);
        game.setWebViewClient(new WebViewClient() {
            @Override
            public boolean shouldOverrideUrlLoading(WebView view, WebResourceRequest request) {
                return !START.equals(request.getUrl().toString());
            }
            @Override
            public WebResourceResponse shouldInterceptRequest(WebView view, WebResourceRequest request) {
                Uri uri = request.getUrl();
                String path = uri.getPath();
                if (!"GET".equals(request.getMethod()) || !"https".equals(uri.getScheme())
                        || !HOST.equals(uri.getAuthority()) || path == null || !path.startsWith(ROOT)) {
                    return missing();
                }
                String file = path.substring(ROOT.length());
                if (!FILE.matcher(file).matches()) return missing();
                String type = mime(file.substring(file.lastIndexOf('.') + 1));
                String charset = type.startsWith("text/") ? "UTF-8" : null;
                try {
                    Map<String, String> headers = new HashMap<>();
                    headers.put("X-Content-Type-Options", "nosniff");
                    headers.put("Cache-Control", "no-store");
                    return new WebResourceResponse(type, charset, 200, "OK", headers,
                            getAssets().open(file, AssetManager.ACCESS_STREAMING));
                } catch (IOException e) {
                    return missing();
                }
            }
            @Override
            public boolean onRenderProcessGone(WebView view, RenderProcessGoneDetail detail) {
                // A renderer reclaimed by Android cannot be used again.
                game = null;
                detach(view);
                if (detail.didCrash()) finish();
                else recreate();
                return true;
            }
        });
        setContentView(game);
        immersive();
        game.loadUrl(START);
    }

    private static WebResourceResponse missing() {
        return new WebResourceResponse("text/plain", "UTF-8", 404, "Not found",
                null, new ByteArrayInputStream(new byte[0]));
    }

    private static String mime(String extension) {
        switch (extension) {
            case "html": return "text/html";
            case "css": return "text/css";
            case "js": return "text/javascript";
            case "webmanifest": return "application/manifest+json";
            case "mp3": return "audio/mpeg";
            case "png": return "image/png";
            case "svg": return "image/svg+xml";
            case "ico": return "image/x-icon";
            case "webp": return "image/webp";
            case "wasm": return "application/wasm";
            case "woff2": return "font/woff2";
            case "gz": return "application/octet-stream";
            default: return "text/plain";
        }
    }

    @SuppressWarnings("deprecation")
    private void immersive() {
        if (game == null) return;
        if (Build.VERSION.SDK_INT >= 30) {
            WindowInsetsController c = getWindow().getInsetsController();
            if (c != null) {
                c.setSystemBarsBehavior(WindowInsetsController.BEHAVIOR_SHOW_TRANSIENT_BARS_BY_SWIPE);
                c.hide(WindowInsets.Type.systemBars());
            }
        } else {
            game.setSystemUiVisibility(View.SYSTEM_UI_FLAG_IMMERSIVE_STICKY |
                    View.SYSTEM_UI_FLAG_HIDE_NAVIGATION | View.SYSTEM_UI_FLAG_FULLSCREEN |
                    View.SYSTEM_UI_FLAG_LAYOUT_FULLSCREEN | View.SYSTEM_UI_FLAG_LAYOUT_HIDE_NAVIGATION |
                    View.SYSTEM_UI_FLAG_LAYOUT_STABLE);
        }
    }

    @Override public void onWindowFocusChanged(boolean focus) {
        super.onWindowFocusChanged(focus);
        if (focus) immersive();
    }

    @Override @SuppressWarnings("deprecation")
    public void onBackPressed() {
        if (game == null) { finish(); return; }
        game.evaluateJavascript(
            "(function(){if(document.body.dataset.screen==='home')return true;" +
            "window.dispatchEvent(new KeyboardEvent('keydown',{code:'Escape',cancelable:true}));return false;})()",
            new ValueCallback<String>() {
                @Override public void onReceiveValue(String exit) {
                    if ("true".equals(exit)) finish();
                }
            });
    }

    @Override protected void onPause() {
        if (game != null) {
            game.evaluateJavascript("window.dispatchEvent(new Event('blur'))", null);
            game.onPause();
        }
        super.onPause();
    }
    @Override protected void onResume() {
        super.onResume();
        if (game != null) game.onResume();
    }
    private void detach(WebView view) {
        if (view.getParent() instanceof android.view.ViewGroup) {
            ((android.view.ViewGroup) view.getParent()).removeView(view);
        }
        view.destroy();
    }

    @Override protected void onDestroy() {
        if (game != null) {
            game.stopLoading();
            detach(game);
            game = null;
        }
        super.onDestroy();
    }
}
