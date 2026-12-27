package io.nouswake.qawmah;

import android.Manifest;
import android.app.*;
import android.content.*;
import android.content.pm.PackageManager;
import android.graphics.Color;
import android.hardware.*;
import android.net.Uri;
import android.os.*;
import android.provider.Settings;
import android.speech.tts.TextToSpeech;
import android.view.*;
import android.webkit.*;
import java.io.*;
import java.nio.charset.StandardCharsets;
import java.util.*;
import org.json.JSONObject;

/** A window for the offline screens in assets, plus the few things only Android can do. */
public final class MainActivity extends Activity implements SensorEventListener {
    private static final String HOST="qawmah.nouswake.invalid";
    private static final Map<String,String> TYPES=Map.of("html","text/html","css","text/css","js","text/javascript","woff2","font/woff2");
    private static final int SAVE=1,LOAD=2,ASK=3;
    private WebView web;
    private TextToSpeech tts;
    private boolean voice,compass;
    private String copy;                       // the data waiting to be written to a file
    private long turned;

    @Override protected void onCreate(Bundle state){
        super.onCreate(state);
        Window w=getWindow();
        w.setStatusBarColor(Color.TRANSPARENT);
        w.setNavigationBarColor(Color.TRANSPARENT);
        if(Build.VERSION.SDK_INT>=30)w.setDecorFitsSystemWindows(false);
        else w.getDecorView().setSystemUiVisibility(View.SYSTEM_UI_FLAG_LAYOUT_STABLE|View.SYSTEM_UI_FLAG_LAYOUT_FULLSCREEN|View.SYSTEM_UI_FLAG_LAYOUT_HIDE_NAVIGATION);
        setRequestedOrientation(android.content.pm.ActivityInfo.SCREEN_ORIENTATION_USER_PORTRAIT);
        Alerts.channels(getSystemService(NotificationManager.class));
        web=new WebView(this);
        web.setBackgroundColor(getColor(R.color.paper));
        web.setOverScrollMode(View.OVER_SCROLL_NEVER);
        web.setVerticalScrollBarEnabled(false);
        WebSettings s=web.getSettings();
        s.setJavaScriptEnabled(true);
        s.setDomStorageEnabled(true);          // the person's plan and log
        s.setAllowFileAccess(false);
        s.setAllowContentAccess(false);
        s.setBlockNetworkLoads(true);          // the screens themselves never go online
        web.setWebViewClient(new WebViewClient(){
            @Override public boolean shouldOverrideUrlLoading(WebView v,WebResourceRequest r){return true;}
            @Override public WebResourceResponse shouldInterceptRequest(WebView v,WebResourceRequest r){return serve(r.getUrl());}
            @Override public void onPageFinished(WebView v,String url){v.requestApplyInsets();quietCheck();}
            @Override public boolean onRenderProcessGone(WebView v,RenderProcessGoneDetail d){recreate();return true;}
        });
        web.addJavascriptInterface(new Bridge(),"Native");
        android.widget.FrameLayout frame=new android.widget.FrameLayout(this);
        frame.addView(web);
        frame.setOnApplyWindowInsetsListener((v,in)->{
            int top,bottom,keys;
            if(Build.VERSION.SDK_INT>=30){
                android.graphics.Insets b=in.getInsets(WindowInsets.Type.systemBars()|WindowInsets.Type.displayCutout());
                top=b.top;bottom=b.bottom;keys=in.getInsets(WindowInsets.Type.ime()).bottom;
                v.setPadding(b.left,0,b.right,keys);
            }else{
                top=in.getSystemWindowInsetTop();bottom=in.getSystemWindowInsetBottom();
                keys=bottom>in.getStableInsetBottom()?bottom:0;
                v.setPadding(in.getSystemWindowInsetLeft(),0,in.getSystemWindowInsetRight(),keys);
            }
            float d=getResources().getDisplayMetrics().density;
            js("window.insets&&insets("+Math.round(top/d)+","+(keys>0?0:Math.round(bottom/d))+")");
            return in;
        });
        setContentView(frame);
        if(Build.VERSION.SDK_INT>=33)getOnBackInvokedDispatcher().registerOnBackInvokedCallback(0,this::goBack);
        web.loadUrl("https://"+HOST+"/index.html");
        tts=new TextToSpeech(this,status->voice=status==TextToSpeech.SUCCESS);
    }
    /** Files come only from inside the app. Anything else gets an empty answer. */
    private WebResourceResponse serve(Uri u){
        try{
            if(!HOST.equals(u.getHost()))throw new FileNotFoundException();
            String p=u.getPath().substring(1);
            InputStream in=getAssets().open(p);
            return new WebResourceResponse(TYPES.getOrDefault(p.substring(p.lastIndexOf('.')+1),"application/octet-stream"),p.endsWith("woff2")?null:"utf-8",in);
        }catch(IOException e){
            return new WebResourceResponse("text/plain","utf-8",404,"Not found",Map.of(),new ByteArrayInputStream(new byte[0]));
        }
    }
    private void js(String code){runOnUiThread(()->{if(web!=null)web.evaluateJavascript(code,null);});}
    private void goBack(){web.evaluateJavascript("appBack()",r->{if(!"true".equals(r))moveTaskToBack(true);});}
    @SuppressWarnings("deprecation") @Override public void onBackPressed(){goBack();}

