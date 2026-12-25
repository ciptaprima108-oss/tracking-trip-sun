package id.sun.trackingtrip

import android.annotation.SuppressLint
import android.app.Activity
import android.content.ActivityNotFoundException
import android.content.ContentValues
import android.content.Intent
import android.graphics.Color
import android.net.Uri
import android.os.Build
import android.os.Bundle
import android.os.Environment
import android.provider.MediaStore
import android.util.Base64
import android.view.Gravity
import android.view.View
import android.webkit.JavascriptInterface
import android.webkit.PermissionRequest
import android.webkit.ValueCallback
import android.webkit.WebChromeClient
import android.webkit.WebResourceError
import android.webkit.WebResourceRequest
import android.webkit.WebView
import android.webkit.WebViewClient
import android.widget.Button
import android.widget.FrameLayout
import android.widget.LinearLayout
import android.widget.TextView
import android.widget.Toast
import androidx.core.content.FileProvider
import java.io.File

/** Pembungkus halaman PT SUN. Fitur baru di halaman langsung muncul tanpa ganti APK. */
class MainActivity : Activity() {
    private val alamat = "https://ciptaprima108-oss.github.io/tracking-trip-sun/"
    private val tuan = "ciptaprima108-oss.github.io"
    private lateinit var web: WebView
    private lateinit var putus: View
    private var tunggu: ValueCallback<Array<Uri>>? = null
    private var foto: Uri? = null
    private var gagal = false
    private var mik: PermissionRequest? = null

    @SuppressLint("SetJavaScriptEnabled")
    override fun onCreate(s: Bundle?) {
        super.onCreate(s)
        web = WebView(this)
        putus = layarPutus()
        setContentView(FrameLayout(this).apply { addView(web); addView(putus) })
        web.setBackgroundColor(Color.parseColor("#0B1430"))
        web.settings.apply {
            javaScriptEnabled = true
            domStorageEnabled = true
            allowFileAccess = false
            textZoom = 100
            mediaPlaybackRequiresUserGesture = false // voice note yang baru selesai diunduh tetap langsung berbunyi
            userAgentString = "$userAgentString AplikasiSUN/1.5"
        }
        web.addJavascriptInterface(Jembatan(), "AndroidSun")
        web.webViewClient = object : WebViewClient() {
            override fun shouldOverrideUrlLoading(v: WebView, r: WebResourceRequest): Boolean {
                if (r.url.scheme == "https" && r.url.host == tuan) return false
                if (r.url.scheme in listOf("https", "http", "tel", "mailto", "whatsapp", "geo")) keluar(r.url)
                return true
            }
            override fun onPageStarted(v: WebView, url: String?, i: android.graphics.Bitmap?) { gagal = false }
            override fun onPageFinished(v: WebView, url: String?) {
                putus.visibility = if (gagal) View.VISIBLE else View.GONE
                // catat nama berkas yang diunduh (PDF), karena DownloadListener tidak memberi tahu namanya
                v.evaluateJavascript("(function(){if(window._unduh)return;window._unduh=1;var d=EventTarget.prototype.dispatchEvent,c=HTMLElement.prototype.click;" +
                    "EventTarget.prototype.dispatchEvent=function(e){if(this.tagName==='A'&&this.download)window._namaUnduh=this.download;return d.call(this,e)};" +
                    "HTMLElement.prototype.click=function(){if(this.tagName==='A'&&this.download)window._namaUnduh=this.download;return c.call(this)};})()", null)
            }
            override fun onReceivedError(v: WebView, r: WebResourceRequest, e: WebResourceError) {
                if (r.isForMainFrame) { gagal = true; putus.visibility = View.VISIBLE }
            }
        }
        web.webChromeClient = object : WebChromeClient() {
            /** Voice note: hanya mikrofon, dan hanya untuk halaman PT SUN sendiri. */
            override fun onPermissionRequest(r: PermissionRequest) = runOnUiThread {
                if (r.origin.scheme != "https" || r.origin.host != tuan || PermissionRequest.RESOURCE_AUDIO_CAPTURE !in r.resources) { r.deny(); return@runOnUiThread }
                if (checkSelfPermission(android.Manifest.permission.RECORD_AUDIO) == android.content.pm.PackageManager.PERMISSION_GRANTED) r.grant(arrayOf(PermissionRequest.RESOURCE_AUDIO_CAPTURE))
                else { mik?.deny(); mik = r; requestPermissions(arrayOf(android.Manifest.permission.RECORD_AUDIO), 11) }
            }
            override fun onPermissionRequestCanceled(r: PermissionRequest) { if (mik == r) mik = null }
            override fun onShowFileChooser(v: WebView, cb: ValueCallback<Array<Uri>>, p: FileChooserParams): Boolean {
                tunggu?.onReceiveValue(null)
                tunggu = cb
                return pilihFoto(p.acceptTypes.any { it.contains("pdf") }, p.mode == FileChooserParams.MODE_OPEN_MULTIPLE)
            }
        }
        web.setDownloadListener { url, _, _, _, _ ->
            if (!url.startsWith("blob:$alamatAsal")) { keluar(Uri.parse(url)); return@setDownloadListener }
            web.evaluateJavascript("fetch('" + url.replace("'", "") + "').then(function(r){return r.blob()}).then(function(b){var f=new FileReader();" +
                "f.onload=function(){AndroidSun.simpan(window._namaUnduh||'Aplikasi-SUN.pdf',b.type||'application/pdf',String(f.result).split(',')[1])};f.readAsDataURL(b)})", null)
        }
        web.loadUrl(alamat + tujuan(intent)?.let { "?buka=$it" }.orEmpty())
    }

