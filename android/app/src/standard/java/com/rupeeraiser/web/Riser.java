package com.rupeeraiser.web;

import com.getcapacitor.*;
import com.getcapacitor.annotation.*;

@CapacitorPlugin(name="Riser")
public final class Riser extends RiserBase {
    @Override protected void trackingStatus(JSObject state){
        state.put("personal",false);
        state.put("permission",false);
        state.put("read",false);
        state.put("sms",false);
    }
}
