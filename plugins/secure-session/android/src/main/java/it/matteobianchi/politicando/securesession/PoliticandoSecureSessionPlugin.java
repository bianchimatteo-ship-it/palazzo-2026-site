package it.matteobianchi.politicando.securesession;

import android.content.Context;
import android.content.SharedPreferences;
import android.security.keystore.KeyGenParameterSpec;
import android.security.keystore.KeyProperties;
import android.util.Base64;

import com.getcapacitor.JSObject;
import com.getcapacitor.Plugin;
import com.getcapacitor.PluginCall;
import com.getcapacitor.PluginMethod;
import com.getcapacitor.annotation.CapacitorPlugin;

import java.nio.charset.StandardCharsets;
import java.security.KeyStore;
import java.util.Arrays;
import java.util.HashSet;
import java.util.Set;

import javax.crypto.Cipher;
import javax.crypto.KeyGenerator;
import javax.crypto.SecretKey;
import javax.crypto.spec.GCMParameterSpec;

/**
 * Vault of the account session (contract: src/data/repositories/session-vault.js).
 *  - The value is encrypted with AES-256-GCM; the key lives in the Android Keystore (never leaves it, is not in any backup).
 *  - The ciphertext is in the private file politicando_secure_session.xml, excluded from Auto Backup and device transfer (res/xml rules of the app):
 *    even if it were copied, without the key of this phone it cannot be read, and the game treats it as "no session".
 *  - Only two keys are accepted: "session" and "revoke". Values are never logged.
 */
@CapacitorPlugin(name = "PoliticandoSecureSession")
public class PoliticandoSecureSessionPlugin extends Plugin {
    private static final String KEY_ALIAS = "politicando.session.v1";
    private static final String PREFS = "politicando_secure_session";
    private static final Set<String> ALLOWED = new HashSet<>(Arrays.asList("session", "revoke"));

    private SharedPreferences prefs() {
        return getContext().getSharedPreferences(PREFS, Context.MODE_PRIVATE);
    }

    /** The key already in the Keystore, or null. Reading never creates one: a new key could not open what the old one closed. */
    private SecretKey existingKey() throws Exception {
        KeyStore store = KeyStore.getInstance("AndroidKeyStore");
        store.load(null);
        if (!store.containsAlias(KEY_ALIAS)) return null;
        return ((KeyStore.SecretKeyEntry) store.getEntry(KEY_ALIAS, null)).getSecretKey();
    }

    private SecretKey newKey() throws Exception {
        KeyGenerator generator = KeyGenerator.getInstance(KeyProperties.KEY_ALGORITHM_AES, "AndroidKeyStore");
        generator.init(new KeyGenParameterSpec.Builder(KEY_ALIAS, KeyProperties.PURPOSE_ENCRYPT | KeyProperties.PURPOSE_DECRYPT)
            .setBlockModes(KeyProperties.BLOCK_MODE_GCM)
            .setEncryptionPaddings(KeyProperties.ENCRYPTION_PADDING_NONE)
            .setKeySize(256)
            .build());
        return generator.generateKey();
    }

    private String seal(String value) throws Exception {
        SecretKey key = existingKey();
        if (key == null) key = newKey();
        Cipher cipher = Cipher.getInstance("AES/GCM/NoPadding");
        cipher.init(Cipher.ENCRYPT_MODE, key);
        byte[] data = cipher.doFinal(value.getBytes(StandardCharsets.UTF_8));
        return Base64.encodeToString(cipher.getIV(), Base64.NO_WRAP) + ":" + Base64.encodeToString(data, Base64.NO_WRAP);
    }

    private String keyOf(PluginCall call) {
        String key = call.getString("key");
        if (key == null || !ALLOWED.contains(key)) { call.reject("Chiave non ammessa"); return null; }
        return key;
    }

    @PluginMethod
    public void get(PluginCall call) {
        String key = keyOf(call);
        if (key == null) return;
        JSObject answer = new JSObject();
        String stored = prefs().getString(key, null);
        if (stored == null) { answer.put("value", JSObject.NULL); call.resolve(answer); return; }
        try {
            String[] parts = stored.split(":", 2);
            byte[] iv = Base64.decode(parts[0], Base64.NO_WRAP);
            byte[] data = Base64.decode(parts[1], Base64.NO_WRAP);
            Cipher cipher = Cipher.getInstance("AES/GCM/NoPadding");
            cipher.init(Cipher.DECRYPT_MODE, existingKey(), new GCMParameterSpec(128, iv));
            answer.put("value", new String(cipher.doFinal(data), StandardCharsets.UTF_8));
            call.resolve(answer);
        } catch (Exception error) {
            // The Keystore can refuse for a moment (just after a restart, under pressure). The value is NEVER erased here: the game tries again and,
            // if it still cannot read it, says so. A new sign-in writes over it.
            call.reject("Sessione non leggibile adesso", "UNREADABLE");
        }
    }

    @PluginMethod
    public void set(PluginCall call) {
        String key = keyOf(call);
        if (key == null) return;
        String value = call.getString("value");
        if (value == null || value.length() > 16384) { call.reject("Valore non valido"); return; }
        String stored;
        try {
            try {
                stored = seal(value);
            } catch (Exception first) {
                try {
                    stored = seal(value);
                } catch (Exception second) {
                    // only a new session may replace a key that no longer works: what it protected is being written again
                    if (!"session".equals(key)) throw second;
                    KeyStore store = KeyStore.getInstance("AndroidKeyStore");
                    store.load(null);
                    store.deleteEntry(KEY_ALIAS);
                    stored = seal(value);
                }
            }
        } catch (Exception error) {
            call.reject("Keystore non disponibile");
            return;
        }
        if (prefs().edit().putString(key, stored).commit()) call.resolve(); else call.reject("Archivio non scrivibile");
    }

    @PluginMethod
    public void remove(PluginCall call) {
        String key = keyOf(call);
        if (key == null) return;
        if (prefs().edit().remove(key).commit()) call.resolve(); else call.reject("Archivio non modificabile");
    }
}