    private val alamatAsal get() = "https://$tuan/"
    private fun pesan(t: String) = Toast.makeText(this, t, Toast.LENGTH_LONG).show()
    private fun keluar(u: Uri) {
        try { startActivity(Intent(Intent.ACTION_VIEW, u)) } catch (e: ActivityNotFoundException) { pesan("Tidak ada aplikasi untuk membuka link ini.") }
    }

    private fun layarPutus() = LinearLayout(this).apply {
        orientation = LinearLayout.VERTICAL
        gravity = Gravity.CENTER
        setBackgroundColor(Color.parseColor("#0B1430"))
        visibility = View.GONE
        addView(TextView(context).apply {
            text = "Tidak ada internet.\nPeriksa sinyal, lalu coba lagi."
            textSize = 18f; setTextColor(Color.WHITE); gravity = Gravity.CENTER; setPadding(48, 0, 48, 48)
        })
        addView(Button(context).apply { text = "Coba lagi"; setOnClickListener { web.loadUrl(alamat) } },
            LinearLayout.LayoutParams(LinearLayout.LayoutParams.WRAP_CONTENT, LinearLayout.LayoutParams.WRAP_CONTENT))
    }

    /** Kamera dan galeri dalam satu pilihan. Kamera dibuka lewat aplikasi kamera HP, jadi tidak perlu izin kamera. */
    private fun pilihFoto(pdf: Boolean, banyak: Boolean): Boolean {
        val berkas = File(File(cacheDir, "berkas").apply { mkdirs() }, "foto-${System.currentTimeMillis()}.jpg")
        foto = FileProvider.getUriForFile(this, "$packageName.berkas", berkas)
        val kamera = Intent(MediaStore.ACTION_IMAGE_CAPTURE).putExtra(MediaStore.EXTRA_OUTPUT, foto)
            .addFlags(Intent.FLAG_GRANT_WRITE_URI_PERMISSION or Intent.FLAG_GRANT_READ_URI_PERMISSION)
        val galeri = Intent(Intent.ACTION_GET_CONTENT).setType(if (pdf) "*/*" else "image/*").addCategory(Intent.CATEGORY_OPENABLE).putExtra(Intent.EXTRA_ALLOW_MULTIPLE, banyak)
        if (pdf) galeri.putExtra(Intent.EXTRA_MIME_TYPES, arrayOf("application/pdf", "image/*"))
        val pilih = Intent.createChooser(galeri, if (pdf) "Pilih PDF atau foto DO" else "Ambil atau pilih foto")
        if (kamera.resolveActivity(packageManager) != null) pilih.putExtra(Intent.EXTRA_INITIAL_INTENTS, arrayOf(kamera))
        return try { startActivityForResult(pilih, 7); true } catch (e: ActivityNotFoundException) { tunggu = null; false }
    }

    @Deprecated("cukup untuk Activity biasa")
    override fun onActivityResult(kode: Int, hasil: Int, data: Intent?) {
        if (kode != 7) return super.onActivityResult(kode, hasil, data)
        val klip = data?.clipData
        val u = if (hasil != RESULT_OK) null else if (klip != null && klip.itemCount > 0) Array(klip.itemCount) { klip.getItemAt(it).uri } else (data?.data ?: foto)?.let { arrayOf(it) }
        tunggu?.onReceiveValue(u)
        tunggu = null
    }

