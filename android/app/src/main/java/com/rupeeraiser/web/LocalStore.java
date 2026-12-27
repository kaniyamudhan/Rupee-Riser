package com.rupeeraiser.web;

import android.content.*;
import android.security.keystore.*;
import android.util.Base64;
import java.security.KeyStore;
import javax.crypto.*;
import javax.crypto.spec.GCMParameterSpec;
import static java.nio.charset.StandardCharsets.UTF_8;

final class LocalStore {
    static SharedPreferences prefs(Context c) {return c.getSharedPreferences("riser",Context.MODE_PRIVATE);}
    private static synchronized SecretKey key() throws Exception {
        KeyStore ks=KeyStore.getInstance("AndroidKeyStore");
        ks.load(null);
        if(ks.containsAlias("rr-local"))return (SecretKey)ks.getKey("rr-local",null);
        KeyGenerator generator=KeyGenerator.getInstance("AES","AndroidKeyStore");
        generator.init(new KeyGenParameterSpec.Builder("rr-local",KeyProperties.PURPOSE_ENCRYPT|KeyProperties.PURPOSE_DECRYPT)
            .setBlockModes(KeyProperties.BLOCK_MODE_GCM).setEncryptionPaddings(KeyProperties.ENCRYPTION_PADDING_NONE).build());
        return generator.generateKey();
    }
    static void put(Context c,String name,String value) throws Exception {
        Cipher cipher=Cipher.getInstance("AES/GCM/NoPadding");
        cipher.init(Cipher.ENCRYPT_MODE,key());
        cipher.updateAAD(name.getBytes(UTF_8));
        String sealed=Base64.encodeToString(cipher.getIV(),2)+"."+Base64.encodeToString(cipher.doFinal(value.getBytes(UTF_8)),2);
        if(!prefs(c).edit().putString(name,sealed).commit())throw new java.io.IOException();
    }
    static String get(Context c,String name) throws Exception {
        String sealed=prefs(c).getString(name,null);
        if(sealed==null)return "{}";
        String[] parts=sealed.split("[.]");
        Cipher cipher=Cipher.getInstance("AES/GCM/NoPadding");
        cipher.init(Cipher.DECRYPT_MODE,key(),new GCMParameterSpec(128,Base64.decode(parts[0],2)));
        cipher.updateAAD(name.getBytes(UTF_8));
        return new String(cipher.doFinal(Base64.decode(parts[1],2)),UTF_8);
    }
}