    /* ---------- the compass ---------- */
    private void compass(boolean on){
        if(on==compass)return;
        SensorManager m=getSystemService(SensorManager.class);
        m.unregisterListener(this);
        compass=on;
        if(!on)return;
        Sensor s=m.getDefaultSensor(Sensor.TYPE_ROTATION_VECTOR);
        if(s==null||m.getDefaultSensor(Sensor.TYPE_MAGNETIC_FIELD)==null){js("document.querySelector('#qmsg').textContent='This phone has no compass. Use the degrees below.'");return;}
        m.registerListener(this,s,SensorManager.SENSOR_DELAY_UI);
        m.registerListener(this,m.getDefaultSensor(Sensor.TYPE_MAGNETIC_FIELD),SensorManager.SENSOR_DELAY_NORMAL);
    }
    private int trust=SensorManager.SENSOR_STATUS_ACCURACY_HIGH;
    @Override public void onAccuracyChanged(Sensor s,int a){if(s.getType()==Sensor.TYPE_MAGNETIC_FIELD)trust=a;}
    @Override public void onSensorChanged(SensorEvent e){
        if(e.sensor.getType()!=Sensor.TYPE_ROTATION_VECTOR||SystemClock.uptimeMillis()-turned<50)return;
        turned=SystemClock.uptimeMillis();
        float[] m=new float[9],o=new float[3];
        SensorManager.getRotationMatrixFromVector(m,e.values);
        SensorManager.getOrientation(m,o);
        // from magnetic north to true north, measured for the middle of Sri Lanka
        float bend=new GeomagneticField(7.5f,80.5f,100,System.currentTimeMillis()).getDeclination();
        double deg=(Math.toDegrees(o[0])+bend+360)%360;
        js("heading("+String.format(Locale.US,"%.1f",deg)+","+(trust>=SensorManager.SENSOR_STATUS_ACCURACY_MEDIUM)+")");
    }

    /* ---------- saving and restoring a copy ---------- */
    @Override protected void onActivityResult(int code,int result,Intent data){
        super.onActivityResult(code,result,data);
        if(result!=RESULT_OK||data==null||data.getData()==null)return;
        try{
            if(code==SAVE&&copy!=null){
                try(OutputStream out=getContentResolver().openOutputStream(data.getData(),"wt")){out.write(copy.getBytes(StandardCharsets.UTF_8));}
                copy=null;js("toast('Saved')");
            }else if(code==LOAD){
                try(InputStream in=getContentResolver().openInputStream(data.getData())){js("restored("+JSONObject.quote(read(in,20_000_000))+")");}
            }
        }catch(Exception e){js("toast('That did not work. Please try another place.')");}
    }
    private static String read(InputStream in,int limit) throws IOException{
        ByteArrayOutputStream out=new ByteArrayOutputStream();byte[] b=new byte[16384];int n;
        while((n=in.read(b))>0){out.write(b,0,n);if(out.size()>limit)throw new IOException("too big");}
        return out.toString("UTF-8");
    }

    /* ---------- a newer ACJU timetable ---------- */
    private void check(boolean quiet){new Thread(()->{
        String found="";
        try{
            java.net.HttpURLConnection c=(java.net.HttpURLConnection)new java.net.URL(getString(R.string.timetable)).openConnection();
            c.setConnectTimeout(8000);c.setReadTimeout(15000);
            if(c.getResponseCode()==200)try(InputStream in=c.getInputStream()){found=read(in,1_000_000);}
            c.disconnect();
        }catch(Exception e){found="";}
        js((quiet?"quietTimes(":"newTimes(")+JSONObject.quote(found)+")");
    }).start();}
    private void quietCheck(){                 // by itself, at most once a day
        SharedPreferences p=Alerts.box(this);long now=System.currentTimeMillis();
        if(now-p.getLong("checked",0)<86_400_000L)return;
        p.edit().putLong("checked",now).apply();check(true);
    }

    @Override public void onRequestPermissionsResult(int code,String[] p,int[] r){super.onRequestPermissionsResult(code,p,r);js("alertsChanged()");}
    @Override protected void onPause(){super.onPause();if(tts!=null)tts.stop();compass(false);}
    @Override protected void onResume(){super.onResume();js("window.draw&&draw()");}
    @Override protected void onDestroy(){
        if(tts!=null)tts.shutdown();
        if(web!=null){web.destroy();web=null;}
        super.onDestroy();
    }