    /** Tombol kembali: tutup form, lalu ke Beranda, baru keluar aplikasi. */
    @Deprecated("cukup untuk Activity biasa")
    override fun onBackPressed() {
        if (putus.visibility == View.VISIBLE) { finish(); return }
        web.evaluateJavascript("(function(){try{var o=document.querySelector('.overlay.show');if(o){var b=[].filter.call(o.querySelectorAll('button'),function(x){return /tutup/i.test(x.innerText+x.className+(x.getAttribute('aria-label')||''))})[0]||o.querySelector('.close');if(b)b.click();else o.classList.remove('show');return 1}" +
            "if(!document.documentElement.classList.contains('belumMasuk')&&window.sunHal&&sunHal!=='rumah'){halBuka('rumah');return 1}}catch(e){}return 0})()") { if (it != "1") moveTaskToBack(true) }
    }

    override fun onPause() { super.onPause(); web.onPause() }
    override fun onResume() { super.onResume(); web.onResume() }
    private fun tujuan(i: Intent?) = i?.getStringExtra("buka")?.takeIf { it in listOf("kas", "nota", "buku", "forum") }
    override fun onNewIntent(i: Intent) {
        super.onNewIntent(i)
        tujuan(i)?.let { web.evaluateJavascript("window.sunBuka&&sunBuka('$it')", null) }
    }
    override fun onStart() { super.onStart(); terlihat = true }
    override fun onStop() { terlihat = false; super.onStop() }
    companion object { @Volatile var terlihat = false }

    /** Jawaban izin dikirim ke halaman: tanda HP ini, atau kosong kalau ditolak. */
    private fun jawabKabar() { val a = if (Kabar.boleh(this)) Kabar.siapkan(this) else ""; web.evaluateJavascript("window.sunKabar&&sunKabar('$a')", null) }
    override fun onRequestPermissionsResult(kode: Int, izin: Array<out String>, hasil: IntArray) {
        super.onRequestPermissionsResult(kode, izin, hasil)
        if (kode == 9) jawabKabar()
        if (kode == 11) {
            val m = mik; mik = null
            if (hasil.firstOrNull() == android.content.pm.PackageManager.PERMISSION_GRANTED) m?.grant(arrayOf(PermissionRequest.RESOURCE_AUDIO_CAPTURE)) else m?.deny()
        }
    }

    override fun onDestroy() { web.destroy(); super.onDestroy() }

    inner class Jembatan {
        @JavascriptInterface
        fun bisaRekam() = true
        @JavascriptInterface
        fun kabarNyala() = runOnUiThread {
            if (Build.VERSION.SDK_INT >= 33 && !Kabar.boleh(this@MainActivity)) requestPermissions(arrayOf(android.Manifest.permission.POST_NOTIFICATIONS), 9) else jawabKabar()
        }
        @JavascriptInterface
        fun kabarMulai(server: String, dibaca: String): Boolean { kabarDibaca(dibaca); return Kabar.mulai(applicationContext, server) }
        @JavascriptInterface
        fun kabarAktif(): String = if (Kabar.aktif(applicationContext)) Kabar.alamat(applicationContext) else ""
        @JavascriptInterface
        fun kabarMati() = Kabar.mati(applicationContext)
        @JavascriptInterface
        fun kabarDibaca(id: String) { try { val a = org.json.JSONArray(id); Kabar.lihat(applicationContext, (0 until a.length()).map { a.getString(it) }) } catch (e: org.json.JSONException) { } }

        @JavascriptInterface
        fun simpan(nama: String, mime: String, isi: String) {
            val n = nama.replace(Regex("[^A-Za-z0-9._ -]"), "_").take(100)
            try {
                val b = Base64.decode(isi, Base64.DEFAULT)
                val u: Uri
                if (Build.VERSION.SDK_INT >= 29) {
                    val v = ContentValues().apply {
                        put(MediaStore.Downloads.DISPLAY_NAME, n); put(MediaStore.Downloads.MIME_TYPE, mime)
                        put(MediaStore.Downloads.RELATIVE_PATH, Environment.DIRECTORY_DOWNLOADS + "/PT SUN")
                    }
                    u = contentResolver.insert(MediaStore.Downloads.EXTERNAL_CONTENT_URI, v)!!
                    contentResolver.openOutputStream(u)!!.use { it.write(b) }
                } else {
                    val f = File(File(cacheDir, "berkas").apply { mkdirs() }, n)
                    f.writeBytes(b)
                    u = FileProvider.getUriForFile(this@MainActivity, "$packageName.berkas", f)
                }
                runOnUiThread {
                    if (Build.VERSION.SDK_INT >= 29) pesan("$n tersimpan di folder Download.")
                    try { startActivity(Intent(Intent.ACTION_VIEW).setDataAndType(u, mime).addFlags(Intent.FLAG_GRANT_READ_URI_PERMISSION)) } catch (e: ActivityNotFoundException) { }
                }
            } catch (e: Exception) { runOnUiThread { pesan("Berkas gagal disimpan: ${e.message}") } }
        }
    }
}
