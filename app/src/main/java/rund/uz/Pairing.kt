package rund.uz

import android.content.Context
import android.os.Build
import kotlinx.coroutines.Dispatchers
import kotlinx.coroutines.withContext
import okhttp3.MediaType.Companion.toMediaType
import okhttp3.OkHttpClient
import okhttp3.Request
import okhttp3.RequestBody.Companion.toRequestBody
import org.json.JSONObject
import java.io.IOException

private const val API_BASE_URL = "https://rund-web.bilol-pos.workers.dev"
private const val PREFS_NAME = "rund_pairing"

data class PairedDevice(val deviceId: String, val deviceSecret: String)

sealed class PairingOutcome {
    data class Success(val device: PairedDevice) : PairingOutcome()
    data class Failure(val message: String) : PairingOutcome()
}

private val httpClient = OkHttpClient()

suspend fun confirmPairing(token: String): PairingOutcome = withContext(Dispatchers.IO) {
    val json = JSONObject().apply {
        put("token", token)
        put("deviceName", "${Build.MANUFACTURER} ${Build.MODEL}")
    }
    val body = json.toString().toRequestBody("application/json".toMediaType())
    val request = Request.Builder()
        .url("$API_BASE_URL/api/pairing/confirm")
        .post(body)
        .build()

    try {
        httpClient.newCall(request).execute().use { response ->
            val text = response.body?.string().orEmpty()
            if (!response.isSuccessful) {
                val message = runCatching { JSONObject(text).optString("error") }.getOrNull()
                return@withContext PairingOutcome.Failure(message?.takeIf { it.isNotBlank() } ?: "Invalid or expired code")
            }
            val obj = JSONObject(text)
            val deviceId = obj.getString("deviceId").trim()
            val deviceSecret = obj.getString("deviceSecret").trim()
            if (deviceId.isEmpty() || deviceSecret.isEmpty()) {
                return@withContext PairingOutcome.Failure("Pairing failed. Please try again.")
            }
            PairingOutcome.Success(PairedDevice(deviceId, deviceSecret))
        }
    } catch (e: IOException) {
        PairingOutcome.Failure("Network error. Check your connection.")
    }
}

fun savePairedDevice(context: Context, device: PairedDevice) {
    context.getSharedPreferences(PREFS_NAME, Context.MODE_PRIVATE)
        .edit()
        .putString("device_id", device.deviceId)
        .putString("device_secret", device.deviceSecret)
        .apply()
}

fun getPairedDevice(context: Context): PairedDevice? {
    val prefs = context.getSharedPreferences(PREFS_NAME, Context.MODE_PRIVATE)
    val id = prefs.getString("device_id", null)?.trim().orEmpty()
    val secret = prefs.getString("device_secret", null)?.trim().orEmpty()
    if (id.isEmpty() || secret.isEmpty()) return null
    return PairedDevice(id, secret)
}

fun clearPairedDevice(context: Context) {
    context.getSharedPreferences(PREFS_NAME, Context.MODE_PRIVATE).edit().clear().apply()
}