    /** Everything the screens can ask for. In app.js these are native.schedule(…), native.speak(…) and so on. */
    final class Bridge {
        @JavascriptInterface public String version(){
            try{return getPackageManager().getPackageInfo(getPackageName(),0).versionName;}catch(Exception e){return "";}
        }
        @JavascriptInterface public void schedule(String list){Alerts.save(getApplicationContext(),list);}
        @JavascriptInterface public boolean canAlert(){return getSystemService(NotificationManager.class).areNotificationsEnabled();}
        @JavascriptInterface public void askAlert(){runOnUiThread(()->{
            if(canAlert()){js("alertsChanged()");return;}
            SharedPreferences p=Alerts.box(MainActivity.this);
            boolean first=!p.getBoolean("asked",false);
            if(Build.VERSION.SDK_INT>=33&&(first||shouldShowRequestPermissionRationale(Manifest.permission.POST_NOTIFICATIONS))){
                p.edit().putBoolean("asked",true).apply();
                requestPermissions(new String[]{Manifest.permission.POST_NOTIFICATIONS},ASK);
            }else startActivity(new Intent(Settings.ACTION_APP_NOTIFICATION_SETTINGS).putExtra(Settings.EXTRA_APP_PACKAGE,getPackageName()));
        });}
        /** Some phones put apps to sleep; this opens the page where battery limits can be lifted. */
        @JavascriptInterface public void battery(){runOnUiThread(()->startActivity(new Intent(Settings.ACTION_APPLICATION_DETAILS_SETTINGS,Uri.parse("package:"+getPackageName()))));}
        @JavascriptInterface public void compass(boolean on){runOnUiThread(()->MainActivity.this.compass(on));}
        @JavascriptInterface public void speak(String text){runOnUiThread(()->{
            Locale found=null;
            if(voice)for(Locale l:new Locale[]{new Locale("ar"),new Locale("ar","SA"),new Locale("ar","EG")})
                if(tts.isLanguageAvailable(l)>=TextToSpeech.LANG_AVAILABLE){found=l;break;}
            if(found==null){js("noVoice()");return;}
            tts.setLanguage(found);tts.setSpeechRate(.8f);
            tts.speak(text,TextToSpeech.QUEUE_FLUSH,null,"word");
        });}
        @JavascriptInterface public void buzz(int ms){
            Vibrator v=getSystemService(Vibrator.class);
            if(v!=null&&v.hasVibrator())v.vibrate(VibrationEffect.createOneShot(Math.max(1,Math.min(ms,200)),VibrationEffect.DEFAULT_AMPLITUDE));
        }
        @JavascriptInterface public void save(String name,String data){runOnUiThread(()->{
            copy=data;
            pick(new Intent(Intent.ACTION_CREATE_DOCUMENT).addCategory(Intent.CATEGORY_OPENABLE).setType("application/json").putExtra(Intent.EXTRA_TITLE,name),SAVE);
        });}
        @JavascriptInterface public void load(){runOnUiThread(()->pick(new Intent(Intent.ACTION_OPEN_DOCUMENT).addCategory(Intent.CATEGORY_OPENABLE).setType("*/*"),LOAD));}
        @JavascriptInterface public void fetchTimes(){check(false);}
        @JavascriptInterface public void awake(boolean on){runOnUiThread(()->{
            if(on)getWindow().addFlags(WindowManager.LayoutParams.FLAG_KEEP_SCREEN_ON);
            else getWindow().clearFlags(WindowManager.LayoutParams.FLAG_KEEP_SCREEN_ON);
        });}
        /** Page colour, white icons in the status bar, and whether the night theme is on. */
        @JavascriptInterface public void bars(String color,boolean lightTop,boolean night){runOnUiThread(()->{
            int c=Color.parseColor(color);
            web.setBackgroundColor(c);
            View d=getWindow().getDecorView();d.setBackgroundColor(c);
            int f=d.getSystemUiVisibility()&~(View.SYSTEM_UI_FLAG_LIGHT_STATUS_BAR|View.SYSTEM_UI_FLAG_LIGHT_NAVIGATION_BAR);
            if(!lightTop)f|=View.SYSTEM_UI_FLAG_LIGHT_STATUS_BAR;
            if(!night)f|=View.SYSTEM_UI_FLAG_LIGHT_NAVIGATION_BAR;
            d.setSystemUiVisibility(f);
        });}
    }
    @SuppressWarnings("deprecation") private void pick(Intent i,int code){
        try{startActivityForResult(i,code);}catch(ActivityNotFoundException e){js("toast('This phone has no file picker')");}
    }
}
