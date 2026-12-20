package com.pixelora.vodanotify
import android.app.Activity
import android.content.Intent
import android.os.Bundle
import android.provider.Settings
import android.widget.*
import org.json.JSONObject
import java.net.HttpURLConnection
import java.net.URL
import java.util.UUID
import java.util.concurrent.Executors

class MainActivity:Activity(){
 private val base="https://bskpqweyihhzezpxyigo.supabase.co"
 private val key="sb_publishable_TwZOHoeVPHY3Je_Nff1Tjg_iZgcW4i2"
 private val worker=Executors.newSingleThreadExecutor()
 private lateinit var mail:EditText; private lateinit var pass:EditText; private lateinit var state:TextView; private lateinit var picker:Spinner
 private var apps:List<Pair<String,String>> = emptyList()
 override fun onCreate(savedInstanceState:Bundle?){
  super.onCreate(savedInstanceState)
  if(SecureStore.get(this,"device_id").isBlank()) SecureStore.put(this,"device_id",UUID.randomUUID().toString())
  val box=LinearLayout(this).apply{orientation=1;setPadding(26,32,26,24)}
  box.addView(TextView(this).apply{text="VodaNotify";textSize=28f})
  box.addView(TextView(this).apply{text="اربط هاتف المحفظة بلوحة الكمبيوتر";textSize=16f})
  mail=EditText(this).apply{hint="البريد الإلكتروني لحساب VodaNotify"}; pass=EditText(this).apply{hint="كلمة المرور";inputType=129}
  box.addView(mail);box.addView(pass)
  box.addView(Button(this).apply{text="تسجيل الدخول";setOnClickListener{login()}})
  box.addView(TextView(this).apply{text="اختار تطبيق فودافون الذي تصلك منه الإشعارات:"})
  picker=Spinner(this);box.addView(picker)
  box.addView(Button(this).apply{text="حفظ التطبيق المختار";setOnClickListener{
   val item=apps.getOrNull(picker.selectedItemPosition)
   if(item==null) state.text="لم يتم العثور على تطبيق مناسب."
   else {SecureStore.put(this@MainActivity,"source_package",item.first);state.text="تم اختيار "+item.second}
  }})
  box.addView(Button(this).apply{text="فتح إعدادات صلاحية الإشعارات";setOnClickListener{startActivity(Intent(Settings.ACTION_NOTIFICATION_LISTENER_SETTINGS))}})
  state=TextView(this).apply{text="1) سجّل الدخول  2) اختر تطبيق فودافون  3) فعّل صلاحية الإشعارات.";textSize=14f};box.addView(state)
  setContentView(ScrollView(this).apply{addView(box)})
  loadApps()
 }
 private fun loadApps(){
  apps=packageManager.getInstalledApplications(0).mapNotNull{a->
   val label=packageManager.getApplicationLabel(a).toString()
   if(label.contains("vodafone",true)||label.contains("فودافون",true)||label.contains("ana",true)) a.packageName to label else null
  }.distinctBy{it.first}
  picker.adapter=ArrayAdapter(this,android.R.layout.simple_spinner_dropdown_item,apps.map{"${it.second} (${it.first})"})
 }
 private fun login(){
  val e=mail.text.toString().trim();val p=pass.text.toString()
  if(e.isBlank()||p.isBlank()){state.text="اكتب البريد وكلمة المرور أولاً.";return}
  state.text="جارٍ تسجيل الدخول..."
  worker.execute{try{
   val c=URL("$base/auth/v1/token?grant_type=password").openConnection() as HttpURLConnection
   c.requestMethod="POST";c.connectTimeout=15000;c.readTimeout=15000;c.setRequestProperty("apikey",key);c.setRequestProperty("Content-Type","application/json");c.doOutput=true
   c.outputStream.use{it.write(JSONObject().put("email",e).put("password",p).toString().toByteArray())}
   val code=c.responseCode;val body=(if(code in 200..299)c.inputStream else c.errorStream).bufferedReader().use{it.readText()}
   if(code !in 200..299) throw Exception("بيانات الدخول غير صحيحة أو الحساب غير مفعّل.")
   val j=JSONObject(body);SecureStore.put(this,"access_token",j.getString("access_token"));SecureStore.put(this,"refresh_token",j.optString("refresh_token"))
   runOnUiThread{state.text="تم تسجيل الدخول بنجاح. اختر التطبيق وفعّل الصلاحية."}
  }catch(ex:Exception){runOnUiThread{state.text=ex.message ?: "تعذر تسجيل الدخول."}}}
 }
 override fun onDestroy(){worker.shutdown();super.onDestroy()}
}
