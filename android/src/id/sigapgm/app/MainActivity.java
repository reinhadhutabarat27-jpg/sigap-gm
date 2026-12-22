package id.sigapgm.app;

import android.Manifest;
import android.app.Activity;
import android.content.ContentValues;
import android.content.Intent;
import android.content.pm.PackageManager;
import android.content.res.AssetManager;
import android.graphics.Color;
import android.net.Uri;
import android.os.Build;
import android.os.Bundle;
import android.os.Environment;
import android.provider.MediaStore;
import android.util.Base64;
import android.view.View;
import android.webkit.*;
import android.widget.Toast;
import java.io.*;
import java.util.*;

public class MainActivity extends Activity {
    static final String HOST = "appassets.sigapgm.id";
    static final String BASE = "https://" + HOST + "/";
    WebView web;
    ValueCallback<Uri[]> fileCb;
    Uri camUri;
    PermissionRequest pendingPerm;
    GeolocationPermissions.Callback geoCb; String geoOrigin;

    @Override protected void onCreate(Bundle b) {
        super.onCreate(b);
        web = new WebView(this);
        web.setBackgroundColor(Color.parseColor("#071124"));
        setContentView(web);
        WebSettings s = web.getSettings();
        s.setJavaScriptEnabled(true);
        s.setDomStorageEnabled(true);
        s.setDatabaseEnabled(true);
        s.setGeolocationEnabled(true);
        s.setMediaPlaybackRequiresUserGesture(false);
        s.setAllowFileAccess(false);
        s.setCacheMode(WebSettings.LOAD_DEFAULT);
        s.setSupportZoom(false);
        s.setMixedContentMode(WebSettings.MIXED_CONTENT_NEVER_ALLOW);
        s.setUserAgentString(s.getUserAgentString() + " SIGAPGM-Android/2.4");
        web.addJavascriptInterface(new Bridge(), "SigapAndroid");
        web.setWebViewClient(new WebViewClient() {
            @Override public WebResourceResponse shouldInterceptRequest(WebView v, WebResourceRequest r) {
                Uri u = r.getUrl();
                if (HOST.equals(u.getHost())) return asset(u.getPath());
                return null;
            }
            @Override public boolean shouldOverrideUrlLoading(WebView v, WebResourceRequest r) {
                Uri u = r.getUrl();
                if (HOST.equals(u.getHost())) return false;
                try { startActivity(new Intent(Intent.ACTION_VIEW, u)); } catch (Exception e) { toast("Tidak dapat membuka tautan"); }
                return true;
            }
        });
        web.setWebChromeClient(new WebChromeClient() {
            @Override public void onGeolocationPermissionsShowPrompt(String origin, GeolocationPermissions.Callback cb) {
                if (hasLoc()) cb.invoke(origin, true, false);
                else { geoCb = cb; geoOrigin = origin; requestPermissions(new String[]{Manifest.permission.ACCESS_FINE_LOCATION, Manifest.permission.ACCESS_COARSE_LOCATION}, 11); }
            }
            @Override public void onPermissionRequest(final PermissionRequest req) {
                runOnUiThread(new Runnable() { public void run() {
                    if (checkSelfPermission(Manifest.permission.CAMERA) == PackageManager.PERMISSION_GRANTED) req.grant(req.getResources());
                    else { pendingPerm = req; requestPermissions(new String[]{Manifest.permission.CAMERA}, 12); }
                }});
            }
            @Override public boolean onShowFileChooser(WebView v, ValueCallback<Uri[]> cb, FileChooserParams p) {
                if (fileCb != null) fileCb.onReceiveValue(null);
                fileCb = cb;
                String[] acc = p != null ? p.getAcceptTypes() : null;
                boolean imageOnly = acc != null && acc.length > 0;
                if (acc != null) for (String a : acc) if (a == null || !a.trim().startsWith("image/")) imageOnly = false;
                Intent pick = new Intent(Intent.ACTION_GET_CONTENT); pick.addCategory(Intent.CATEGORY_OPENABLE);
                pick.setType(imageOnly ? "image/*" : "*/*");
                Intent chooser = Intent.createChooser(pick, imageOnly ? "Ambil foto" : "Pilih file");
                if (imageOnly && checkSelfPermission(Manifest.permission.CAMERA) == PackageManager.PERMISSION_GRANTED) {
                    try {
                        ContentValues cv = new ContentValues();
                        cv.put(MediaStore.Images.Media.DISPLAY_NAME, "SIGAPGM_" + System.currentTimeMillis() + ".jpg");
                        cv.put(MediaStore.Images.Media.MIME_TYPE, "image/jpeg");
                        camUri = getContentResolver().insert(MediaStore.Images.Media.EXTERNAL_CONTENT_URI, cv);
                        Intent cam = new Intent(MediaStore.ACTION_IMAGE_CAPTURE); cam.putExtra(MediaStore.EXTRA_OUTPUT, camUri);
                        chooser.putExtra(Intent.EXTRA_INITIAL_INTENTS, new Intent[]{cam});
                    } catch (Exception e) { camUri = null; }
                }
                try { startActivityForResult(chooser, 21); } catch (Exception e) { fileCb = null; return false; }
                return true;
            }
        });
        List<String> need = new ArrayList<>();
        if (!hasLoc()) need.add(Manifest.permission.ACCESS_FINE_LOCATION);
        if (checkSelfPermission(Manifest.permission.CAMERA) != PackageManager.PERMISSION_GRANTED) need.add(Manifest.permission.CAMERA);
        if (!need.isEmpty()) requestPermissions(need.toArray(new String[0]), 10);
        if (b != null) web.restoreState(b); else web.loadUrl(BASE + "index.html");
    }

