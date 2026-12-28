package com.rupeeraiser.web;

import android.app.Activity;
import android.content.Intent;
import android.net.Uri;
import androidx.activity.result.ActivityResult;
import com.getcapacitor.*;
import com.getcapacitor.annotation.*;
import java.io.*;
import java.nio.charset.StandardCharsets;
import java.security.MessageDigest;

@CapacitorPlugin(name="BackupFile")
public class BackupFile extends Plugin {
    @PluginMethod public void save(PluginCall call){
        String sealed=call.getString("sealed","");
        if(!sealed.startsWith("{\"envelope\":\"rr-aes-gcm-1\",")){
            call.reject("Encrypted backup required");
            return;
        }
        Intent pick=new Intent(Intent.ACTION_CREATE_DOCUMENT)
            .addCategory(Intent.CATEGORY_OPENABLE).setType("application/json")
            .putExtra(Intent.EXTRA_TITLE,"Rupee-Raiser-"+System.currentTimeMillis()+".json");
        try{startActivityForResult(call,pick,"writeBackup");}
        catch(RuntimeException error){call.reject("No document picker available");}
    }
    @ActivityCallback private void writeBackup(PluginCall call,ActivityResult result){
        if(call==null)return;
        Uri uri=result.getData()==null?null:result.getData().getData();
        if(result.getResultCode()!=Activity.RESULT_OK||uri==null||!"content".equals(uri.getScheme())){
            call.reject("Backup cancelled");
            return;
        }
        getBridge().execute(()->{
            try{
                byte[] bytes=call.getString("sealed").getBytes(StandardCharsets.UTF_8);
                try(OutputStream out=getContext().getContentResolver().openOutputStream(uri,"wt")){
                    if(out==null)throw new IOException();
                    out.write(bytes);
                }
                MessageDigest hash=MessageDigest.getInstance("SHA-256");
                byte[] expected=hash.digest(bytes);
                try(InputStream in=getContext().getContentResolver().openInputStream(uri)){
                    byte[] buf=new byte[8192];
                    int n,total=0;
                    while((n=in.read(buf))!=-1){
                        if((total+=n)>bytes.length)throw new IOException();
                        hash.update(buf,0,n);
                    }
                }
                if(!MessageDigest.isEqual(expected,hash.digest()))throw new IOException();
                call.resolve();
            }catch(Exception error){call.reject("Could not verify the saved backup. Keep your original data and try local storage.");}
        });
    }
}
