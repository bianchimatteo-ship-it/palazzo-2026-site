package it.matteobianchi.politicando2026;

import android.os.Bundle;
import android.os.SystemClock;
import android.view.View;
import android.view.ViewTreeObserver;
import android.webkit.WebView;
import com.getcapacitor.BridgeActivity;

/**
 * The logo of the system stays until the page can draw its own: without this Android took it away at the first (empty) frame of the WebView and an empty screen came between the two logos.
 * Nothing is made longer: it is the time in which there would be nothing to see. After HOLD_MS the screen is handed over anyway, so a slow or broken page never keeps the player out.
 */
public class MainActivity extends BridgeActivity {
    private static final long HOLD_MS = 3000;
    private static final long LOOK_EVERY_MS = 40;
    // the styles have arrived and the logo is decoded: the next frame is the opening
    private static final String READY =
        "(function(){var l=document.querySelectorAll('link[rel=stylesheet]'),i=document.querySelector('.boot-splash img,#app img');" +
        "for(var n=0;n<l.length;n++)if(!l[n].sheet)return false;return l.length>0&&!!i&&i.complete;})()";
    private boolean ready = false;

    @Override
    public void onCreate(Bundle savedInstanceState) {
        registerPlugin(PushConfigPlugin.class);
        super.onCreate(savedInstanceState);
        final WebView web = getBridge() == null ? null : getBridge().getWebView();
        final View content = findViewById(android.R.id.content);
        if (web == null || content == null) return;
        final long end = SystemClock.uptimeMillis() + HOLD_MS;
        content.getViewTreeObserver().addOnPreDrawListener(new ViewTreeObserver.OnPreDrawListener() {
            @Override
            public boolean onPreDraw() {
                if (!ready && SystemClock.uptimeMillis() < end) return false;
                content.getViewTreeObserver().removeOnPreDrawListener(this);
                return true;
            }
        });
        content.post(new Runnable() {
            @Override
            public void run() {
                if (ready || isDestroyed()) return;
                if (SystemClock.uptimeMillis() >= end) { ready = true; content.invalidate(); return; }
                web.evaluateJavascript(READY, value -> { if ("true".equals(value)) { ready = true; content.invalidate(); } });
                content.postDelayed(this, LOOK_EVERY_MS);
            }
        });
    }
}