    boolean hasLoc() { return checkSelfPermission(Manifest.permission.ACCESS_FINE_LOCATION) == PackageManager.PERMISSION_GRANTED; }

    WebResourceResponse asset(String path) {
        try {
            if (path == null || path.equals("/") || path.isEmpty()) path = "/index.html";
            String p = "www" + path;
            InputStream in = getAssets().open(p, AssetManager.ACCESS_STREAMING);
            WebResourceResponse r = new WebResourceResponse(mime(p), mime(p).startsWith("text") || p.endsWith(".js") || p.endsWith(".json") || p.endsWith(".webmanifest") ? "utf-8" : null, in);
            Map<String, String> h = new HashMap<>(); h.put("Cache-Control", "no-cache"); h.put("Access-Control-Allow-Origin", "*"); r.setResponseHeaders(h);
            return r;
        } catch (IOException e) {
            return new WebResourceResponse("text/plain", "utf-8", 404, "Not Found", null, new ByteArrayInputStream(new byte[0]));
        }
    }
    static String mime(String p) {
        if (p.endsWith(".html")) return "text/html";
        if (p.endsWith(".js")) return "application/javascript";
        if (p.endsWith(".css")) return "text/css";
        if (p.endsWith(".png")) return "image/png";
        if (p.endsWith(".jpg") || p.endsWith(".jpeg")) return "image/jpeg";
        if (p.endsWith(".svg")) return "image/svg+xml";
        if (p.endsWith(".json") || p.endsWith(".webmanifest")) return "application/json";
        return "application/octet-stream";
    }

    @Override public void onRequestPermissionsResult(int code, String[] perms, int[] res) {
        boolean ok = res.length > 0 && res[0] == PackageManager.PERMISSION_GRANTED;
        if (code == 11 && geoCb != null) { geoCb.invoke(geoOrigin, ok, false); geoCb = null; }
        if (code == 12 && pendingPerm != null) { if (ok) pendingPerm.grant(pendingPerm.getResources()); else pendingPerm.deny(); pendingPerm = null; }
    }

