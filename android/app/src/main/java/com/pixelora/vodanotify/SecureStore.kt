package com.pixelora.vodanotify
import android.content.Context
import androidx.security.crypto.EncryptedSharedPreferences
import androidx.security.crypto.MasterKey
object SecureStore {
 private fun prefs(c: Context) = EncryptedSharedPreferences.create(c,"vodanotify_secure",MasterKey.Builder(c).setKeyScheme(MasterKey.KeyScheme.AES256_GCM).build(),EncryptedSharedPreferences.PrefKeyEncryptionScheme.AES256_SIV,EncryptedSharedPreferences.PrefValueEncryptionScheme.AES256_GCM)
 fun get(c: Context,k:String,d:String="")=prefs(c).getString(k,d) ?: d
 fun put(c: Context,k:String,v:String){prefs(c).edit().putString(k,v).apply()}
}
