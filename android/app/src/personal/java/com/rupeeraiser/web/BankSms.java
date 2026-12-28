package com.rupeeraiser.web;

import android.content.*;
import android.provider.Telephony;
import android.telephony.SmsMessage;
import java.util.Locale;

public class BankSms extends BroadcastReceiver {
    @Override public void onReceive(Context c,Intent intent) {
        if(!Telephony.Sms.Intents.SMS_RECEIVED_ACTION.equals(intent.getAction())||!LocalStore.prefs(c).getBoolean("sms",false))return;
        SmsMessage[] parts=Telephony.Sms.Intents.getMessagesFromIntent(intent);
        if(parts==null||parts.length==0||parts[0]==null||parts[0].getOriginatingAddress()==null)return;
        String sender=parts[0].getOriginatingAddress().toUpperCase(Locale.ROOT);
        StringBuilder body=new StringBuilder();
        for(SmsMessage part:parts){
            if(part==null||part.getMessageBody()==null||body.length()+part.getMessageBody().length()>4096)return;
            body.append(part.getMessageBody());
        }
        BankListener.capture(c,"SMS",BankParser.bank(sender)+" "+body,parts[0].getTimestampMillis());
    }
}