    @Override protected void onActivityResult(int req, int res, Intent data) {
        if (req == 21 && fileCb != null) {
            Uri[] out = null;
            if (res == RESULT_OK) {
                if (data != null && data.getData() != null) out = new Uri[]{data.getData()};
                else if (camUri != null) out = new Uri[]{camUri};
            } else if (camUri != null) { try { getContentResolver().delete(camUri, null, null); } catch (Exception e) {} }
            fileCb.onReceiveValue(out); fileCb = null; camUri = null;
            return;
        }
        super.onActivityResult(req, res, data);
    }

    @Override public void onBackPressed() {
        web.evaluateJavascript("(function(){var L=document.querySelectorAll('.mdl'),m=L[L.length-1];if(m){var x=m.querySelector('[data-x]');if(x)x.click();else m.remove();return 'm'}if(window.UI&&UI.view&&UI.view!=='dash'&&document.getElementById('app')&&!document.getElementById('app').classList.contains('hide')){UI.go('dash');return 'd'}return 'x'})()", new ValueCallback<String>() {
            public void onReceiveValue(String v) { if (v != null && v.contains("x")) MainActivity.super.onBackPressed(); }
        });
    }
    @Override protected void onSaveInstanceState(Bundle o) { super.onSaveInstanceState(o); web.saveState(o); }
    void toast(final String t) { runOnUiThread(new Runnable() { public void run() { Toast.makeText(MainActivity.this, t, Toast.LENGTH_LONG).show(); } }); }

    class Bridge {
        @JavascriptInterface public String saveFile(String name, String b64, String mime) {
            try {
                byte[] bytes = Base64.decode(b64, Base64.DEFAULT);
                if (Build.VERSION.SDK_INT >= 29) {
                    ContentValues cv = new ContentValues();
                    cv.put(MediaStore.Downloads.DISPLAY_NAME, name);
                    cv.put(MediaStore.Downloads.MIME_TYPE, mime);
                    cv.put(MediaStore.Downloads.RELATIVE_PATH, Environment.DIRECTORY_DOWNLOADS + "/SIGAP-GM");
                    Uri u = getContentResolver().insert(MediaStore.Downloads.EXTERNAL_CONTENT_URI, cv);
                    OutputStream os = getContentResolver().openOutputStream(u); os.write(bytes); os.close();
                    openFile(u, mime);
                    toast("Tersimpan: Download/SIGAP-GM/" + name);
                    return "Download/SIGAP-GM/" + name;
                } else {
                    if (checkSelfPermission(Manifest.permission.WRITE_EXTERNAL_STORAGE) != PackageManager.PERMISSION_GRANTED) {
                        File f = new File(getExternalFilesDir(Environment.DIRECTORY_DOWNLOADS), name);
                        FileOutputStream fo = new FileOutputStream(f); fo.write(bytes); fo.close();
                        toast("Tersimpan: " + f.getAbsolutePath()); return f.getAbsolutePath();
                    }
                    File dir = new File(Environment.getExternalStoragePublicDirectory(Environment.DIRECTORY_DOWNLOADS), "SIGAP-GM"); dir.mkdirs();
                    File f = new File(dir, name);
                    FileOutputStream fo = new FileOutputStream(f); fo.write(bytes); fo.close();
                    toast("Tersimpan: " + f.getAbsolutePath()); return f.getAbsolutePath();
                }
            } catch (Exception e) { toast("Gagal menyimpan: " + e.getMessage()); return ""; }
        }
        @JavascriptInterface public String version() { return "2.4.0"; }
    }
    void openFile(Uri u, String mime) {
        try { Intent i = new Intent(Intent.ACTION_VIEW); i.setDataAndType(u, mime); i.addFlags(Intent.FLAG_GRANT_READ_URI_PERMISSION); startActivity(Intent.createChooser(i, "Buka file")); } catch (Exception e) { }
    }
}
