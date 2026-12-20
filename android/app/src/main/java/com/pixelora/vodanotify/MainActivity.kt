package com.pixelora.vodanotify

import android.app.Activity
import android.os.Bundle
import android.text.InputType
import android.view.ViewGroup
import android.widget.*
import org.json.JSONObject
import java.net.HttpURLConnection
import java.net.URL
import java.util.concurrent.Executors

class MainActivity : Activity() {
    private val base = "https://bskpqweyihhzezpxyigo.supabase.co"
    private val key = "sb_publishable_TwZOHoeVPHY3Je_Nff1Tjg_iZgcW4i2"
    private val worker = Executors.newSingleThreadExecutor()
    private lateinit var email: EditText
    private lateinit var password: EditText
    private lateinit var status: TextView

    override fun onCreate(savedInstanceState: Bundle?) {
        super.onCreate(savedInstanceState)
        val content = LinearLayout(this).apply {
            orientation = LinearLayout.VERTICAL
            setPadding(28, 36, 28, 28)
        }
        content.addView(TextView(this).apply {
            text = "VodaNotify"
            textSize = 28f
        })
        content.addView(TextView(this).apply {
            text = "تطبيق مرافق للوحة VodaNotify"
            textSize = 17f
        })
        email = EditText(this).apply {
            hint = "البريد الإلكتروني لحساب VodaNotify"
            inputType = InputType.TYPE_TEXT_VARIATION_EMAIL_ADDRESS
        }
        password = EditText(this).apply {
            hint = "كلمة المرور"
            inputType = InputType.TYPE_CLASS_TEXT or InputType.TYPE_TEXT_VARIATION_PASSWORD
        }
        content.addView(email)
        content.addView(password)
        content.addView(Button(this).apply {
            text = "تسجيل الدخول"
            setOnClickListener { login() }
        })
        status = TextView(this).apply {
            textSize = 15f
            text = "سجّل الدخول بحساب VodaNotify."
        }
        content.addView(status)
        content.addView(TextView(this).apply {
            text = "تنبيه: استقبال إشعارات المحفظة تلقائيًا غير مفعّل في هذه النسخة. لن نطلب صلاحية قراءة كل إشعارات الهاتف. لا تدخل الرقم السري أو رمز OTP الخاص بالمحفظة هنا."
            textSize = 14f
            setPadding(0, 24, 0, 0)
        })
        setContentView(ScrollView(this).apply {
            addView(content, ViewGroup.LayoutParams.MATCH_PARENT, ViewGroup.LayoutParams.WRAP_CONTENT)
        })
    }

    private fun login() {
        val userEmail = email.text.toString().trim()
        val userPassword = password.text.toString()
        if (userEmail.isBlank() || userPassword.isBlank()) {
            status.text = "اكتب البريد الإلكتروني وكلمة المرور."
            return
        }
        status.text = "جارٍ تسجيل الدخول..."
        worker.execute {
            var connection: HttpURLConnection? = null
            try {
                connection = URL("$base/auth/v1/token?grant_type=password")
                    .openConnection() as HttpURLConnection
                connection.requestMethod = "POST"
                connection.connectTimeout = 15000
                connection.readTimeout = 15000
                connection.setRequestProperty("apikey", key)
                connection.setRequestProperty("Content-Type", "application/json")
                connection.doOutput = true
                val payload = JSONObject()
                    .put("email", userEmail)
                    .put("password", userPassword)
                    .toString()
                connection.outputStream.use { it.write(payload.toByteArray(Charsets.UTF_8)) }
                val code = connection.responseCode
                val stream = if (code in 200..299) connection.inputStream else connection.errorStream
                val body = stream.bufferedReader().use { it.readText() }
                if (code !in 200..299) {
                    throw IllegalStateException("تعذر تسجيل الدخول. راجع بيانات حساب VodaNotify.")
                }
                val response = JSONObject(body)
                SecureStore.put(this, "access_token", response.getString("access_token"))
                SecureStore.put(this, "refresh_token", response.optString("refresh_token"))
                runOnUiThread {
                    status.text = "تم تسجيل الدخول. هذه نسخة تجريبية لتسجيل الدخول فقط؛ استقبال معاملات المحفظة لم يُفعّل بعد."
                }
            } catch (error: Exception) {
                runOnUiThread {
                    status.text = error.message ?: "حدث خطأ أثناء تسجيل الدخول."
                }
            } finally {
                connection?.disconnect()
            }
        }
    }

    override fun onDestroy() {
        worker.shutdown()
        super.onDestroy()
    }
}
