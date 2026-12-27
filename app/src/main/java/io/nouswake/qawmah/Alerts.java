package io.nouswake.qawmah;

import android.app.*;
import android.content.*;
import org.json.*;

/**
 * Shows alerts at their exact time. The screens work out a month of them (core.js, alerts()) and save the list here.
 * Only the next one is given to Android; when it fires, it is shown and the one after it is set.
 */
public final class Alerts extends BroadcastReceiver {
    private static final long LATE=10*60_000;          // older than this is no longer worth showing

    @Override public void onReceive(Context c,Intent i){
        if("ring".equals(i.getAction()))show(c);
        next(c);
    }
    static SharedPreferences box(Context c){return c.getSharedPreferences("alerts",Context.MODE_PRIVATE);}
    static void save(Context c,String list){
        box(c).edit().putString("list",list).putLong("shown",System.currentTimeMillis()).apply();
        next(c);
    }
    private static JSONArray list(Context c){
        try{return new JSONArray(box(c).getString("list","[]"));}catch(JSONException e){return new JSONArray();}
    }
    /** Shows everything that became due since the last time. */
    private static void show(Context c){
        long now=System.currentTimeMillis(),since=box(c).getLong("shown",0);
        JSONArray all=list(c);
        for(int i=0;i<all.length();i++){
            JSONObject a=all.optJSONObject(i);
            long at=a.optLong("at");
            if(at>now)break;
            if(at>since&&now-at<LATE)post(c,a);
        }
        box(c).edit().putLong("shown",now).apply();
    }
    private static void post(Context c,JSONObject a){
        NotificationManager m=c.getSystemService(NotificationManager.class);
        String kind=a.optString("kind");
        channels(m);
        if(!"day".equals(kind))prayers(m);
        PendingIntent open=PendingIntent.getActivity(c,0,new Intent(c,MainActivity.class).setFlags(Intent.FLAG_ACTIVITY_NEW_TASK|Intent.FLAG_ACTIVITY_SINGLE_TOP),PendingIntent.FLAG_IMMUTABLE|PendingIntent.FLAG_UPDATE_CURRENT);
        m.notify("day".equals(kind)?2:1,new Notification.Builder(c,kind).setSmallIcon(R.drawable.mono).setColor(c.getColor(R.color.icon))
            .setContentTitle(a.optString("title")).setContentText(a.optString("text")).setStyle(new Notification.BigTextStyle().bigText(a.optString("text")))
            .setCategory("day".equals(kind)?Notification.CATEGORY_REMINDER:Notification.CATEGORY_ALARM).setVisibility(Notification.VISIBILITY_PUBLIC)
            .setWhen(a.optLong("at")).setShowWhen(true).setTimeoutAfter(45*60_000).setAutoCancel(true).setContentIntent(open).build());
    }
    /** One channel per kind, so people can choose the sound of each. Prayer channels appear only for those who use them. */
    static void channels(NotificationManager m){channel(m,"day","Meals, water and bedtime",NotificationManager.IMPORTANCE_DEFAULT);}
    private static void prayers(NotificationManager m){
        channel(m,"azan","Prayer times",NotificationManager.IMPORTANCE_HIGH);
        channel(m,"iqama","Before iqama",NotificationManager.IMPORTANCE_HIGH);
    }
    private static void channel(NotificationManager m,String id,String name,int level){
        NotificationChannel ch=new NotificationChannel(id,name,level);
        ch.enableVibration(true);
        m.createNotificationChannel(ch);
    }
    static void next(Context c){
        AlarmManager am=c.getSystemService(AlarmManager.class);
        PendingIntent ring=PendingIntent.getBroadcast(c,0,new Intent(c,Alerts.class).setAction("ring"),PendingIntent.FLAG_IMMUTABLE|PendingIntent.FLAG_UPDATE_CURRENT);
        long now=System.currentTimeMillis();
        JSONArray all=list(c);
        for(int i=0;i<all.length();i++){
            long at=all.optJSONObject(i).optLong("at");
            if(at<=now)continue;
            if(android.os.Build.VERSION.SDK_INT<31||am.canScheduleExactAlarms())am.setExactAndAllowWhileIdle(AlarmManager.RTC_WAKEUP,at,ring);
            else am.setAndAllowWhileIdle(AlarmManager.RTC_WAKEUP,at,ring);
            return;
        }
        am.cancel(ring);
    }
}
