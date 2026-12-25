package id.sun.trackingtrip

import android.app.NotificationChannel
import android.app.NotificationManager
import android.app.PendingIntent
import android.app.job.JobInfo
import android.app.job.JobParameters
import android.app.job.JobScheduler
import android.app.job.JobService
import android.content.ComponentName
import android.content.Context
import android.content.Intent
import android.graphics.Color
import androidx.core.app.NotificationCompat
import androidx.core.app.NotificationManagerCompat
import org.json.JSONArray
import org.json.JSONObject
import java.net.HttpURLConnection
import java.net.URL
import java.security.SecureRandom

/** Notifikasi saat aplikasi ditutup: tiap sekitar 15 menit (batas tercepat Android) tanya server, tampilkan yang belum pernah dilihat. */
object Kabar {
    private const val TUGAS = 71
    private const val SALURAN = "pengajuan"
    private const val SERVER = "https://script.google.com/macros/s/"
    private fun simpanan(c: Context) = c.getSharedPreferences("kabar", Context.MODE_PRIVATE)

    fun boleh(c: Context) = NotificationManagerCompat.from(c).areNotificationsEnabled()
    fun alamat(c: Context): String = simpanan(c).getString("alamat", "") ?: ""
    fun aktif(c: Context) = simpanan(c).getBoolean("nyala", false) && boleh(c)

    /** Tanda acak milik HP ini, dibuat sekali. */
    fun siapkan(c: Context): String {
        if (alamat(c).isEmpty()) {
            val b = ByteArray(32).also { SecureRandom().nextBytes(it) }
            simpanan(c).edit().putString("alamat", "apk:" + b.joinToString("") { "%02x".format(it) }).apply()
        }
        return alamat(c)
    }

    fun mulai(c: Context, server: String): Boolean {
        if (!server.startsWith(SERVER)) return false
        siapkan(c)
        simpanan(c).edit().putString("server", server).putBoolean("nyala", true).apply()
        saluran(c)
        val js = c.getSystemService(JobScheduler::class.java)
        if (js.allPendingJobs.none { it.id == TUGAS }) js.schedule(
            JobInfo.Builder(TUGAS, ComponentName(c, KabarTugas::class.java)).setRequiredNetworkType(JobInfo.NETWORK_TYPE_ANY).setPeriodic(15 * 60 * 1000L).setPersisted(true).build())
        return true
    }

    fun mati(c: Context) {
        c.getSystemService(JobScheduler::class.java).cancel(TUGAS)
        NotificationManagerCompat.from(c).cancelAll()
        simpanan(c).edit().clear().apply()
    }

    @Synchronized
    fun lihat(c: Context, id: List<String>): List<String> {
        val a = JSONArray(simpanan(c).getString("lihat", "[]"))
        val lama = (0 until a.length()).map { a.getString(it) }
        val baru = id.filter { it !in lama }
        if (baru.isNotEmpty()) simpanan(c).edit().putString("lihat", JSONArray((lama + baru).takeLast(300)).toString()).apply()
        return baru
    }

    private fun saluran(c: Context) {
        if (android.os.Build.VERSION.SDK_INT >= 26) c.getSystemService(NotificationManager::class.java)
            .createNotificationChannel(NotificationChannel(SALURAN, "Pengajuan", NotificationManager.IMPORTANCE_HIGH).apply { description = "Ajuan yang menunggu kamu dan hasil ajuanmu" })
    }

    fun periksa(c: Context) {
        val p = simpanan(c)
        val server = p.getString("server", "") ?: ""
        if (!aktif(c) || !server.startsWith(SERVER)) return
        val h = URL(server).openConnection() as HttpURLConnection
        val isi = try {
            h.connectTimeout = 20000; h.readTimeout = 60000; h.requestMethod = "POST"; h.doOutput = true
            h.setRequestProperty("Content-Type", "text/plain;charset=utf-8")
            h.outputStream.use { it.write(JSONObject().put("f", "notifHp").put("a", JSONArray().put(alamat(c))).toString().toByteArray()) }
            h.inputStream.bufferedReader().use { it.readText() }
        } finally { h.disconnect() }
        val daftar = JSONObject(isi).optJSONObject("r")?.optJSONArray("l") ?: return
        val semua = (0 until daftar.length()).map { daftar.getJSONObject(it) }
        val baru = lihat(c, semua.map { it.getString("i") })
        if (MainActivity.terlihat || !aktif(c)) return // aplikasinya sedang dibuka: sudah muncul di dalam
        saluran(c)
        semua.filter { it.getString("i") in baru }.reversed().forEach { x ->
            val kunci = x.getString("i")
            val buka = Intent(c, MainActivity::class.java).putExtra("buka", x.optString("h")).addFlags(Intent.FLAG_ACTIVITY_NEW_TASK or Intent.FLAG_ACTIVITY_SINGLE_TOP)
            val n = NotificationCompat.Builder(c, SALURAN).setSmallIcon(R.drawable.ikon_kabar).setColor(Color.parseColor("#1D3272"))
                .setContentTitle(x.optString("j")).setContentText(x.optString("k")).setStyle(NotificationCompat.BigTextStyle().bigText(x.optString("k")))
                .setPriority(NotificationCompat.PRIORITY_HIGH).setAutoCancel(true)
                .setContentIntent(PendingIntent.getActivity(c, kunci.hashCode(), buka, PendingIntent.FLAG_UPDATE_CURRENT or PendingIntent.FLAG_IMMUTABLE)).build()
            try { NotificationManagerCompat.from(c).notify(kunci, 1, n) } catch (e: SecurityException) { }
        }
    }
}

class KabarTugas : JobService() {
    override fun onStartJob(p: JobParameters): Boolean {
        Thread {
            val ulang = try { Kabar.periksa(applicationContext); false } catch (e: java.io.IOException) { true } catch (e: Exception) { false }
            jobFinished(p, ulang)
        }.start()
        return true
    }
    override fun onStopJob(p: JobParameters) = true
}
