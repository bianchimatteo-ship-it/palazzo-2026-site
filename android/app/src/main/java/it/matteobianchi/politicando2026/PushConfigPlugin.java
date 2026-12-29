package it.matteobianchi.politicando2026;

import com.getcapacitor.JSObject;
import com.getcapacitor.Plugin;
import com.getcapacitor.PluginCall;
import com.getcapacitor.PluginMethod;
import com.getcapacitor.annotation.CapacitorPlugin;

/**
 * Says whether this build carries a Firebase configuration (google-services.json). Without it every call to Firebase Messaging closes the app, so the game asks here first (src/core/push-client.js).
 * The test is the one Firebase itself makes to start: the resource «google_app_id», written by the Google Services plugin. Nothing is read or returned but yes or no.
 */
@CapacitorPlugin(name = "PoliticandoPushConfig")
public class PushConfigPlugin extends Plugin {
    @PluginMethod
    public void status(PluginCall call) {
        JSObject out = new JSObject();
        out.put("configured", getContext().getResources().getIdentifier("google_app_id", "string", getContext().getPackageName()) != 0);
        call.resolve(out);
    }
}
